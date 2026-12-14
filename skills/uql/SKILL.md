---
name: uql
description: >-
  Lints documents against Ubiquitous Language (UQL) rules, transforms scratch
  Markdown into bracket-free .uql source documents with ordered frontmatter
  references, and compiles .uql into standard CommonMark .md with clickable
  shortcut reference links and a frontmatter waterstamp header. Use when the
  user asks to lint, check, transform, or compile a document into UQL.
---

# UQL — Lint, Transform, and Compile Documents

Use [references/uql-cheatsheet.md](./references/uql-cheatsheet.md) for the six normative UQL Statement forms, Diagnostic and Violation codes (`UQL-D01`–`UQL-D08`, `UQL-V01`–`UQL-V06`), and a complete Before / Source `.uql` / Compiled `.md` example.

## Core Model

- **Source UQL (`.uql`)**: Single source of truth. Holds ordered `references:` in a YAML frontmatter header and **bracket-free, backtick-free** plain Markdown prose in the body.
- **Compiled UQL (`.md`)**: Derived reading artifact. Carries the YAML frontmatter header **as the all-or-none waterstamp** (`uql`, `source`, `sha256`) and **Standard CommonMark shortcut reference links** in the body (`[Ledger]`, `[compatibility branches][CompatibilityBranch]`) with `[Label]: <URI> "Optional quote"` definitions at the bottom.
- **All-or-None Compilation**: A document earns the compiled waterstamp header only when **all** applicable UQL checks pass with zero errors.

## Modes

Determine whether the user wants to **lint**, **transform** (scratch `.md` → `.uql`), or **compile** (`.uql` → `.md`). If unclear, ask briefly before modifying files.

---

## Mode 1: Lint

Check the target document (`.uql` or `.md`) against all UQL rules and report issues by exact line number and code (`UQL-D01`–`UQL-D08`, `UQL-V01`–`UQL-V06`). If Vale is configured in the workspace, run it as part of the Level 1 prose pass.

1. **Ordered References & Transitive Scope** (pulling one context pulls all its transitive References depth-first with cycle termination; top-to-bottom precedence):
   - Flag unresolved local or Concept targets (`UQL-D01`).
   - Flag duplicate normalized Reference labels in the same header (`UQL-D02`).
   - Flag duplicate surface forms within the same Vocabulary (`UQL-D03`), self-referencing definitions (`UQL-D04`), and circular definitions (`UQL-D05`).
2. **Body Prose Hygiene** (skipping headings and literal code spans):
   - Flag inline external URLs and long inline verbatim quotes outside frontmatter `references:` (`UQL-D07`).
   - Flag `[[Term]]` brackets, `[[Term]]s` delimiter-suffix workarounds (`UQL-D08`), and backticks wrapped around ordinary domain words.
   - Flag vague hedges (`often`, `generally`, `usually`, `might`, `probably`) and modal imperatives (`must`, `should`, `shall`, `ought`) in declarative statements.
   - Respect `caseSensitive: true` on all-caps markers and acronyms so ordinary lowercase words do not false-match.
3. **Statements & Models** (when present):
   - Verify all six normative Statement forms (Taxonomy/Enumeration, Disjointness, Existence/Realization, Direct/Transitive Prohibition with witness path, Cardinality, Lifecycle) and report any `UQL-V01`–`UQL-V06` counterexamples or `UQL-D06` invalid lifecycles.
4. **Waterstamp Check** (for compiled `.md` files):
   - Verify the frontmatter waterstamp (`uql`, `source`, `sha256`) matches the compiled body and definitions; flag any stale or hand-edited `.md`.

---

## Mode 2: Transform (Scratch `.md` → Source `.uql`)

1. **Audit baseline**: Identify all UQL Diagnostics, hedges, modals, inline URLs, inline quotes, bracket hacks, and unmapped domain terms.
2. **Build ordered frontmatter `references:`**:
   - Move every inline external URL and verbatim quote from body prose into YAML frontmatter `references:`.
   - Order entries top-to-bottom like programming-language imports: place explicit Concept overrides and alias bindings **above** broader Vocabulary imports so earlier entries shadow later ones without inline brackets in body text.
   - Deduplicate labels (`UQL-D02`) and verify relative paths resolve (`UQL-D01`).
3. **Rewrite body into clean declarative UQL**:
   - Convert modal imperatives and vague hedges into falsifiable present-tense indicative truths.
   - Remove all `[[Term]]` / `[[Term]]s` brackets and backticks around ordinary domain concepts; reserve backticks strictly for genuine code literals.
   - Cite external authorities by plain label matching their frontmatter `references:` entry.
   - Express structural and behavioral invariants using the six normative Statement forms where applicable.
   - Remove filler and redundant restatements without dropping normative meaning.
4. **Surface new Vocabulary terms**: List any domain Concepts not yet defined in the imported Vocabularies (noting `caseSensitive: true` for acronyms or uppercase markers) for human approval rather than inventing ungrounded terms silently.
5. **Re-lint**: Verify the resulting `.uql` passes all UQL checks with zero errors.

---

## Mode 3: Compile (Source `.uql` → Compiled `.md`)

1. **Gate (All-or-None)**: Run full Mode 1 lint on the `.uql` file first. If **any** error Diagnostic (`UQL-D*`) or Violation (`UQL-V*`) exists, abort compilation and report the failures — never stamp a failing document.
2. **Flatten Scope & Resolve Spans**:
   - Flatten `references:` transitively depth-first (top-to-bottom precedence, visited-URI set).
   - Perform longest-match (maximal-munch) word-boundary matching across body prose, skipping headings and literal code spans and honoring `caseSensitive`.
3. **Emit Standard CommonMark Reference Links**:
   - Exact canonical match: `[Term]` (shortcut reference link — zero inline URL).
   - Inflected or multi-word surface form: `[surface form][CanonicalId]`.
   - Append deduplicated `[CanonicalId]: <URI> "Optional quote"` definitions at the bottom of the compiled `.md` for every referenced target.
4. **Attach Frontmatter Waterstamp Header**:
   - Emit the YAML frontmatter header containing `uql` (spec version), `source` (relative path to `.uql`), and `sha256` (deterministic SHA-256 digest of the compiled body + link definitions, no volatile timestamps).
   - Remind the user that `.md` is derived from `.uql` and edits belong in `.uql`.
