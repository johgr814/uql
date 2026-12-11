import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { unified } from "unified";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";

const CORPUS_DIR = "/Users/Shared/workspace/agents/rules";
const PR_REVIEW_DEFS = "/Users/Shared/workspace/agents/skills/pr-review/rules/Definitions.yaml";

const t0 = performance.now();

const yamlFiles = fs.readdirSync(CORPUS_DIR).filter((f) => f.endsWith(".yaml")).sort();
const docs = {};
const allDeclaredIds = new Set();

for (const file of yamlFiles) {
  const doc = YAML.parse(fs.readFileSync(path.join(CORPUS_DIR, file), "utf8"));
  const topKey = Object.keys(doc)[0];
  docs[file] = doc[topKey];
  for (const e of doc[topKey]) {
    if (e.id) allDeclaredIds.add(e.id.trim().toLowerCase());
  }
}

const defs = docs["Definitions.yaml"];
const defMap = new Map();
const surfaceForms = [];

function pluralize(phrase) {
  const lower = phrase.toLowerCase();
  const out = new Set([phrase]);
  if (lower.endsWith("y") && !/[aeiou]y$/.test(lower)) {
    out.add(phrase.slice(0, -1) + "ies");
  } else if (/(?:s|sh|ch|x|z)$/.test(lower)) {
    out.add(phrase + "es");
  } else {
    out.add(phrase + "s");
  }
  return [...out];
}

for (const d of defs) {
  defMap.set(d.id.trim().toLowerCase(), d);
  for (const form of pluralize(d.id.trim())) {
    surfaceForms.push({
      form,
      lower: form.toLowerCase(),
      termId: d.id.trim(),
      len: form.length,
    });
  }
}

surfaceForms.sort((a, b) => b.len - a.len);

const escapedForms = [...new Map(surfaceForms.map((f) => [f.lower, f])).values()];
const formToTerm = new Map();
const formCollisions = [];
for (const f of surfaceForms) {
  const prev = formToTerm.get(f.lower);
  if (prev && prev !== f.termId) {
    formCollisions.push({ surface: f.lower, terms: [prev, f.termId] });
  } else {
    formToTerm.set(f.lower, f.termId);
  }
}

const multiWordOnly = escapedForms.filter((f) => f.form.includes(" "));
const multiWordRe = new RegExp(
  `\\b(${multiWordOnly.map((f) => f.lower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi"
);
const allTermsRe = new RegExp(
  `\\b(${escapedForms.map((f) => f.lower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi"
);

const parser = unified().use(remarkParse);

const findings = {
  bracketSuffixHacks: [],
  unresolvedBracketIds: [],
  unbracketedMultiWordTerms: [],
  modalInDeclarativeLevel: [],
  externalLinksOutsideRationale: [],
  codeSpansSkipped: 0,
  totalBracketCitations: 0,
  totalUnbracketedTermHitsAll: 0,
  circularDefinitionPairs: [],
  selfReferencingDefinitions: [],
  prReviewGlossaryDrift: null,
};

const defGraph = new Map();

function lintProse(file, entryId, field, markdownText) {
  if (!markdownText || typeof markdownText !== "string") return;
  const tree = parser.parse(markdownText);

  visit(tree, (node) => {
    if (node.type === "inlineCode" || node.type === "code") {
      findings.codeSpansSkipped++;
      return;
    }

    if (node.type === "link" && /^https?:\/\//.test(node.url)) {
      if (["Values.yaml", "Axioms.yaml", "Principles.yaml", "Rules.yaml"].includes(file)) {
        findings.externalLinksOutsideRationale.push({ file, entryId, field, url: node.url });
      }
      return;
    }

    if (node.type !== "text") return;
    const text = node.value;

    for (const m of text.matchAll(/\[\[([^\]]+)\]\](es|s|ed|ing|-[a-zA-Z]+)/g)) {
      findings.bracketSuffixHacks.push({ file, entryId, field, match: m[0] });
    }

    for (const m of text.matchAll(/\[\[([^\]]+)\]\]/g)) {
      findings.totalBracketCitations++;
      const cited = m[1].trim();
      const citedNorm = cited.toLowerCase();
      if (!allDeclaredIds.has(citedNorm)) {
        findings.unresolvedBracketIds.push({ file, entryId, field, cited });
      }
      if (file === "Definitions.yaml") {
        if (citedNorm === entryId.trim().toLowerCase()) {
          findings.selfReferencingDefinitions.push({ entryId, cited });
        } else if (defMap.has(citedNorm)) {
          if (!defGraph.has(entryId)) defGraph.set(entryId, new Set());
          defGraph.get(entryId).add(defMap.get(citedNorm).id);
        }
      }
    }

    const stripped = text.replace(/\[\[[^\]]+\]\](?:es|s|ed|ing)?/g, " ");

    for (const m of stripped.matchAll(multiWordRe)) {
      const term = formToTerm.get(m[0].toLowerCase());
      findings.unbracketedMultiWordTerms.push({ file, entryId, field, match: m[0], resolvedTerm: term });
    }

    for (const _ of stripped.matchAll(allTermsRe)) {
      findings.totalUnbracketedTermHitsAll++;
    }

    if (file === "Axioms.yaml" || file === "Principles.yaml") {
      for (const m of stripped.matchAll(/\b(must|should|shall|ought)\b/gi)) {
        findings.modalInDeclarativeLevel.push({ file, entryId, field, match: m[0], snippet: text.trim().slice(0, 90) });
      }
    }
  });
}

for (const [file, entries] of Object.entries(docs)) {
  for (const e of entries) {
    lintProse(file, e.id, "body", e.body);
    lintProse(file, e.id, "specification", e.specification);
    for (const [i, s] of (e.smells ?? []).entries()) {
      lintProse(file, e.id, `smells[${i}]`, s);
    }
    for (const [i, sol] of (e.solutions ?? []).entries()) {
      const txt = typeof sol === "string" ? sol : sol.body;
      lintProse(file, e.id, `solutions[${i}]`, txt);
    }
  }
}

const seenPairs = new Set();
for (const [a, targets] of defGraph.entries()) {
  for (const b of targets) {
    if (defGraph.get(b)?.has(a)) {
      const key = [a, b].sort().join(" <-> ");
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        findings.circularDefinitionPairs.push(key);
      }
    }
  }
}

if (fs.existsSync(PR_REVIEW_DEFS)) {
  const prDefs = YAML.parse(fs.readFileSync(PR_REVIEW_DEFS, "utf8")).definitions;
  let identicalCopy = 0;
  let drifted = [];
  let prOnly = [];
  for (const d of prDefs) {
    const rootDef = defMap.get(d.id.trim().toLowerCase());
    if (!rootDef) {
      prOnly.push(d.id);
    } else if (rootDef.specification.trim() === d.specification.trim()) {
      identicalCopy++;
    } else {
      drifted.push(d.id);
    }
  }
  findings.prReviewGlossaryDrift = {
    rootDefinitionsCount: defs.length,
    prReviewDefinitionsCount: prDefs.length,
    identicalDuplicatedTerms: identicalCopy,
    driftedTerms: drifted,
    prReviewLocalOnlyTerms: prOnly.length,
  };
}

const ms = +(performance.now() - t0).toFixed(1);

console.log(
  JSON.stringify(
    {
      tool: "remark (CommonMark AST) + Glossary Matcher",
      totalMs: ms,
      corpusEntries: Object.values(docs).reduce((a, b) => a + b.length, 0),
      definitionsCount: defs.length,
      summary: {
        totalBracketCitations: findings.totalBracketCitations,
        bracketSuffixHacks: findings.bracketSuffixHacks.length,
        unresolvedBracketIds: findings.unresolvedBracketIds.length,
        unbracketedMultiWordTerms: findings.unbracketedMultiWordTerms.length,
        totalUnbracketedTermHitsAll: findings.totalUnbracketedTermHitsAll,
        pluralFormCollisions: formCollisions.length,
        modalInDeclarativeLevel: findings.modalInDeclarativeLevel.length,
        externalLinksOutsideRationale: findings.externalLinksOutsideRationale.length,
        codeSpansSkipped: findings.codeSpansSkipped,
        selfReferencingDefinitions: findings.selfReferencingDefinitions.length,
        mutualCircularDefinitions: findings.circularDefinitionPairs.length,
      },
      prReviewGlossaryDrift: findings.prReviewGlossaryDrift,
      samples: {
        bracketSuffixHacks: findings.bracketSuffixHacks.slice(0, 8),
        unresolvedBracketIds: findings.unresolvedBracketIds.slice(0, 8),
        unbracketedMultiWordTerms: findings.unbracketedMultiWordTerms.slice(0, 8),
        modalInDeclarativeLevel: findings.modalInDeclarativeLevel.slice(0, 8),
        externalLinksOutsideRationale: findings.externalLinksOutsideRationale.slice(0, 8),
        pluralFormCollisions: formCollisions.slice(0, 8),
        selfReferencingDefinitions: findings.selfReferencingDefinitions.slice(0, 8),
        mutualCircularDefinitions: findings.circularDefinitionPairs.slice(0, 10),
      },
    },
    null,
    2
  )
);
