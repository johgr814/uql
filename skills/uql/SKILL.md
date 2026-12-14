---
name: uql
description: >-
  Workflow and tool references for linting and transforming an existing Markdown
  document (such as README.md or an ADR) into waterstamped, clickable Ubiquitous
  Language (UQL) Markdown using a temporary .uql intermediate file. Use when the
  user asks to lint, verify, transform, or compile a Markdown document into UQL.
---

# UQL Document Transformation Workflow

Transform any existing Markdown document (`doc.md`) in-place into waterstamped, clickable UQL Markdown without altering repository layout. A temporary `.uql` file is used strictly as an intermediate working artifact and deleted once `doc.md` is compiled and stamped.

## Specifications and Tool References

Consult the authoritative specifications directly rather than duplicating rules here:

- **UQL Specification (v0.4.0)**: [docs/rfcs/ubiquitous-language.md](../../docs/rfcs/ubiquitous-language.md) — Core Vocabulary, ordered transitive Reference resolution, six normative Statement forms, and Diagnostic/Violation codes (`UQL-D01`–`UQL-D08`, `UQL-V01`–`UQL-V06`).
- **Reference Implementation (v0.3.0)**: [docs/reference-implementation.md](../../docs/reference-implementation.md) — Concrete frontmatter, CommonMark shortcut reference links, Vale, JSON Schema 2020-12, JSON-LD/SHACL, and Datalog bindings.
- **Level 1 Prose Linter**: [Vale](https://vale.sh/) (`vale`) — syntax-aware prose linter; run with generated `UQL.*` styles (`scope: ~heading`, `ignorecase: false` for `caseSensitive` markers/acronyms, hedging and modal-verb checks) against the temporary `.uql` file.
- **Level 2 Structural Validation**: JSON Schema 2020-12 validator (`@sourcemeta/jsonschema` or `ajv`) for frontmatter `references:` and Vocabulary/Model schemas; `jsonld` + `rdf-validate-shacl` (W3C SHACL Core) for cross-context subtypes, disjointness, realization, and transitive graph shapes.
- **Level 3 Witness & Lifecycle Verification**: PTIME Datalog engine (exact multi-hop witness paths, Lifecycle traces, and Vocabulary cycle/surface-form checks) and optional [Alloy](https://alloytools.org/) export for design-time consistency.
- **Waterstamp Integrity**: `shasum -a 256` (or `sha256sum`) — computes and verifies the deterministic `sha256` digest stored in the compiled `doc.md` frontmatter header.

---

## Workflow A: Transform an Existing Document (`doc.md` → temporary `doc.uql` → `doc.md`)

1. **Stage temporary `.uql` intermediate**:
   - Copy `doc.md` to a temporary sibling file `doc.uql` (never committed).
   - If `doc.md` was previously compiled, strip `uql:` and `sha256:` from frontmatter, unwrap compiled CommonMark shortcut reference links (`[Term]` / `[surface][CanonicalId]`) back to plain surface text, and strip generated bottom link reference definitions while preserving frontmatter `references:`.
2. **Extract and order frontmatter `references:`**:
   - Move every inline external URL and verbatim quote from body prose into YAML frontmatter `references:` in `doc.uql`.
   - Order `references:` top-to-bottom like programming-language imports (pulling one Bounded Context transitively pulls all its References): place explicit Concept overrides and alias bindings **above** broader Vocabulary imports so earlier entries shadow later ones without inline brackets.
   - Confirm all relative targets resolve (`UQL-D01`) and no normalized Reference label repeats (`UQL-D02`).
3. **Normalize body prose in `doc.uql`**:
   - Rewrite modal imperatives and vague hedges into falsifiable present-tense indicative statements per the UQL RFC.
   - Remove `[[Term]]` / `[[Term]]s` hacks (`UQL-D08`) and backticks around ordinary domain concepts (keep backticks strictly for genuine code literals).
   - Express structural and behavioral invariants using the six normative UQL Statement forms where applicable.
   - Surface any domain Concepts not defined in the resolved Vocabulary scope (flagging `caseSensitive: true` for acronyms or uppercase markers) for user confirmation rather than inventing ungrounded terms silently.
4. **Verify all-or-none on `doc.uql`**:
   - Run **Vale** against `doc.uql` (YAML frontmatter and code spans are ignored natively; `scope: ~heading` avoids heading false positives).
   - Run Level 2–3 schema, Reference, SHACL, and Datalog checks whenever Vocabularies, Models, Statements, or Lifecycles are in scope.
   - Fix all `UQL-D*` Diagnostics, `UQL-V*` Violations, and Vale errors in `doc.uql` until **every check passes with zero errors**. Never compile or stamp a failing intermediate.
5. **Compile `doc.uql` → `doc.md` and waterstamp**:
   - Flatten `references:` transitively depth-first (top-to-bottom precedence, visited-URI set) and match surface forms by maximal munch across body prose (skipping headings and literal code spans, honoring `caseSensitive`).
   - Emit Standard CommonMark shortcut reference links: `[Term]` for exact canonical matches and `[surface form][CanonicalId]` for inflected or multi-word forms, with deduplicated `[CanonicalId]: <URI> "Optional quote"` definitions at the bottom.
   - Compute the deterministic SHA-256 digest (`shasum -a 256`) over the normalized frontmatter `references:` plus compiled body and bottom link definitions (no volatile timestamps).
   - Write the YAML frontmatter waterstamp header (`uql: 0.4.0`, `sha256: <digest>`, `references: [...]`) and compiled body back to `doc.md`.
6. **Clean up temporary intermediate**:
   - Delete `doc.uql` so waterstamped `doc.md` remains the sole Single Source of Truth in the repository.

---

## Workflow B: Lint / Verify an Existing Document (Read-Only)

1. **Check waterstamp**: If `doc.md` has `uql:` and `sha256:` in frontmatter, recompute `shasum -a 256` over `references:` + compiled body + bottom link definitions; report if the waterstamp is missing or stale (edited since last compilation).
2. **Verify against temporary `.uql`**: Stage an in-memory or temporary `doc.uql` (Workflow A Step 1), run **Vale** and applicable Level 2–3 checks, report exact line numbers and `UQL-D*` / `UQL-V*` codes without modifying `doc.md`, and remove the temporary `doc.uql`.
