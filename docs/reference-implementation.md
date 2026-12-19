# Reference Implementation & Tooling Bindings

- **Version**: 0.3.0
- **Implements**:
  - **Part A — UQL**: [Ubiquitous Language (UQL)](./rfcs/ubiquitous-language.md) (v0.4.0)
  - **Part B — Domain Algebra (Optional)**: [Domain Algebra](./rfcs/domain-algebra.md) (v0.1.0)
- **Status**: Draft
- **Date**: 2026-12-14
- **Empirical Basis**: [Prior Art & Trade-Offs](./research/prior-art-and-tradeoffs.md) · [Tracer-Bullet Results](./research/tracer-bullet-results.md) · [Prose Linting Evaluation](./research/prose-linting-vale-vs-remark.md)

---

## Purpose

This document binds the abstract specifications in [Ubiquitous Language (UQL)](./rfcs/ubiquitous-language.md) and [Domain Algebra](./rfcs/domain-algebra.md) to concrete published standards, authoring formats, and tooling. Keeping UQL (Part A) and Domain Algebra (Part B) cleanly separated lets teams adopt UQL for vocabularies, governance, architecture modeling, and prose linting without adopting TypeSpec or Domain Algebra code projections.

---

## Part A: UQL Reference Stack

```text
+-----------------------------------------------------------------------+
|  Authoring & Prose Layer                                              |
|  - Governance / Architecture / Context Models: YAML/JSON +            |
|    JSON Schema 2020-12                                                |
|  - Transient Source Form (.uql): Temporary bracket-free intermediate  |
|    during transformation and linting (discarded after compilation)    |
|  - Persisted SSOT (.md): Drop-in normal Markdown (README.md, ADRs)   |
|    with invisible HTML-comment header (waterstamp + ordered          |
|    references) + CommonMark shortcut reference links + bottom         |
|    definitions                                                        |
|  - Level 1 Prose Linting: Vale (styles generated from ordered scope)  |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Standard Graph Interchange                                           |
|  - JSON-LD 1.1 @context projecting YAML/JSON models to RDF graphs     |
|  - W3C SHACL Core shapes (structural, disjointness, realization,      |
|    vocabulary membership, sh:oneOrMorePath transitive closure)        |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Fast CI & Design-Time Verification (Node.js runtime)                 |
|  - Level 1: Vale (~100 ms, case-insensitive, skips ### Term headers)   |
|  - Level 2: AJV (Draft 2020-12) / @sourcemeta/jsonschema + SHACL Core |
|  - Level 3: PTIME Datalog engine (witness paths, lifecycles, dup forms)|
|  - Level 3+ (Optional): Alloy export for contradiction/reachability   |
+-----------------------------------------------------------------------+
```

### A.1 Authoring & Metamodel Schema — YAML / JSON + JSON Schema 2020-12

- **Format**: Bounded Context vocabularies, governance taxonomies, architecture topologies, and Lifecycles are authored in YAML or JSON and validated by a minimal published JSON Schema 2020-12 metamodel (`@sourcemeta/jsonschema` or `ajv` Draft 2020-12).
- **Vocabulary Scope Hierarchy** (aligned with ISO 1087 / ISO 704 `Corpus` and `Domain` terminology):

| UQL Scope | Real-World Mapping | Concrete Home |
|---|---|---|
| **Document** | Single document (`README.md`, ADR, RFC) | In-document `## Glossary` using `### Term` subheadings (lowercase `#slug` anchors — never Markdown tables or unsupported colon definition lists; optional `Forms: ...` line when alternate or inflected surface forms exist, defaulting to the heading label). **Omit `## Glossary` completely** when an out-of-doc glossary (`Corpus`, `Domain`, or `Enterprise`) already defines every Concept in the document; include `## Glossary` only for standalone docs without an external glossary or for single-doc terms missing from referenced Vocabularies |
| **Corpus** | Repository / document collection | Repo-level glossary — `docs/glossary.md` (`### Term` subheadings with optional `Forms: ...` so `./docs/glossary.md#term` resolves to the lowercase anchor in any CommonMark renderer) or W3C SKOS-aligned YAML/JSON (`docs/glossary.yaml`, linking via lowercase `./docs/glossary.yaml#term`); promoted when more than one document reuses a term |
| **Domain** | Project / Bounded Context spanning repos | Shared project/domain W3C SKOS (JSON-LD 1.1) vocabulary URI or repository |
| **Enterprise** | Organization-wide vocabulary | Published enterprise governance URI (external ISO/W3C/IETF standards are referenced directly by URI) |

- **Data-Driven Taxonomies**: Domain-specific Enumeration values (open or closed) live inside `vocabulary.concepts` as context data rather than hardcoded JSON Schema `enum` arrays.
- **Historical research prototype**: [uql-core.schema.json](../spikes/option-comparison/schemas/uql-core.schema.json) *(pre-v0.4.0 spike — predates unified `references:` and `Vocabulary Scope`)*.

### A.2 Level 1: Single-File Drop-In `.md` SSOT (via Temporary `.uql`) + Vale

UQL applies in-place to any standard repository (`README.md`, ADRs, RFCs, design docs) **without imposing any extra directories or parallel source files**. Only one file (`doc.md`) lives in version control as the Single Source of Truth (SSOT); `.uql` exists strictly as a temporary intermediate build artifact during transformation and verification:

#### 1. Uncompiled Draft / Temporary Intermediate (`.uql`)

An author writes or edits a normal Markdown file (`doc.md`). During UQL processing, the document is normalized into a temporary bracket-free `.uql` intermediate holding ordered `references:` in YAML frontmatter (top-to-bottom transitive precedence: pulling one context pulls all its transitive References depth-first with a visited-URI set) and pure, delimiter-free body prose (zero `[[...]]`, zero inline URLs, zero inline verbatim quotes):

```markdown
---
references:
  - Account: https://example.org/accounting/concepts#account
  - Interbank account: https://example.org/settlement/concepts#account
  - Glossary: https://example.org/accounting/glossary.json
  - Summa de Arithmetica:
      uri: https://example.org/pacioli-1494
      quote: "Luca Pacioli: A person should not go to sleep at night until the debits equal the credits."
---

# Double-entry balance

Every Ledger entry balances its Debit and Credit, as established in Summa de Arithmetica.

- Every Transfer records a Debit Account and a Credit Account.
```

- **Precedence**: Local Concepts first, then `references:` top-to-bottom. Placing `Account: <uri>` above `Glossary: <uri>` overrides `Account` locally without brackets in the body.
- **Bracket-Free Aliasing**: Adding `Interbank account: <uri>` disambiguates a second context's Concept cleanly in plain prose.
- **Quotes & External References**: Verbatim quotes live in `quote:` inside frontmatter so body prose stays declarative and concise (inline external URLs or long quotes emit `UQL-D07 InlineReferenceLeak`).
- **Diagnostics**: Missing targets emit `UQL-D01`, duplicate Reference labels emit `UQL-D02`, duplicate surface forms within the same Vocabulary emit `UQL-D03`, self-referencing definitions emit `UQL-D04`, and bracket/delimiter-suffix hacks emit `UQL-D08`.

#### 2. Compiled Waterstamped `.md` (Persisted Single Source of Truth)

Compilation is **all-or-none**: only when all applicable UQL checks pass with zero errors is the compiled `.md` written back as the persisted SSOT and the temporary `.uql` artifact discarded. The compiled `.md` carries:

- **Frontmatter Header as Invisible Waterstamp & Scope**: The compiled `.md` header (`uql`, `sha256`, and the preserved ordered `references:` — no partial conformance levels and no volatile timestamps) is wrapped in an HTML comment (`<!-- ... -->`, a valid CommonMark HTML block) so it remains **invisible** in GitHub, Azure DevOps, and plain CommonMark renderers while still attesting that the document passed all UQL checks untouched and preserving scope for future edits. Values inside `references:` (URIs and `quote:` strings) must not contain `--`. (The transient `.uql` intermediate unwraps `<!-- ... -->` to standard `--- ... ---` YAML frontmatter so Vale ignores it natively.)
  - **Exact `sha256` Byte Canonicalization**: Compute SHA-256 (`shasum -a 256`) over the **UTF-8, LF-normalized (`\n`) bytes of the final compiled `.md` file with only the `uql:` and `sha256:` header lines removed** (retaining `<!--` and `-->` delimiters when `references:` is present, or stripping the entire empty `<!--\n-->` block when no `references:` exist), ending with a single trailing `\n`.
- **Standard CommonMark Shortcut Reference Links & Lowercase Slugs**: Case-insensitive maximal-munch matching runs across headings, body blocks, and `## Glossary` definitions while preserving original surface text and casing verbatim: it emits `[term]` / `[Term]` whenever the matched surface text matches the canonical label case-insensitively (for example, `[debit account]` and `[Debit Account]` both resolve case-insensitively to `[Debit Account]: ...#debit-account` per CommonMark Section 4.7), and emits `[surface form][CanonicalId]` strictly when the surface text differs beyond case (such as inflections `[compatibility branches][Compatibility Branch]`). Every local anchor and URI fragment uses a **lowercase `#slug`** (for example `#debit-account`, never `#DebitAccount`). Ordinary headings are not exempt and link matched Concepts normally; only a Concept's own `### Term` declaration heading inside `## Glossary` (plus its `Forms:` line) stays unlinked to avoid self-links (`UQL-D04`) and keep lowercase `#slug` anchors intact, while cross-links to *other* Concepts inside `## Glossary` definitions emit normally. Deduplicated bottom link definitions (`[CanonicalId]: <URI-or-#slug> "Optional Reference.quote"`) are ordered by **first appearance** in the compiled document (omitting the title string unless `Reference.quote` is present) — natively clickable in any CommonMark renderer without plugins:

```markdown
<!--
uql: 0.4.0
sha256: <deterministic-sha256-of-references-and-compiled-body>
references:
  - Account: https://example.org/accounting/concepts#account
  - Interbank account: https://example.org/settlement/concepts#account
  - Glossary: https://example.org/accounting/glossary.json
  - Summa de Arithmetica:
      uri: https://example.org/pacioli-1494
      quote: "Luca Pacioli: A person should not go to sleep at night until the debits equal the credits."
-->

# Double-entry balance

Every [Ledger] entry balances its [Debit] and [Credit], as established in [Summa de Arithmetica].

- Every [Transfer] records a [Debit Account] and a [Credit Account].

[Ledger]: https://example.org/accounting/concepts#ledger
[Debit]: https://example.org/accounting/concepts#debit
[Credit]: https://example.org/accounting/concepts#credit
[Transfer]: https://example.org/accounting/concepts#transfer
[Debit Account]: https://example.org/accounting/concepts#debit-account
[Credit Account]: https://example.org/accounting/concepts#credit-account
[Summa de Arithmetica]: https://example.org/pacioli-1494 "Luca Pacioli: A person should not go to sleep at night until the debits equal the credits."
```

When a human or agent edits `doc.md` later, its `sha256` waterstamp becomes stale until re-verified and re-compiled (reusing the `references:` already preserved in frontmatter).

#### 3. Prose Linting — Vale

- **Tool**: [Vale](https://vale.sh/) (single-binary prose linter with CI exit codes and IDE/LSP support).
- **Generated Rules**: A build step reads the ordered frontmatter `references:` to assemble the active Vocabulary in precedence order and compiles Vale style files (`UQL.*`):
  - **Surface-form terminology**: Matches declared forms case-insensitively (`ignorecase: true` uniformly) and flags forbidden synonyms or bracket/delimiter-suffix workarounds.
  - **Heading & code-span hygiene**: Headings are **not** exempt from UQL; only a Concept's own `### Term` declaration heading inside `## Glossary` (and its `Forms:` metadata line) is excluded from self-matching (`UQL-D04`) so lowercase `#slug` anchors stay intact. Vale natively ignores YAML frontmatter, inline code, and fenced code blocks.
  - **Reference & uniform Prose rules**: Built-in `existence` rules enforce inline-URL/quote bans (`UQL-D07`), delimiter-suffix bans (`UQL-D08`), and uniform `Prose` grammar hygiene grounded in [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/) and [Universal Dependencies Features](https://universaldependencies.org/u/feat/) (`NOUN`/`PROPN` resolved in scope, `VERB` with `Tense=Pres` and `Voice=Act`, zero freestanding `ADJ`/`ADV`/`INTJ`/`X` outside defined Concepts, closed-class function words permitted — applied identically across headings, Concept definitions, and body blocks, with no descriptive-detail carve-out, plus any supplied Document Schema rules).
- **YAML Prose Adapter**: Prose stored inside YAML fields (`body`, `specification`, `smells`, etc.) projects deterministically to Markdown for Vale linting (~24 ms for ~370 entries in [Prose Linting Evaluation](./research/prose-linting-vale-vs-remark.md)).
- **Reference prototypes**: [skills/uql/SKILL.md](../skills/uql/SKILL.md) (agent skill instructions); historical pre-v0.4.0 spike: [run-vale.mjs](../spikes/prose-linters/run-vale.mjs).

### A.3 Level 2–3: Standard Graph Interchange — JSON-LD 1.1 + W3C SHACL Core

- **Graph Projection**: Each UQL metamodel ships a standard JSON-LD 1.1 `@context` aligned with **W3C SKOS** (`skos:ConceptScheme`, `skos:Concept`, `skos:prefLabel`, `skos:altLabel`, `skos:definition`) mapping YAML/JSON structures directly to URI-addressed RDF triples (`@id`, `@type`, `rdfs:subClassOf`, `uql:realizes`, `uql:dependsOn`, `uql:referencesConcept`) — zero hand-authored RDF/Turtle required.
- **Standard Constraint Interchange**: W3C SHACL Core expresses UQL Statement Forms 1–5 portably:
  - Form 1 (Taxonomy & closed Enumeration membership): `rdfs:subClassOf` + `sh:class` over context-declared enumeration members (`UQL-V02`).
  - Form 2 (Disjointness): `sh:targetClass` + `sh:not [ sh:class ... ]` (`UQL-V01`).
  - Form 3 (Existence / Realization): `sh:path uql:realizes; sh:minCount 1; sh:class ...` (`UQL-V03`).
  - Form 4 (Direct & Transitive Prohibition): `sh:path [ sh:oneOrMorePath uql:dependsOn ]; sh:not [ sh:class ... ]` (`UQL-V04`).
  - Form 5 (Cardinality): `sh:minCount` / `sh:maxCount` (`UQL-V05`).
- **Node.js Runtime**: Executed via `jsonld`, `n3`, and `rdf-validate-shacl` (~50 ms across benchmark suites in [Tracer-Bullet Results](./research/tracer-bullet-results.md)).
- **Historical research prototype**: [shapes.ttl](../spikes/option-comparison/option-c-jsonld-shacl/shapes.ttl) and [verify.mjs](../spikes/option-comparison/option-c-jsonld-shacl/verify.mjs) *(pre-v0.4.0 spike)*.

### A.4 Level 3: Witness Paths, Lifecycles & Glossary Graph — PTIME Datalog (+ Optional Alloy)

Pure SHACL Core reports violating endpoints without intermediate witness hops, and multi-argument (from, event, to) lifecycle checks require SPARQL extensions not executed by lightweight JS SHACL engines.

- **Fast CI Engine (PTIME Datalog)**: A compact, function-free Horn-clause engine with stratified negation in Node/TS (~11 ms across benchmark suites) complements SHACL Core for:
  - Exact multi-hop witness paths `(e0, e1, …, ek)` on `UQL-V04` transitive violations.
  - Statement Form 6 (Lifecycle trace verification and terminal-state protection: `UQL-D06`, `UQL-V06`).
  - Glossary diagnostics: duplicate surface-form collisions (`UQL-D03`) and self-referencing definitions (`UQL-D04`). (Mutual cross-references between distinct Concepts are permitted and not flagged.)
- **Optional Design-Time Consistency (Alloy)**: Exporting UQL concepts, relations, lifecycles, and statements to Alloy (bounded relational SAT solving) provides decidable design-time contradiction and reachability checking without slowing routine PR CI.
- **Historical research prototype**: [datalog.mjs](../spikes/option-comparison/option-b-datalog/datalog.mjs) and [verify.mjs](../spikes/option-comparison/option-b-datalog/verify.mjs) *(pre-v0.4.0 spike)*.

---

## Part B: Domain Algebra Reference Stack (Optional)

Part B is independent of Part A's prose and graph-validation toolchain; teams adopting [Domain Algebra](./rfcs/domain-algebra.md) can bind a Bounded Context's Domain Algebra to TypeSpec while feeding its types and doc comments back into Part A's Vocabulary and Vale styles.

### B.1 Domain Algebra Authoring — Strict Primitive-Free TypeSpec Profile

The Domain Algebra uses TypeSpec (`@typespec/compiler`) restricted to a strict primitive-free profile (no `@typespec/http`, no serialization discriminators, no built-in primitives):

| Domain Algebra Construct | TypeSpec Representation |
|---|---|
| **Bounded Context** | `namespace` + cross-file `import` |
| **Atom** (opaque leaf) | Bare opaque scalar: `scalar LoanId;` (no `extends string`) |
| **Product** | `model` whose fields reference only Atoms, Products, Sums, Collections, or Sets |
| **Sum** (`closed` / `open`) | `@closed union` / `@open union` over domain types (zero string-literal discriminators) |
| **Collection** | Intrinsically non-empty multiset (`minItems: 1` on wire projection; duplicates permitted), encapsulated either as a dedicated named type (`model ReadingNotes is Collection<Note>;`) or as an encapsulated member of a named composite `model` (`model WorkOrder { jobs: Collection<Job>; schedule: Schedule; }`); only the named container appears in `op` and `union` signatures |
| **Set** | Intrinsically non-empty distinct container (`minItems: 1`, `uniqueItems: true` on wire projection; distinct in type from `Collection<T>` so transforms such as `Collection<T> -> Set<T>` are type-checked), encapsulated either as a dedicated named type (`model BorrowedBooks is Set<BookId>;`) or as an encapsulated member of a named composite `model`; only the named container appears in `op` and `union` signatures (ordering remains an `op`, not a container type) |
| **Operation** | Pure signature: `op assessStanding(loan: Loan, onDate: CalendarDate): LoanStanding;` |

**Compile-Time Domain Algebra Enforcement**: A TypeSpec linter rule (`defineLinter`) inspects every `model`, `union`, `scalar`, and `op` inside domain namespaces and emits a Diagnostic error whenever:
- A built-in primitive (`string`, `int32`, `boolean`, `utcDateTime`, raw `T[]`, or literal type) appears.
- An unnamed `union` or anonymous optionality (`T | null`, `T?`, `Optional<T>`) appears anywhere — every alternative outcome (including presence vs. absence) is bound to a named domain type `Y`.
- An unencapsulated `Collection<T>` or `Set<T>` appears directly in an `op` parameter or return, a `union` variant, or nested inside another container — both are intrinsically non-empty and permitted strictly inside a dedicated named wrapper or a named composite `model`, with only the named container referenced forward.
- An unbounded open sequence (`Stream<T>`) appears inside a Domain Algebra whose Bounded Context does not explicitly declare a stream-management domain (and even within stream-management domains, `Stream<T>` stays encapsulated inside a named container); otherwise streaming, pagination, and batching belong strictly in Representation Bindings.

### B.2 Concrete Representation Bindings & Transport Projection — TypeSpec `@@` Augments

A separate concrete file imports the pure Domain Algebra without modifying it and attaches wire or storage encodings strictly to opaque Atoms via TypeSpec augment decorators (`@@`):

```tsp
import "./domain.tsp";
using Uql;

@@wire(Library.LoanId, "uuid");
@@wire(Library.DueDate, "iso-date");
@@wire(Library.FineAmount, "decimal>=0");
```

From this concrete binding layer, emitters project downstream targets while keeping the Domain Algebra untouched:

- **Synchronous REST Contracts**: OpenAPI 3.1 (attaching routes, query parameters, and discriminator strategies strictly in the REST binding).
- **Asynchronous Event / State Contracts**: JSON Schema 2020-12 envelopes (isolating wire idioms such as `oneOf` + `const` from the domain model).
- **Encapsulated Domain Code Skeletons**: Opaque primitive wrappers, private-field composite records, exhaustive fold/visitor interfaces, and pure Model → Model signatures.
- **UQL Bridge**: An optional `$onEmit` emitter projects TypeSpec types and doc comments into Part A's JSON-LD / Datalog graph and Vale vocabulary rules.

---

## Rejected Tooling & Standards

| Candidate | Reason for Rejection in Reference Stack |
|---|---|
| **SMT-LIB (general FOL)** | Undecidable with quantifiers; high encoding cost; poor counterexample mapping to domain models ([Prior Art & Trade-Offs](./research/prior-art-and-tradeoffs.md)). |
| **LinkML** | Pulls in ~80+ Python packages (Sphinx, SQLAlchemy, antlr4, pyoxigraph), emits OWL global-property warnings on reused slot names, and still requires custom SHACL/Datalog for transitive and lifecycle rules ([Tracer-Bullet Results](./research/tracer-bullet-results.md)). |
| **CUE** | Acyclic lattice evaluator cannot express general transitive closure over arbitrary graphs and maps JSON Schema 2020-12 `$dynamicRef` lossily ([Prior Art & Trade-Offs](./research/prior-art-and-tradeoffs.md)). |
| **Pure CNLs (ACE, SBVR, GF) as primary syntax** | High authoring friction and strict parser rejection stalled developer adoption; replaced by structured modeling + Vale + deterministic prose projection ([Prior Art & Trade-Offs](./research/prior-art-and-tradeoffs.md)). |
| **Unrestricted TypeSpec inside Domain Core** | Using raw primitives (`string`, `int32`), string-literal discriminators, and `@route` inside domain files leaks transport concerns upward; replaced in Part B by the strict primitive-free TypeSpec profile + external `@@` Representation Bindings. |
| **KerML / SysML v2 & Context Mapper (CML)** | Conceptual patterns (Definition vs. Usage, DDD Context Maps) are adopted; heavyweight MBSE/JVM toolchains are rejected. |

---

## Implementation Open Items

1. **Unified Rule Compilation (Part A)**: Define the compact YAML rule schema that compiles deterministically to both SHACL Core shapes and Datalog checks (avoiding hand-maintained duplicates).
2. **YAML-to-Vale Source Mapping (Part A)**: Map Vale line/column diagnostics from projected Markdown back to originating YAML file paths, line numbers, and entry IDs.
3. **In-Place `.md` Compiler & Waterstamp Verifier (Part A)**: Build a deterministic compiler that transforms a `.md` file via a temporary `.uql` pass using frontmatter `references:` and case-insensitive Vocabulary forms, writing back waterstamped `.md` with CommonMark shortcut reference links and frontmatter `sha256`.
4. **Alloy Exporter (Part A)**: Prototype bounded-scope Alloy export for design-time rule-contradiction and lifecycle reachability checks.
5. **TypeSpec Wire-Projection & UQL Emitters (Part B)**: Build the `$onEmit` emitters merging a primitive-free Domain Algebra with `@@wire(...)` bindings into OpenAPI 3.1, JSON Schema 2020-12, encapsulated code skeletons, and Part A graph/Vale artifacts.

---

## References

- [CommonMark](https://spec.commonmark.org/0.31.2/) — CommonMark Specification (Section 4.7 Link reference definitions)
- [Vale](https://vale.sh/) — Syntax-aware prose linter
- [JSON Schema 2020-12](https://json-schema.org/specification) — Structural schema specification
- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) — Linked Data JSON serialization
- [W3C SHACL](https://www.w3.org/TR/shacl/) — Shapes Constraint Language
- [Alloy](https://alloytools.org/) — Bounded relational model finder
- [TypeSpec](https://typespec.io/) — Extensible modeling compiler and linter framework (Part B)
- [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) — REST API specification (Part B)
- [SKOS](https://www.w3.org/TR/skos-reference/) & [OntoLex-Lemon](https://www.w3.org/2016/05/ontolex/) — Vocabulary and lexical modeling standards
- [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/) & [Features](https://universaldependencies.org/u/feat/) (aligned with ISO 24611 MAF) — Standard open/closed part-of-speech classes and morphological tense/voice features
