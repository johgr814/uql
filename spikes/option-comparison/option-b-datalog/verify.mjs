import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { DatalogEngine } from "./datalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas/uql-core.schema.json"), "utf8"));
const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

function loadYaml(rel) {
  return YAML.parse(fs.readFileSync(path.join(root, rel), "utf8"));
}

function resolveRef(ctxId, ref, importMap) {
  if (ref.includes(":")) {
    const [alias, local] = ref.split(":");
    const targetUri = importMap.get(`${ctxId}:${alias}`);
    if (!targetUri) return { resolved: null, unresolvedAlias: alias, local };
    return { resolved: `${targetUri}#${local}` };
  }
  const selfUri = importMap.get(`${ctxId}:__self`);
  return { resolved: `${selfUri}#${ref}` };
}

function loadContextsIntoDatalog(contexts) {
  const db = new DatalogEngine();
  const importMap = new Map();
  const schemaErrors = [];
  const diagnostics = [];

  for (const ctx of contexts) {
    if (!validate(ctx)) {
      schemaErrors.push({ context: ctx.id, errors: validate.errors });
    }
    importMap.set(`${ctx.id}:__self`, ctx.uri);
    db.add("context", ctx.id, ctx.uri);
    for (const imp of ctx.imports ?? []) {
      importMap.set(`${ctx.id}:${imp.alias}`, imp.uri);
      db.add("imports", ctx.uri, imp.alias, imp.uri);
    }
  }

  for (const ctx of contexts) {
    const uri = ctx.uri;
    for (const c of ctx.vocabulary?.concepts ?? []) {
      const cid = `${uri}#${c.id}`;
      db.add("concept", cid, uri, c.id);
      for (const form of c.forms ?? [c.id]) {
        db.add("term_form", uri, form.toLowerCase(), cid);
      }
      for (const parent of c.subClassOf ?? []) {
        const r = resolveRef(ctx.id, parent, importMap);
        if (r.resolved) db.add("subClassOf", cid, r.resolved);
        else diagnostics.push(`UnresolvedAlias(${ctx.id}, ${parent})`);
      }
      for (const disj of c.disjointWith ?? []) {
        const r = resolveRef(ctx.id, disj, importMap);
        if (r.resolved) {
          db.add("disjointWith", cid, r.resolved);
          db.add("disjointWith", r.resolved, cid);
        }
      }
      if (c.enumeration) {
        db.add("enum_kind", cid, c.enumeration.kind);
        for (const m of c.enumeration.members) {
          db.add("enum_member", cid, m);
        }
      }
    }

    for (const e of ctx.entities ?? []) {
      const eid = `${uri}#${e.id}`;
      db.add("entity", eid, uri, e.id);
      for (const t of e.types) {
        const r = resolveRef(ctx.id, t, importMap);
        if (r.resolved) db.add("instanceOf", eid, r.resolved);
        else diagnostics.push(`UnresolvedType(${eid}, ${t})`);
      }
      if (e.horizon) db.add("has_horizon", eid, uri, e.horizon);
      if (e.realizes) db.add("realizes", eid, `${uri}#${e.realizes}`);
      for (const dep of e.dependsOn ?? []) {
        db.add("dependsOn", eid, `${uri}#${dep}`);
      }
      for (const ref of e.referencesContextConcept ?? []) {
        const r = resolveRef(ctx.id, ref, importMap);
        if (!r.resolved) {
          diagnostics.push(`UnresolvedContextRef(${e.id}, ${ref})`);
        } else {
          db.add("refs_concept", eid, r.resolved);
        }
      }
    }

    if (ctx.lifecycle) {
      const lc = ctx.lifecycle;
      const subj = `${uri}#${lc.subject}`;
      for (const s of lc.states) db.add("lc_state", subj, s);
      for (const ts of lc.terminalStates ?? []) db.add("lc_terminal", subj, ts);
      for (const tr of lc.transitions) db.add("lc_allowed", subj, tr.from, tr.to, tr.event);
      for (const trace of lc.observedTraces ?? []) {
        for (const st of trace.steps) {
          db.add("lc_observed", subj, trace.id, st.from, st.to, st.event);
        }
      }
    }
  }

  // Stratum 1: Monotonic recursive closures
  db.fixpoint([
    (d) => {
      let n = 0;
      for (const [a, b] of d.get("subClassOf")) {
        if (d.add("subClassOf_t", a, b)) n++;
      }
      for (const [a, b] of d.get("subClassOf_t")) {
        for (const [b2, c] of d.get("subClassOf")) {
          if (b === b2 && d.add("subClassOf_t", a, c)) n++;
        }
      }
      return n;
    },
    (d) => {
      let n = 0;
      for (const [e, c] of d.get("instanceOf")) {
        for (const [sub, sup] of d.get("subClassOf_t")) {
          if (c === sub && d.add("instanceOf", e, sup)) n++;
        }
      }
      return n;
    },
    (d) => {
      let n = 0;
      for (const [a, b] of d.get("dependsOn")) {
        if (d.add("dependsOn_t", a, b, `${a.split("#")[1]} -> ${b.split("#")[1]}`)) n++;
      }
      for (const [a, b, pathStr] of d.get("dependsOn_t")) {
        for (const [b2, c] of d.get("dependsOn")) {
          if (b === b2 && a !== c) {
            const already = d.get("dependsOn_t").some(([x, y]) => x === a && y === c);
            if (!already && d.add("dependsOn_t", a, c, `${pathStr} -> ${c.split("#")[1]}`)) n++;
          }
        }
      }
      return n;
    },
  ]);

  // Stratum 2: Integrity / negation rules
  const violations = [];

  const seenDisjoint = new Set();
  for (const [e, c1] of db.get("instanceOf")) {
    for (const [e2, c2] of db.get("instanceOf")) {
      if (e === e2 && c1 < c2 && db.has("disjointWith", c1, c2)) {
        const key = `${e}|${c1}|${c2}`;
        if (!seenDisjoint.has(key)) {
          seenDisjoint.add(key);
          violations.push(`DisjointnessViolation(${e.split("#")[1]} is both ${c1.split("#")[1]} and ${c2.split("#")[1]})`);
        }
      }
    }
  }

  for (const [a, b, trace] of db.get("dependsOn_t")) {
    const aIsSol = db.get("instanceOf").some(([e, c]) => e === a && c.endsWith("#Solution"));
    const bIsSol = db.get("instanceOf").some(([e, c]) => e === b && c.endsWith("#Solution"));
    if (aIsSol && bIsSol) {
      violations.push(`SolutionIsolationViolation(${trace})`);
    }
  }

  for (const [svc, target] of db.get("realizes")) {
    const targetIsComp = db.get("instanceOf").some(([e, c]) => e === target && c.endsWith("#Component"));
    if (!targetIsComp) {
      violations.push(`BrokenRealization(${svc.split("#")[1]} realizes missing/non-Component ${target.split("#")[1]})`);
    }
  }

  for (const [e, ctxUri, val] of db.get("has_horizon")) {
    const horizonConcept = `${ctxUri}#Horizon`;
    if (db.has("enum_kind", horizonConcept, "closed") && !db.has("enum_member", horizonConcept, val)) {
      violations.push(`InvalidVocabularyValue(${e.split("#")[1]}.horizon = "${val}" not in closed Horizon enum)`);
    }
  }

  for (const [e, targetConcept] of db.get("refs_concept")) {
    const exists = db.get("concept").some(([cid]) => cid === targetConcept);
    if (!exists) {
      violations.push(`MissingReferencedConcept(${e.split("#")[1]} -> ${targetConcept})`);
    }
  }

  for (const [subj, traceId, from, to, ev] of db.get("lc_observed")) {
    if (!db.has("lc_allowed", subj, from, to, ev)) {
      const terminalNote = db.has("lc_terminal", subj, from) ? " [terminal state]" : "";
      violations.push(`IllegalTransition(${traceId}: ${from} --${ev}--> ${to}${terminalNote})`);
    }
  }

  const lexicalMatches = [];
  for (const ctx of contexts) {
    const inScopeUris = [ctx.uri, ...(ctx.imports ?? []).map((i) => i.uri)];
    const forms = db
      .get("term_form")
      .filter(([u]) => inScopeUris.includes(u))
      .sort((a, b) => b[1].length - a[1].length);
    for (const sentence of ctx.proseChecks ?? []) {
      let remaining = sentence.toLowerCase();
      const matched = [];
      for (const [, form, cid] of forms) {
        const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`\\b${escaped}\\b`, "g");
        if (re.test(remaining)) {
          matched.push(`${form} -> ${cid.split("#")[1]}`);
          remaining = remaining.replace(re, " ".repeat(form.length));
        }
      }
      lexicalMatches.push({ context: ctx.id, sentence, matched });
    }
  }

  return { schemaErrors, diagnostics, violations, lexicalMatches };
}

export function runOptionB() {
  const t0 = performance.now();
  const gov = loadYaml("data/governance.yaml");
  const prReview = loadYaml("data/pr-review.yaml");
  const archValid = loadYaml("data/architecture-valid.yaml");
  const archBroken = loadYaml("data/architecture-broken.yaml");
  const contract = loadYaml("data/contract-domain.yaml");
  const siblings = loadYaml("data/sibling-contexts.yaml").contexts;

  const slice1 = loadContextsIntoDatalog([gov, prReview]);
  const slice2Valid = loadContextsIntoDatalog([archValid]);
  const slice2Broken = loadContextsIntoDatalog([archBroken]);
  const slice3 = loadContextsIntoDatalog([contract, ...siblings]);
  const ms = +(performance.now() - t0).toFixed(1);

  return { ms, slice1, slice2Valid, slice2Broken, slice3 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(runOptionB(), null, 2));
}
