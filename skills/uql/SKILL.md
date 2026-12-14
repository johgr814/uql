---
name: uql
description: >-
  Lints documents against Ubiquitous Language (UQL) rules and transforms loose
  prose into concise, falsifiable, present-tense UQL with ordered academic-style
  References. Use when the user asks to lint, check, normalize, rewrite, or
  transform a document, specification, or rule set into UQL.
compatibility: Requires Node.js (>= 18). Uses Vale automatically when installed on PATH for Level 1 editorial and lexical checks.
---

# UQL — Lint and Transform Documents

`<skill>` is the directory containing this `SKILL.md`. For the six normative UQL Statement forms, error codes, and a Before/After example, read [references/uql-cheatsheet.md](./references/uql-cheatsheet.md) when transforming a document.

## Modes

Determine whether the user asked to **lint** (read-only audit) or **transform** (rewrite into UQL and verify). If ambiguous, ask briefly before modifying files.

---

## Mode 1: Lint a Document

1. Run the deterministic linter first — never guess diagnostics by eye alone:

   ```sh
   node <skill>/scripts/uql-lint.mjs <target-file> [--vocab <vocab.json>] --json
   ```

2. Report every issue grouped by severity (`error`, `warning`), citing exact line number, code (`UQL-D01`–`UQL-D08` or `UQL.*` Vale rule), and the minimal fix required.
3. Also perform a concise semantic spot-check for issues a lexical pass cannot decide alone:
   - Unmapped domain terms that lack a definition in scope (propose adding them to the Vocabulary or `## References`).
   - Statements that contradict each other or duplicate an existing statement in the document.
   - Structural invariants that can be stated cleanly using the six normative UQL Statement forms (see [uql-cheatsheet.md](./references/uql-cheatsheet.md)).

---

## Mode 2: Transform a Document into UQL

Follow these four steps in order:

### Step 1 — Baseline Lint

Run `node <skill>/scripts/uql-lint.mjs <target-file> [--vocab <vocab.json>] --json` to capture all baseline Diagnostics and Vale warnings.

### Step 2 — Extract and Order `## References`

1. Move every inline external URL (`[text](https://...)` or bare `https://...`) and every verbatim quote out of body prose into a trailing `## References` section using CommonMark Section 4.7 link reference definitions:

   ```markdown
   ## References

   [Authority Label]: https://example.org/source "Author: Verbatim quote."
   [Specific Term]: https://example.org/context-a/concepts#Term
   [Vocabulary]: https://example.org/context-b/glossary.json
   ```

2. Order `## References` top-to-bottom like programming-language imports (pulling one context transitively pulls all of its References):
   - Place explicit Concept overrides and alias bindings **above** broader Vocabulary imports so earlier entries shadow later ones without inline brackets in the body.
   - Remove duplicate labels (`UQL-D02`) and verify all local relative targets exist (`UQL-D01`).

### Step 3 — Rewrite Body Prose into Declarative Present-Tense UQL

1. **Present-tense indicative truth**: Rewrite modal imperatives (`must`, `should`, `shall`, `ought`) and vague hedges (`often`, `generally`, `usually`, `might`, `probably`) into falsifiable present-tense statements.
2. **Bracket-free, backtick-free domain prose**:
   - Remove `[[Term]]` brackets and `[[Term]]s` suffix hacks (`UQL-D08`); use natural declared surface forms in plain prose.
   - Remove backticks around ordinary domain concepts — reserve backticks strictly for genuine code literals, paths, and identifiers.
   - Cite external authorities by label in plain prose (matching their label in `## References`).
3. **Eliminate fluff without losing meaning**: Remove introductory filler, throat-clearing, and redundant restatements while preserving every normative requirement, constraint, and rationale.
4. **Use the 6 normative Statement forms** (Taxonomy/Enumeration, Disjointness, Existence/Realization, Direct/Transitive Prohibition, Cardinality, Lifecycle) whenever expressing structural or behavioral invariants.
5. **Surface new domain terms**: Never silently invent undefined jargon. List any new domain Concepts introduced by the document so the user can add them to the Context's Vocabulary (noting `caseSensitive: true` for all-caps markers or acronyms).

### Step 4 — Verification Gate (Mandatory)

Re-run the linter on the transformed file:

```sh
node <skill>/scripts/uql-lint.mjs <target-file> [--vocab <vocab.json>] --json
```

- Fix all remaining `error` diagnostics (`UQL-D01`–`UQL-D08`) and address Vale warnings (`UQL.Hedging`, `UQL.ModalImperative`) until the linter exits `0` with `0` errors.
- Report a concise summary: what changed, linter status (`errors`, `warnings`, `valeUsed`), and any proposed new Vocabulary terms needing human approval.
