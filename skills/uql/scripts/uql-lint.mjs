#!/usr/bin/env node
/**
 * uql-lint.mjs — Zero-dependency Level 1/2 UQL linter backed by Vale (when installed).
 * Checks UQL v0.3.0 Diagnostics (UQL-D01..UQL-D08) + generated Vale rules over
 * CommonMark documents with ordered `## References` (`[Label]: <URI> "Quote"`).
 *
 * Usage:
 *   node uql-lint.mjs <file.md> [--vocab <vocab.json>] [--json] [--no-vale]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
  console.log(`Usage: node uql-lint.mjs <file.md> [--vocab <vocab.json>] [--json] [--no-vale]

Checks:
  UQL-D01  UnresolvedReference      (missing local target in ## References)
  UQL-D02  DuplicateReferenceLabel  (duplicate normalized label in ## References)
  UQL-D03  DuplicateSurfaceForm     (duplicate surface form inside a Vocabulary)
  UQL-D04  SelfReferencingDefinition(Concept definition cites its own canonical id)
  UQL-D05  CircularDefinition       (mutual definition cycle inside a Vocabulary)
  UQL-D07  InlineCitationLeak       (inline external URL or verbatim quote in body Prose)
  UQL-D08  DelimiterSuffixHack      ([[Term]]s / [[Term]]-x suffix outside brackets)
  Vale     Editorial & lexical checks (hedges, modals in declarative prose, ungrounded terms)`);
  process.exit(0);
}

const targetFile = path.resolve(args[0]);
const jsonMode = args.includes("--json");
const skipVale = args.includes("--no-vale");
const vocabFlagIdx = args.indexOf("--vocab");
const explicitVocabPath = vocabFlagIdx !== -1 ? path.resolve(args[vocabFlagIdx + 1]) : null;

if (!fs.existsSync(targetFile)) {
  console.error(`File not found: ${targetFile}`);
  process.exit(2);
}

const raw = fs.readFileSync(targetFile, "utf8");
const lines = raw.split(/\r?\n/);

const diagnostics = [];
const addDiag = (code, severity, line, message, match = "") => {
  diagnostics.push({ code, severity, line, message, ...(match ? { match } : {}) });
};

// 1. Split document into body lines and trailing `## References` block, tracking fenced code blocks
let inFence = false;
let fenceMarker = "";
let refSectionStart = -1;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
  if (fenceMatch) {
    if (!inFence) {
      inFence = true;
      fenceMarker = fenceMatch[1][0];
    } else if (line.trim().startsWith(fenceMarker.repeat(3))) {
      inFence = false;
      fenceMarker = "";
    }
    continue;
  }
  if (!inFence && /^##\s+References\s*$/i.test(line)) {
    refSectionStart = i;
  }
}

// 2. Parse ordered `## References` (`[Label]: <URI> "Optional quote"`)
const references = [];
const seenLabels = new Map();

if (refSectionStart !== -1) {
  let refFence = false;
  for (let i = refSectionStart + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      refFence = !refFence;
      continue;
    }
    if (refFence) continue;
    if (/^##\s+/.test(line)) break; // next top-level section ends References

    const m = line.match(/^\s*\[([^\]]+)\]:\s*<?([^\s>]+)>?(?:\s+"([^"]*)")?\s*$/);
    if (!m) continue;

    const label = m[1].trim();
    const normLabel = label.toLowerCase().replace(/\s+/g, " ");
    const uri = m[2].trim();
    const quote = m[3] ?? null;
    const lineNo = i + 1;

    if (seenLabels.has(normLabel)) {
      addDiag(
        "UQL-D02",
        "error",
        lineNo,
        `Duplicate Reference label "${label}" (first declared on line ${seenLabels.get(normLabel)}).`,
        label
      );
    } else {
      seenLabels.set(normLabel, lineNo);
    }

    // Check local relative file references exist
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(uri)) {
      const targetPath = path.resolve(path.dirname(targetFile), uri.split("#")[0]);
      if (!fs.existsSync(targetPath)) {
        addDiag("UQL-D01", "error", lineNo, `Unresolved local Reference target "${uri}" for [${label}].`, uri);
      }
    }

    references.push({ label, normLabel, uri, quote, line: lineNo });
  }
}

// 3. Load and transitively flatten any local JSON vocabularies referenced (pulling one pulls all)
const scopeConcepts = []; // ordered top-to-bottom
const visitedUris = new Set();

function loadVocabFile(vocabPath) {
  const canonical = path.resolve(vocabPath);
  if (visitedUris.has(canonical)) return;
  visitedUris.add(canonical);
  if (!fs.existsSync(canonical)) {
    addDiag("UQL-D01", "error", 1, `Unresolved Vocabulary file "${vocabPath}".`, vocabPath);
    return;
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(canonical, "utf8"));
  } catch (err) {
    addDiag("UQL-D01", "error", 1, `Failed to parse Vocabulary JSON "${vocabPath}": ${err.message}`);
    return;
  }

  const localForms = new Map();
  const concepts = data.vocabulary?.concepts ?? data.concepts ?? [];
  const defGraph = new Map();
  const localIds = new Set(concepts.map((c) => c.id.trim().toLowerCase()));

  for (const c of concepts) {
    const forms = c.forms?.length ? c.forms : [c.id];
    const caseSensitive = Boolean(c.caseSensitive);
    scopeConcepts.push({ id: c.id, forms, caseSensitive, source: canonical });

    for (const f of forms) {
      const key = caseSensitive ? `CS:${f}` : `CI:${f.toLowerCase().replace(/\s+/g, " ")}`;
      if (localForms.has(key) && localForms.get(key) !== c.id) {
        addDiag(
          "UQL-D03",
          "error",
          1,
          `Duplicate surface form "${f}" in ${path.basename(canonical)} (${localForms.get(key)} vs ${c.id}).`,
          f
        );
      } else {
        localForms.set(key, c.id);
      }
    }

    // Check self-reference (UQL-D04) and collect citation graph for UQL-D05
    const defText = c.definition ?? "";
    for (const other of concepts) {
      const escaped = other.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, other.caseSensitive ? "" : "i");
      if (re.test(defText)) {
        if (other.id.toLowerCase() === c.id.toLowerCase()) {
          addDiag("UQL-D04", "error", 1, `Self-referencing definition for Concept "${c.id}".`, c.id);
        } else {
          if (!defGraph.has(c.id)) defGraph.set(c.id, new Set());
          defGraph.get(c.id).add(other.id);
        }
      }
    }
  }

  // Mutual 2-node cycles (UQL-D05)
  const reportedCycles = new Set();
  for (const [a, targets] of defGraph.entries()) {
    for (const b of targets) {
      if (defGraph.get(b)?.has(a)) {
        const pair = [a, b].sort().join(" <-> ");
        if (!reportedCycles.has(pair)) {
          reportedCycles.add(pair);
          addDiag("UQL-D05", "warning", 1, `Circular definition pair: ${pair}.`, pair);
        }
      }
    }
  }

  // Transitive imports (depth-first, top-to-bottom)
  for (const ref of data.references ?? []) {
    if (ref.kind === "contextImport" && ref.targetUri && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(ref.targetUri)) {
      loadVocabFile(path.resolve(path.dirname(canonical), ref.targetUri));
    }
  }
}

if (explicitVocabPath) loadVocabFile(explicitVocabPath);
for (const ref of references) {
  if (/\.json$/i.test(ref.uri) && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(ref.uri)) {
    const resolved = path.resolve(path.dirname(targetFile), ref.uri.split("#")[0]);
    if (fs.existsSync(resolved)) loadVocabFile(resolved);
  }
}

// 4. Scan body Prose (outside fenced code blocks, inline code spans, headings, and ## References)
const bodyEnd = refSectionStart === -1 ? lines.length : refSectionStart;
inFence = false;
fenceMarker = "";

for (let i = 0; i < bodyEnd; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
  if (fenceMatch) {
    if (!inFence) {
      inFence = true;
      fenceMarker = fenceMatch[1][0];
    } else if (line.trim().startsWith(fenceMarker.repeat(3))) {
      inFence = false;
      fenceMarker = "";
    }
    continue;
  }
  if (inFence) continue;
  if (/^\s*#{1,6}\s+/.test(line)) continue; // skip headings

  // Strip inline code spans (`...`) so code literals never trigger prose diagnostics
  const proseOnly = line.replace(/`[^`]+`/g, " ");

  // UQL-D07a: Inline external URLs (`[text](https://...)` or bare `https://...`)
  for (const m of proseOnly.matchAll(/\[[^\]]+\]\((https?:\/\/[^)]+)\)|(?<!\()https?:\/\/[^\s)>\]]+/g)) {
    addDiag(
      "UQL-D07",
      "error",
      lineNo,
      `Inline external URL "${m[1] || m[0]}" belongs in ## References as [Label]: <URI>.`,
      m[0]
    );
  }

  // UQL-D07b: Inline verbatim quotes (quoted sentence >= 5 words inside body prose)
  for (const m of proseOnly.matchAll(/"([^"]{20,})"/g)) {
    const words = m[1].trim().split(/\s+/);
    if (words.length >= 5) {
      addDiag(
        "UQL-D07",
        "warning",
        lineNo,
        `Long inline quote ("${m[1].slice(0, 40)}...") should move to ## References title string.`,
        m[0].slice(0, 50)
      );
    }
  }

  // UQL-D08: Delimiter-suffix hacks (`[[Term]]s`, `[[Term]]es`, `[[Term]]-facing`)
  for (const m of proseOnly.matchAll(/\[\[([^\]]+)\]\](es|s|ed|ing|-[a-zA-Z]+)/g)) {
    addDiag(
      "UQL-D08",
      "error",
      lineNo,
      `Delimiter-suffix hack "${m[0]}": declare surface forms in Vocabulary instead of attaching suffixes outside brackets.`,
      m[0]
    );
  }

  // Also flag raw `[[Term]]` brackets in UQL prose (plain prose with ordered References replaces [[...]])
  for (const m of proseOnly.matchAll(/\[\[([^\]]+)\]\](?!(?:es|s|ed|ing|-[a-zA-Z]+))/g)) {
    addDiag(
      "UQL-D08",
      "warning",
      lineNo,
      `Bracketed citation "${m[0]}": prefer bracket-free plain prose resolved via ## References.`,
      m[0]
    );
  }
}

// 5. Optional Vale pass (Level 1 editorial & vocabulary checks)
let valeUsed = false;
let valeAlerts = [];

if (!skipVale) {
  let hasVale = false;
  try {
    execFileSync("vale", ["--version"], { stdio: "ignore" });
    hasVale = true;
  } catch {
    hasVale = false;
  }

  if (hasVale) {
    valeUsed = true;
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "uql-vale-"));
    try {
      const stylesDir = path.join(tmpDir, "styles", "UQL");
      fs.mkdirSync(stylesDir, { recursive: true });

      // Copy body-only (exclude ## References so quotes inside References aren't linted for modals/hedges)
      const bodyPath = path.join(tmpDir, path.basename(targetFile));
      fs.writeFileSync(bodyPath, lines.slice(0, bodyEnd).join("\n") + "\n");

      fs.writeFileSync(
        path.join(stylesDir, "Hedging.yml"),
        `extends: existence
message: "Vague hedge '%s' weakens falsifiability."
level: warning
scope: ~heading
ignorecase: true
tokens:
  - generally
  - usually
  - often
  - mostly
  - sometimes
  - probably
  - might
  - try to
`
      );

      fs.writeFileSync(
        path.join(stylesDir, "ModalImperative.yml"),
        `extends: existence
message: "Modal verb '%s' in declarative UQL prose — prefer present-tense indicative truth."
level: warning
scope: ~heading
ignorecase: true
tokens:
  - must
  - should
  - shall
  - ought
`
      );

      // Generate case-sensitive acronym/marker check if a Vocabulary was loaded
      const csForms = scopeConcepts
        .filter((c) => c.caseSensitive)
        .flatMap((c) => c.forms)
        .map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      if (csForms.length > 0) {
        fs.writeFileSync(
          path.join(stylesDir, "CaseSensitiveTerm.yml"),
          `extends: existence
message: "Verify casing for case-sensitive term '%s'."
level: suggestion
scope: ~heading
ignorecase: false
raw:
  - '\\b(?:${csForms.join("|")})\\b'
`
        );
      }

      fs.writeFileSync(
        path.join(tmpDir, ".vale.ini"),
        `StylesPath = styles
MinAlertLevel = warning

[*.md]
BasedOnStyles = UQL
`
      );

      let out = "";
      try {
        out = execFileSync("vale", ["--config", path.join(tmpDir, ".vale.ini"), "--output=JSON", bodyPath], {
          encoding: "utf8",
          maxBuffer: 10 * 1024 * 1024,
        });
      } catch (err) {
        out = err.stdout || "{}";
      }

      const parsed = JSON.parse(out || "{}");
      for (const alerts of Object.values(parsed)) {
        for (const a of alerts) {
          valeAlerts.push({
            code: a.Check,
            severity: a.Severity,
            line: a.Line,
            message: a.Message,
            match: a.Match,
          });
        }
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}

const allIssues = [...diagnostics, ...valeAlerts].sort((a, b) => a.line - b.line);
const errorCount = allIssues.filter((i) => i.severity === "error").length;
const warningCount = allIssues.filter((i) => i.severity === "warning").length;

if (jsonMode) {
  console.log(
    JSON.stringify(
      {
        file: targetFile,
        valeUsed,
        referencesCount: references.length,
        loadedConceptsCount: scopeConcepts.length,
        errors: errorCount,
        warnings: warningCount,
        issues: allIssues,
      },
      null,
      2
    )
  );
} else {
  console.log(`UQL Lint: ${path.relative(process.cwd(), targetFile) || targetFile}`);
  console.log(
    `References: ${references.length} | Loaded concepts: ${scopeConcepts.length} | Vale: ${valeUsed ? "enabled" : "skipped/unavailable"}`
  );
  if (allIssues.length === 0) {
    console.log("PASS (0 errors, 0 warnings)");
  } else {
    for (const i of allIssues) {
      console.log(`  L${i.line} [${i.severity.toUpperCase()}] ${i.code}: ${i.message}`);
    }
    console.log(`Summary: ${errorCount} error(s), ${warningCount} warning(s)`);
  }
}

process.exit(errorCount > 0 ? 1 : 0);
