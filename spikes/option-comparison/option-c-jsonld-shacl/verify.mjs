import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import jsonld from "jsonld";
import N3 from "n3";
import rdf from "rdf-ext";
import SHACLValidator from "rdf-validate-shacl";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const UQL_NS = "https://uql.dev/ns#";
const RDFS_SUBCLASS = "http://www.w3.org/2000/01/rdf-schema#subClassOf";
const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";

function loadYaml(rel) {
  return YAML.parse(fs.readFileSync(path.join(root, rel), "utf8"));
}

function parseTurtleToDataset(ttlText) {
  const parser = new N3.Parser();
  const quads = parser.parse(ttlText);
  return rdf.dataset(quads);
}

/**
 * Project UQL YAML contexts into standard JSON-LD 1.1 using a shared @context,
 * then expand to N-Quads -> RDF Dataset and validate with W3C SHACL (rdf-validate-shacl).
 */
function contextsToJsonLd(contexts) {
  const importMap = new Map();
  const diagnostics = [];
  for (const ctx of contexts) {
    importMap.set(`${ctx.id}:__self`, ctx.uri);
    for (const imp of ctx.imports ?? []) {
      importMap.set(`${ctx.id}:${imp.alias}`, imp.uri);
    }
  }

  const resolve = (ctxId, ref) => {
    if (ref.includes(":")) {
      const [alias, local] = ref.split(":");
      const base = importMap.get(`${ctxId}:${alias}`);
      if (!base) {
        diagnostics.push(`UnresolvedContextRef(${ctxId}, ${ref})`);
        return `${UQL_NS}unresolved/${alias}/${local}`;
      }
      return `${base}#${local}`;
    }
    const localTypes = new Set(["Tier", "Component", "Solution", "Service"]);
    if (localTypes.has(ref)) return `${UQL_NS}${ref}`;
    return `${importMap.get(`${ctxId}:__self`)}#${ref}`;
  };

  const graph = [];
  for (const ctx of contexts) {
    const uri = ctx.uri;
    for (const c of ctx.vocabulary?.concepts ?? []) {
      const cid = `${uri}#${c.id}`;
      const node = {
        "@id": cid,
        "@type": [`${UQL_NS}Concept`],
      };
      if (c.subClassOf?.length) {
        node[RDFS_SUBCLASS] = c.subClassOf.map((p) => ({ "@id": resolve(ctx.id, p) }));
      }
      graph.push(node);

      if (c.id === "Horizon" && c.enumeration) {
        for (const m of c.enumeration.members) {
          graph.push({
            "@id": `${uri}#horizon/${m}`,
            "@type": [`${UQL_NS}HorizonMember`],
          });
        }
      }
    }

    for (const e of ctx.entities ?? []) {
      const eid = `${uri}#${e.id}`;
      const node = {
        "@id": eid,
        "@type": e.types.map((t) => resolve(ctx.id, t)),
      };
      if (e.horizon) node[`${UQL_NS}horizon`] = { "@id": `${uri}#horizon/${e.horizon}` };
      if (e.realizes) node[`${UQL_NS}realizes`] = { "@id": `${uri}#${e.realizes}` };
      if (e.dependsOn?.length) {
        node[`${UQL_NS}dependsOn`] = e.dependsOn.map((d) => ({ "@id": `${uri}#${d}` }));
      }
      if (e.referencesContextConcept?.length) {
        node[`${UQL_NS}referencesConcept`] = e.referencesContextConcept.map((r) => ({ "@id": resolve(ctx.id, r) }));
      }
      graph.push(node);
    }
  }

  return {
    jsonldDoc: {
      "@context": {
        uql: UQL_NS,
        rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      },
      "@graph": graph,
    },
    diagnostics,
  };
}

async function validateSlice(contexts, shapesDataset) {
  const { jsonldDoc, diagnostics } = contextsToJsonLd(contexts);
  const nquads = await jsonld.toRDF(jsonldDoc, { format: "application/n-quads" });
  const dataDataset = parseTurtleToDataset(nquads);

  // SHACL Core validator (use rdf-validate-shacl's built-in factory)
  const validator = new SHACLValidator(shapesDataset);
  const report = await validator.validate(dataDataset);

  const violations = [];
  for (const res of report.results) {
    const focus = res.focusNode?.value?.split("#").pop() ?? res.focusNode?.value;
    const msg = res.message.map((m) => m.value).join("; ");
    const val = res.value?.value?.split("#").pop();
    violations.push(`${msg} [focus=${focus}${val ? `, value=${val}` : ""}]`);
  }

  return { conforms: report.conforms, diagnostics, violations };
}

export async function runOptionC() {
  const t0 = performance.now();
  const shapesTtl = fs.readFileSync(path.join(__dirname, "shapes.ttl"), "utf8");
  const shapesDataset = parseTurtleToDataset(shapesTtl);

  const gov = loadYaml("data/governance.yaml");
  const prReview = loadYaml("data/pr-review.yaml");
  const archValid = loadYaml("data/architecture-valid.yaml");
  const archBroken = loadYaml("data/architecture-broken.yaml");
  const contract = loadYaml("data/contract-domain.yaml");
  const siblings = loadYaml("data/sibling-contexts.yaml").contexts;

  const slice1 = await validateSlice([gov, prReview], shapesDataset);
  const slice2Valid = await validateSlice([archValid], shapesDataset);
  const slice2Broken = await validateSlice([archBroken], shapesDataset);
  const slice3 = await validateSlice([contract, ...siblings], shapesDataset);
  const ms = +(performance.now() - t0).toFixed(1);

  return { ms, slice1, slice2Valid, slice2Broken, slice3 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runOptionC().then((r) => console.log(JSON.stringify(r, null, 2)));
}
