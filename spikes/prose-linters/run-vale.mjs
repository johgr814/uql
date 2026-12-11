import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORPUS_DIR = "/Users/Shared/workspace/agents/rules";
const WORK_DIR = path.join(__dirname, ".vale-work");
const MD_DIR = path.join(WORK_DIR, "corpus-md");
const STYLES_DIR = path.join(WORK_DIR, "styles", "UQL");

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(MD_DIR, { recursive: true });
fs.mkdirSync(STYLES_DIR, { recursive: true });

const t0 = performance.now();

// 1. Load Definitions.yaml (199 terms)
const defsDoc = YAML.parse(fs.readFileSync(path.join(CORPUS_DIR, "Definitions.yaml"), "utf8"));
const terms = defsDoc.definitions.map((d) => d.id);

// 2. Project YAML corpus -> Markdown files (Vale does not lint YAML string fields natively)
const yamlFiles = fs.readdirSync(CORPUS_DIR).filter((f) => f.endsWith(".yaml")).sort();
for (const file of yamlFiles) {
  const doc = YAML.parse(fs.readFileSync(path.join(CORPUS_DIR, file), "utf8"));
  const topKey = Object.keys(doc)[0];
  const entries = doc[topKey];
  const lines = [`# ${file}`, ""];
  for (const e of entries) {
    lines.push(`## ${e.id}`);
    if (e.body) lines.push(e.body.trim(), "");
    if (e.specification) lines.push(e.specification.trim(), "");
    for (const s of e.smells ?? []) lines.push(`- SMELL: ${s.trim()}`);
    for (const sol of e.solutions ?? []) {
      const txt = typeof sol === "string" ? sol : `${sol.marker ?? ""} ${sol.body ?? ""}`.trim();
      lines.push(`- SOLUTION: ${txt}`);
    }
    lines.push("");
  }
  fs.writeFileSync(path.join(MD_DIR, file.replace(".yaml", ".md")), lines.join("\n"));
}

// 3. Generate Vale rules from Definitions.yaml + governance style rules
fs.writeFileSync(
  path.join(STYLES_DIR, "BracketSuffixHack.yml"),
  `extends: existence
message: "Bracket inflection/compound hack '%s' — term form should not require suffix outside brackets."
level: warning
raw:
  - '\\[\\[[^\\]]+\\]\\](?:es|s|ed|ing|-[a-zA-Z]+)'
`
);

fs.writeFileSync(
  path.join(STYLES_DIR, "ModalInDeclarativeLevel.yml"),
  `extends: existence
message: "Modal verb '%s' in declarative level (Axiom/Principle should be present-tense indicative)."
level: warning
ignorecase: true
tokens:
  - must
  - should
  - shall
  - ought
`
);

fs.writeFileSync(
  path.join(STYLES_DIR, "Hedging.yml"),
  `extends: existence
message: "Vague hedge '%s' weakens falsifiability."
level: suggestion
ignorecase: true
tokens:
  - generally
  - usually
  - often
  - mostly
  - sometimes
  - probably
  - try to
  - might
`
);

const isAllCapsMarker = (t) => /^[A-Z][A-Z0-9\s-]+$/.test(t);

const multiWordTerms = terms
  .filter((t) => t.includes(" ") && !isAllCapsMarker(t))
  .sort((a, b) => b.length - a.length)
  .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

const caseSensitiveMultiWord = terms
  .filter((t) => t.includes(" ") && isAllCapsMarker(t))
  .sort((a, b) => b.length - a.length)
  .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

fs.writeFileSync(
  path.join(STYLES_DIR, "UnbracketedMultiWordTerm.yml"),
  `extends: existence
message: "Defined glossary term '%s' used without [[...]] citation."
level: suggestion
scope: ~heading
ignorecase: true
nonword: true
raw:
  - '(?<!\\[\\[)\\b(?:${multiWordTerms.join("|")})\\b(?!\\]\\])'
`
);

fs.writeFileSync(
  path.join(STYLES_DIR, "UnbracketedCaseSensitiveTerm.yml"),
  `extends: existence
message: "Case-sensitive glossary term '%s' used without [[...]] citation."
level: suggestion
scope: ~heading
ignorecase: false
nonword: true
raw:
  - '(?<!\\[\\[)\\b(?:${caseSensitiveMultiWord.join("|")})\\b(?!\\]\\])'
`
);

fs.writeFileSync(
  path.join(STYLES_DIR, "ExternalLinkOutsideRationale.yml"),
  `extends: existence
message: "External URL '%s' found outside Rationales."
level: warning
scope: raw
raw:
  - 'https?://[^\\s)\\]>"]+'
`
);

fs.writeFileSync(
  path.join(WORK_DIR, ".vale.ini"),
  `StylesPath = styles
MinAlertLevel = suggestion

[*.md]
BasedOnStyles = UQL
UQL.ModalInDeclarativeLevel = NO
UQL.ExternalLinkOutsideRationale = NO

[{Axioms,Principles}.md]
UQL.ModalInDeclarativeLevel = YES
UQL.ExternalLinkOutsideRationale = YES

[{Values,Rules}.md]
UQL.ExternalLinkOutsideRationale = YES
`
);

const tPrep = performance.now();

let rawOut = "";
try {
  rawOut = execFileSync("vale", ["--config", path.join(WORK_DIR, ".vale.ini"), "--output=JSON", MD_DIR], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
} catch (err) {
  rawOut = err.stdout || "";
  if (!rawOut.trim()) {
    console.error("Vale failed:", err.stderr || err.message);
    process.exit(1);
  }
}

const tEnd = performance.now();
const report = JSON.parse(rawOut);

const byRule = {};
const byFile = {};
const samplesByRule = {};
let total = 0;

for (const [filePath, alerts] of Object.entries(report)) {
  const name = path.basename(filePath);
  byFile[name] = alerts.length;
  for (const a of alerts) {
    total++;
    byRule[a.Check] = (byRule[a.Check] ?? 0) + 1;
    if (!samplesByRule[a.Check]) samplesByRule[a.Check] = [];
    if (samplesByRule[a.Check].length < 6) {
      samplesByRule[a.Check].push({ file: name, line: a.Line, match: a.Match, msg: a.Message });
    }
  }
}

console.log(
  JSON.stringify(
    {
      tool: "Vale 3.30.0",
      yamlProjectionMs: +(tPrep - t0).toFixed(1),
      valeRunMs: +(tEnd - tPrep).toFixed(1),
      totalMs: +(tEnd - t0).toFixed(1),
      totalAlerts: total,
      byRule,
      byFile,
      samplesByRule,
    },
    null,
    2
  )
);
