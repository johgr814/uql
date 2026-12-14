---
name: uql
description: >-
  Lints and transforms standard Markdown documents (such as README.md or ADRs)
  in-place into waterstamped, clickable Ubiquitous Language (UQL) Markdown with
  ordered frontmatter references and Standard CommonMark shortcut reference
  links, without imposing new repository structure. Use when the user asks to
  lint, check, transform, or compile a document into UQL.
---

# UQL — Lint and Transform Markdown Documents

Use [references/uql-cheatsheet.md](./references/uql-cheatsheet.md) for the six normative UQL Statement forms, Diagnostic and Violation codes (`UQL-D01`–`UQL-D08`, `UQL-V01`–`UQL-V06`), and an end-to-end example.

## Single-File SSOT Model

- **Persisted SSOT (`doc.md`)**: One normal Markdown file (`README.md`, `adr.md`, RFC, etc.) lives in the repository — zero extra folders or parallel source files. When valid, its YAML frontmatter header (`uql`, `sha256`, and ordered `references:`) **is** the all-or-none waterstamp, and its body uses Standard CommonMark shortcut reference links (`[Ledger]`, `[compatibility branches][CompatibilityBranch]`) with bottom `[Label]: <URI> "Optional quote"` definitions.
- **Temporary Intermediate (`.uql`)**: Bracket-free UQL exists strictly as a temporary working representation while linting and transforming; discard it once the waterstamped `doc.md` is written.
- **All-or-None Waterstamp**: A document receives the `uql` / `sha256` frontmatter header only when **all** applicable UQL checks pass with zero errors. Any later manual edit to `doc.md` makes `sha256` stale until re-verified and re-compiled.

## Modes

Determine whether the user wants to **lint** (read-only audit) or **transform** (rewrite and stamp `doc.md` in-place). If unclear, ask briefly before modifying files.

---

## Mode 1: Lint

Check `doc.md` against all UQL rules and report every issue with exact line number and code (`UQL-D01`–`UQL-D08`, `UQL-V01`–`UQL-V06`). If Vale is configured in the workspace, run it as part of the Level 1 prose pass.

1. **Waterstamp Check** (when `uql:` and `sha256:` are present in frontmatter):
   - Verify `sha256` matches the canonical digest of `references:` plus the compiled body and bottom link definitions. Flag any stale or hand-edited document that needs re-compilation.
2. **Ordered References & Transitive Scope** (pulling one context pulls all its transitive References depth-first with cycle termination; top-to-bottom precedence):
   - Flag unresolved local or Concept targets (`UQL-D01`).
   - Flag duplicate normalized Reference labels in the same header (`UQL-D02`).
   - Flag duplicate surface forms within the same Vocabulary (`UQL-D03`), self-referencing definitions (`UQL-D04`), and circular definitions (`UQL-D05`).
3. **Body Prose Hygiene** (skipping headings, literal code spans, and valid compiled CommonMark shortcut reference links):
   - Flag inline external URLs (`[text](https://...)` or bare URLs) and long inline verbatim quotes outside frontmatter `references:` / bottom link definitions (`UQL-D07`).
   - Flag `[[Term]]` brackets, `[[Term]]s` delimiter-suffix workarounds (`UQL-D08`), and backticks wrapped around ordinary domain words.
   - Flag vague hedges (`often`, `generally`, `usually`, `might`, `probably`) and modal imperatives (`must`, `should`, `shall`, `ought`) in declarative statements.
   - Respect `caseSensitive: true` on all-caps markers and acronyms so ordinary lowercase words do not false-match.
4. **Statements & Models** (when present):
   - Verify all six normative Statement forms (Taxonomy/Enumeration, Disjointness, Existence/Realization, Direct/Transitive Prohibition with witness path, Cardinality, Lifecycle) and report any `UQL-V01`–`UQL-V06` counterexamples or `UQL-D06` invalid lifecycles.

---

## Mode 2: Transform & Compile (In-Place to Waterstamped `doc.md` SSOT)

1. **Audit baseline**: Run Mode 1 lint on `doc.md` (whether an uncompiled scratch file or a previously compiled `.md` whose waterstamp is stale).
2. **Normalize in temporary `.uql` form**:
   - Strip any prior compiled CommonMark shortcut links and bottom link definitions so you work on clean bracket-free body prose.
   - Preserve any existing frontmatter `references:` and move every inline external URL and verbatim quote from body prose into ordered frontmatter `references:`.
   - Order `references:` top-to-bottom like programming-language imports: place explicit Concept overrides and alias bindings **above** broader Vocabulary imports so earlier entries shadow later ones without inline disambiguation brackets.
   - Rewrite modal imperatives and vague hedges into falsifiable present-tense indicative truths; remove `[[Term]]` / `[[Term]]s` hacks and backticks around ordinary domain concepts (keep backticks strictly for genuine code literals); remove filler without dropping normative meaning.
   - Express structural and behavioral invariants using the six normative Statement forms where applicable.
   - List any new domain Concepts not yet defined in scope (noting `caseSensitive: true` for acronyms or uppercase markers) for user confirmation rather than inventing ungrounded terms silently.
3. **All-or-None Verification Gate**: Verify the normalized intermediate form passes **all** UQL checks with zero `UQL-D*` errors and zero `UQL-V*` violations. Never stamp a failing document.
4. **Emit Waterstamped `doc.md` SSOT (and discard temporary `.uql`)**:
   - Flatten `references:` transitively depth-first (top-to-bottom precedence, visited-URI set) and perform maximal-munch word-boundary matching across body prose (skipping headings and literal code spans, honoring `caseSensitive`).
   - Emit Standard CommonMark shortcut reference links: `[Term]` for exact matches and `[surface form][CanonicalId]` for inflected or multi-word forms, with deduplicated `[CanonicalId]: <URI> "Optional quote"` definitions at the bottom.
   - Write the YAML frontmatter header containing `uql` (spec version), `sha256` (deterministic digest of `references:` + compiled body + link definitions, no volatile timestamps), and the preserved ordered `references:`.
   - Write the result back to `doc.md` and remove any temporary `.uql` working artifact.
