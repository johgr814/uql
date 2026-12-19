---
name: uql
description: >-
  Workflow and tool references for linting and transforming an existing Markdown
  document (such as README.md or an ADR) into waterstamped, clickable Ubiquitous
  Language (UQL) Markdown using a temporary .uql intermediate file. Accepts
  optional ordered glossaries/references as input. Use when the user asks to
  lint, verify, transform, or compile a Markdown document into UQL.
---

# UQL Document Transformation Workflow

Transform any existing Markdown document (`doc.md`) in-place into waterstamped, clickable UQL Markdown without altering repository layout. A temporary `.uql` file is used strictly as an intermediate working artifact and deleted once `doc.md` is compiled and stamped.

## Inputs

- **Target document** (required): Path to the Markdown document (`doc.md`) to lint or transform.
- **Glossaries / References** (optional, ordered top-to-bottom): One or more glossary paths or URIs (`Corpus`, `Domain`, or `Enterprise` Vocabularies, or explicit Concept overrides) passed explicitly by the user.
- **Document Schema** (optional): Path or URI to a document-type schema (for example, `adr.schema.json`) governing document structure, required sections/fields, and document-specific content bounds (such as omitting codebase inventories or implementation walkthroughs).

## Specifications and Tool References

Consult the authoritative specifications directly rather than duplicating rules here:

- **UQL Specification (v0.4.0)**: [docs/rfcs/ubiquitous-language.md](../../docs/rfcs/ubiquitous-language.md) — Core Vocabulary, Vocabulary Scopes (`Document → Corpus → Domain → Enterprise`), case-insensitive ordered transitive Reference resolution, six normative Statement forms, and Diagnostic/Violation codes (`UQL-D01`–`UQL-D04`, `UQL-D06`–`UQL-D08`, `UQL-V01`–`UQL-V06`).
- **Reference Implementation (v0.3.0)**: [docs/reference-implementation.md](../../docs/reference-implementation.md) — Invisible HTML-comment header (`<!-- ... -->`), `### Term` Markdown glossary format, W3C SKOS JSON-LD vocabularies, CommonMark shortcut reference links, exact `sha256` canonicalization, Vale, JSON Schema 2020-12, SHACL, and Datalog bindings.
- **Linguistic Part-of-Speech Standard**: [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/) & [Features](https://universaldependencies.org/u/feat/) — authoritative open-class (`NOUN`, `PROPN`, `VERB`, `ADJ`, `ADV`) vs. closed-class function word (`ADP`, `AUX`, `CCONJ`, `DET`, `NUM`, `PART`, `PRON`, `SCONJ`) and tense/voice (`Tense=Pres`, `Voice=Act`) definitions.
- **Level 1 Prose Linter**: [Vale](https://vale.sh/) (`vale`) — syntax-aware prose linter; run with generated `UQL.*` styles (`ignorecase: true`, vocabulary grounding across headings and body while skipping `### Term` declaration headings, `UQL-D07` / `UQL-D08`, and uniform `Prose` checks) against the temporary `.uql` file.
- **Level 2 Structural Validation**: JSON Schema 2020-12 validator (`@sourcemeta/jsonschema` or `ajv`) for frontmatter `references:` and Vocabulary/Model schemas; `jsonld` + `rdf-validate-shacl` (W3C SHACL Core) for cross-context subtypes, disjointness, realization, and transitive graph shapes.
- **Level 3 Witness & Lifecycle Verification**: PTIME Datalog engine (exact multi-hop witness paths, Lifecycle traces, duplicate surface-form and self-reference checks) and optional [Alloy](https://alloytools.org/) export for design-time consistency.
- **Waterstamp Integrity**: `shasum -a 256` (or `sha256sum`) — computes and verifies the deterministic `sha256` digest stored in the compiled `doc.md` frontmatter header.

---

## Workflow A: Transform an Existing Document (`doc.md` → temporary `doc.uql` → `doc.md`)

0. **Resolve Document Schema and Glossary Scope (`Document → Corpus → Domain → Enterprise`)**:
   - If a **Document Schema** was supplied, read it first so its required sections, shape, and content bounds govern the transformation.
   - Resolve Vocabularies in this fallback order:
     1. **Explicitly passed glossaries/references**: Use any glossary paths or URIs provided by the user (preserving top-to-bottom precedence) and record them in frontmatter `references:`.
     2. **Existing header**: Preserve any `references:` already declared in `doc.md` (`<!-- ... -->` or legacy `--- ... ---`).
     3. **Repository Corpus glossary**: If no external glossary was passed or declared, check the repository root (stopping at the `.git` root or current folder) for an existing Corpus glossary (`docs/glossary.md`, `docs/glossary.yaml`, `docs/glossary.json`, or `rules/Definitions.yaml`) and record it in frontmatter `references:` (preferring `docs/glossary.md` when present so `./docs/glossary.md#term` resolves to the lowercase anchor in any CommonMark renderer; `./docs/glossary.yaml#term` for YAML).
     4. **Out-of-doc vs. in-doc glossary**: When an out-of-doc glossary (`Corpus`, `Domain`, or `Enterprise` via `references:`) already defines every Concept used in `doc.md`, **omit `## Glossary` completely** — no in-document glossary is needed. Include an in-document `## Glossary` section only if no external glossary exists **or** if `doc.md` introduces a new single-document Concept missing from the referenced Vocabularies, using **`### Term` subheadings** (always lowercase `#slug` anchors; never use a Markdown table or unsupported colon definition list). Add an optional `Forms: ...` line directly under `### Term` only when alternate or inflected surface forms (such as plurals) are needed; otherwise `forms` defaults to the heading label. Do **not** mutate a shared Corpus glossary for a single-document term, and never invent placeholder URIs such as `example.org`. Note in your summary that Document-scope terms can be promoted upward (`Corpus → Domain → Enterprise`) once more than one document reuses them.
1. **Stage temporary `.uql` intermediate**:
   - Copy `doc.md` to a temporary sibling file `doc.uql` (never committed).
   - If `doc.md` has an `<!-- ... -->` metadata header (or legacy `--- ... ---` frontmatter), convert it to standard `--- ... ---` YAML frontmatter in `doc.uql` (so Vale ignores it natively), stripping `uql:` and `sha256:` while preserving `references:`. Unwrap any compiled CommonMark shortcut reference links (`[Term]` / `[surface][CanonicalId]`) back to plain surface text and strip generated bottom link reference definitions.
2. **Extract and order frontmatter `references:`**:
   - Move every inline external URL and verbatim quote from body prose into YAML frontmatter `references:` in `doc.uql` (`- Label: <URI>` or `- Label: { uri: <URI>, quote: "..." }`). Document-scope `## Glossary` terms stay out of frontmatter `references:` (they emit local `#slug` bottom link definitions only).
   - Order `references:` top-to-bottom like programming-language imports (pulling one Bounded Context transitively pulls all its References): place explicit Concept overrides and alias bindings **above** broader Vocabulary imports so earlier entries shadow later ones without inline brackets.
   - Confirm all relative targets resolve (`UQL-D01`) and no normalized Reference label repeats (`UQL-D02`).
3. **Normalize Prose in `doc.uql`**:
   - Apply **Document Schema** constraints first when a schema is supplied (matching its required sections/fields and stripping out-of-scope bloat such as codebase inventories or implementation walkthroughs).
   - Enforce UQL's **uniform `Prose` rules identically across headings, body blocks, and `## Glossary` definitions** (headings are **not** exempt from UQL, and there is no schematic difference between a Concept definition and a document body):
     - **Simple present tense** and **active voice with concrete verbs** (`Tense=Pres`, `Voice=Act` per [Universal Dependencies Features](https://universaldependencies.org/u/feat/)).
     - **Zero freestanding `ADJ`, `ADV`, `INTJ`, or `X` tokens** outside defined Concepts or Relations, retaining only closed-class function words per [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/).
     - **Unambiguous reference** to pinned Concepts and **direct domain meaning only** — no filler, no narrative padding, and no "descriptive detail" carve-out (inline lists of technologies or parts are either named `Enumeration` Concepts in the Vocabulary or cut).
   - Remove `[[Term]]` / `[[Term]]s` hacks (`UQL-D08`) and backticks around ordinary domain concepts (keep backticks strictly for genuine code literals).
   - Express structural or behavioral invariants using the six normative UQL Statement forms only where formal invariants are actually declared.
   - Ensure **every concept-bearing noun** in Prose (including recurring technical concepts such as `Version Control`, `String Literal`, `URL Parameter`, `Unit Test`, or `Module`) resolves to a defined Concept in scope (`Document → Corpus → Domain → Enterprise`) or an explicit frontmatter `Reference`; cut concrete product or tool names that do not belong to the domain rather than leaving them unlinked, never invent fake compound Concepts just to smuggle evaluative adjectives, and avoid self-referencing definitions (`UQL-D04`) and duplicate surface forms (`UQL-D03`).
4. **Verify all-or-none on `doc.uql`**:
   - Run every installed and applicable automated check: Document Schema validation (when a schema is supplied), **Vale** against `doc.uql` (YAML frontmatter and code spans ignored natively; headings checked normally while skipping `### Term` declaration headings; strictly case-insensitive), and Level 2–3 schema, Reference, SHACL, and Datalog checks whenever Vocabularies, Models, Statements, or Lifecycles are in scope.
   - When an automated CLI tool or generated `UQL.*` style is not installed in the current environment, verify the equivalent RFC and Document Schema rules manually and explicitly report in your summary which checks ran via CLI tools versus manual verification.
   - Fix all `UQL-D*` Diagnostics, `UQL-V*` Violations, schema errors, and Prose defects in `doc.uql` until **every check passes with zero errors**. Never compile or stamp a failing intermediate.
5. **Compile `doc.uql` → `doc.md` and waterstamp**:
   - Flatten `references:` transitively depth-first (top-to-bottom precedence, visited-URI set) and match surface forms case-insensitively by maximal munch across headings, body blocks, and `## Glossary` definitions — skipping only literal code spans, `Forms:` lines, and a Concept's own `### Term` declaration heading (so lowercase `#slug` anchors stay intact and self-links are skipped per `UQL-D04`). Cross-links to *other* Concepts and References inside `## Glossary` emit normally.
   - Emit Standard CommonMark shortcut reference links while **preserving original surface text and casing verbatim**:
     - `[term]` / `[Term]` whenever the matched surface text matches the canonical label case-insensitively (for example, `[static asset]` and `[Static Asset]` both resolve case-insensitively to `[Static Asset]: #static-asset`, including multi-word labels such as `[debit account]`).
     - `[surface form][CanonicalId]` strictly when the matched surface text differs from the canonical label beyond case (such as inflections `[static assets][Static Asset]` or `[shipments][Shipment]`).
   - Append deduplicated bottom link definitions using **always lowercase `#slug`** for every local anchor and URI fragment (`[CanonicalId]: <URI-or-#slug>` or `[CanonicalId]: <URI> "Reference.quote"` when a `Reference.quote` is present — omit the title string for Vocabulary Concepts) ordered by **first appearance** in the compiled body.
   - Compute the deterministic `sha256` digest (`shasum -a 256`) using the exact Reference Implementation rule: **UTF-8, LF-normalized (`\n`) bytes of the final compiled `doc.md` with only the `uql:` and `sha256:` header lines removed** (retaining `<!--` and `-->` delimiters when `references:` is present, or stripping the entire empty `<!--\n-->` block when no `references:` exist), with a single trailing `\n`. Ensure no `references:` URI or `quote:` contains `--` (forbidden inside HTML comments).
   - Write the invisible HTML-comment waterstamp header (`<!--\nuql: 0.4.0\nsha256: <digest>\n...-->`, including `references:` when non-empty) and compiled body back to `doc.md`.
6. **Clean up temporary intermediate**:
   - Delete `doc.uql` so waterstamped `doc.md` remains the sole Single Source of Truth in the repository.

---

## Workflow B: Lint / Verify an Existing Document (Read-Only)

1. **Check waterstamp**: If `doc.md` has `uql:` and `sha256:` in its `<!-- ... -->` header (or legacy `--- ... ---` frontmatter), strip only the `uql:` and `sha256:` lines (and empty delimiters if no `references:` remain), normalize to UTF-8 LF with a single trailing `\n`, recompute `shasum -a 256`, and report if the waterstamp is missing or stale.
2. **Verify against temporary `.uql`**: Stage a temporary `doc.uql` (Workflow A Step 1), run **Vale** and applicable Level 2–3 checks, report exact line numbers and `UQL-D*` / `UQL-V*` codes without modifying `doc.md`, and remove the temporary `doc.uql`.
