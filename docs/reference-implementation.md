# Reference Implementation & Tooling Bindings

- **Version**: 0.2.0
- **Implements**:
  - **Part A — UQL**: [Ubiquitous Language (UQL)](./rfcs/ubiquitous-language.md) (v0.3.0)
  - **Part B — Domain Algebra (Optional)**: [Domain Algebra](./rfcs/domain-algebra.md) (v0.1.0)
- **Status**: Draft
- **Date**: 2026-12-13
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
|  - Prose References: CommonMark link reference definitions in         |
|    ## References (ordered import precedence, overrides, & quotes)     |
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
|  - Level 1: Vale (~100 ms, scope: ~heading, case-sensitive markers)   |
|  - Level 2: AJV (Draft 2020-12) / @sourcemeta/jsonschema + SHACL Core |
|  - Level 3: PTIME Datalog engine (witness paths, lifecycles, cycles)  |
|  - Level 3+ (Optional): Alloy export for contradiction/reachability   |
+-----------------------------------------------------------------------+
```

### A.1 Authoring & Metamodel Schema — YAML / JSON + JSON Schema 2020-12

- **Format**: Bounded Context vocabularies, governance taxonomies, architecture topologies, and Lifecycles are authored in YAML or JSON and validated by a minimal published JSON Schema 2020-12 metamodel (`@sourcemeta/jsonschema` or `ajv` Draft 2020-12).
- **Data-Driven Taxonomies**: Domain-specific Enumeration values (open or closed) live inside `vocabulary.concepts` as context data rather than hardcoded JSON Schema `enum` arrays.
- **Reference prototype**: [uql-core.schema.json](../spikes/option-comparison/schemas/uql-core.schema.json).

### A.2 Level 1: Ordered Prose References & Linting — CommonMark + Vale

#### Academic-Style Ordered References (CommonMark Section 4.7)

Prose documents keep inline URLs, verbatim quotes, and inline context brackets out of the body by placing all citations, Vocabulary imports, and Concept overrides in a trailing `## References` section using standard CommonMark link reference definitions (`[Label]: <URI> "Optional verbatim quote"`):

```markdown
# Double-entry balance

Every Ledger entry balances its Debit and Credit, as established in Summa de Arithmetica.

- Every Transfer records a Debit Account and a Credit Account.

## References

[Summa de Arithmetica]: https://example.org/pacioli-1494 "Luca Pacioli: A person should not go to sleep at night until the debits equal the credits."
[Account]: https://example.org/accounting/concepts#Account
[Interbank account]: https://example.org/settlement/concepts#Account
[Glossary]: https://example.org/accounting/glossary.yaml
```

Order inside `## References` is semantically meaningful, implementing UQL v0.3.0's **transitive top-to-bottom Reference flattening** (pulling one context pulls all its transitive References depth-first with a visited-URI set):

- **Precedence**: Entries resolve top-to-bottom (local Concepts first, then References in declaration order). Placing `[Account]: <uri>` above `[Glossary]: <uri>` binds `Account` to that specific Concept without bracket markup in body sentences.
- **Bracket-Free Aliasing**: Adding `[Interbank account]: <uri>` disambiguates a second context's Concept cleanly in plain prose.
- **Quotes & Citations**: Verbatim quotes live strictly in the optional title string (`"..."`) of a Reference, allowing humans and agents to inspect source passages on demand without cluttering declarative prose (inline URLs or quotes emit `UQL-D07`).
- **Diagnostics**: Missing targets emit `UQL-D01`, duplicate Reference labels emit `UQL-D02`, duplicate surface forms within the same Vocabulary emit `UQL-D03`, and delimiter-suffix workarounds emit `UQL-D08`.

#### Prose Linting — Vale

- **Tool**: [Vale](https://vale.sh/) (single-binary prose linter with CI exit codes and IDE/LSP support).
- **Generated Rules**: A build step reads each document's ordered `## References` to assemble the active Vocabulary in precedence order and compiles Vale style files (`UQL.*`):
  - **Surface-form terminology**: Matches declared forms (singular, plural, multi-word phrases) and flags forbidden synonyms or delimiter-suffix workarounds.
  - **Case-sensitive split**: All-caps markers and acronyms (`caseSensitive: true`) compile to `ignorecase: false` rules so ordinary lowercase words do not trigger false positives.
  - **Heading & code-span hygiene**: Terminology rules set `scope: ~heading` to eliminate heading false positives; Vale natively ignores inline code and fenced code blocks.
  - **Editorial & level-specific rules**: Built-in `existence` rules enforce hedging bans, inline-URL bans outside `## References`, and declarative present-tense discipline per document level.
- **YAML Prose Adapter**: Prose stored inside YAML fields (`body`, `specification`, `smells`, etc.) projects deterministically to Markdown for Vale linting (~24 ms for ~370 entries in [Prose Linting Evaluation](./research/prose-linting-vale-vs-remark.md)).
- **Reference prototype**: [run-vale.mjs](../spikes/prose-linters/run-vale.mjs).

### A.3 Level 2–3: Standard Graph Interchange — JSON-LD 1.1 + W3C SHACL Core

- **Graph Projection**: Each UQL metamodel ships a standard JSON-LD 1.1 `@context` mapping YAML/JSON structures directly to URI-addressed RDF triples (`@id`, `@type`, `rdfs:subClassOf`, `uql:realizes`, `uql:dependsOn`, `uql:referencesConcept`) — zero hand-authored RDF/Turtle required.
- **Standard Constraint Interchange**: W3C SHACL Core expresses UQL Statement Forms 1–5 portably:
  - Form 1 (Taxonomy & closed Enumeration membership): `rdfs:subClassOf` + `sh:class` over context-declared enumeration members (`UQL-V02`).
  - Form 2 (Disjointness): `sh:targetClass` + `sh:not [ sh:class ... ]` (`UQL-V01`).
  - Form 3 (Existence / Realization): `sh:path uql:realizes; sh:minCount 1; sh:class ...` (`UQL-V03`).
  - Form 4 (Direct & Transitive Prohibition): `sh:path [ sh:oneOrMorePath uql:dependsOn ]; sh:not [ sh:class ... ]` (`UQL-V04`).
  - Form 5 (Cardinality): `sh:minCount` / `sh:maxCount` (`UQL-V05`).
- **Node.js Runtime**: Executed via `jsonld`, `n3`, and `rdf-validate-shacl` (~50 ms across benchmark suites in [Tracer-Bullet Results](./research/tracer-bullet-results.md)).
- **Reference prototype**: [shapes.ttl](../spikes/option-comparison/option-c-jsonld-shacl/shapes.ttl) and [verify.mjs](../spikes/option-comparison/option-c-jsonld-shacl/verify.mjs).

### A.4 Level 3: Witness Paths, Lifecycles & Glossary Graph — PTIME Datalog (+ Optional Alloy)

Pure SHACL Core reports violating endpoints without intermediate witness hops, and multi-argument (from, event, to) lifecycle checks require SPARQL extensions not executed by lightweight JS SHACL engines.

- **Fast CI Engine (PTIME Datalog)**: A compact, function-free Horn-clause engine with stratified negation in Node/TS (~11 ms across benchmark suites) complements SHACL Core for:
  - Exact multi-hop witness paths `(e0, e1, …, ek)` on `UQL-V04` transitive violations.
  - Statement Form 6 (Lifecycle trace verification and terminal-state protection: `UQL-D06`, `UQL-V06`).
  - Glossary graph diagnostics: duplicate surface-form collisions (`UQL-D03`), self-referencing definitions (`UQL-D04`), and circular definition pairs (`UQL-D05`).
- **Optional Design-Time Consistency (Alloy)**: Exporting UQL concepts, relations, lifecycles, and statements to Alloy (bounded relational SAT solving) provides decidable design-time contradiction and reachability checking without slowing routine PR CI.
- **Reference prototype**: [datalog.mjs](../spikes/option-comparison/option-b-datalog/datalog.mjs) and [verify.mjs](../spikes/option-comparison/option-b-datalog/verify.mjs).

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
3. **Site Rendering & Anchor Injection (Part A)**: Build a deterministic HTML anchor-link pass driven by ordered `## References`, Vocabulary forms, and `caseSensitive` flags so rendered docs auto-link domain terms without bracket markup.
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
