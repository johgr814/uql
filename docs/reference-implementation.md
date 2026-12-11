# UQL Reference Implementation & Tooling Bindings

- **Implements**: [RFC 0001: Ubiquitous Language (UQL)](./rfcs/0001-ubiquitous-language.md)
- **Status**: Draft
- **Date**: 2026-12-10
- **Empirical Basis**: [Research 0001](./research/0001-prior-art-and-tradeoffs.md) · [Research 0002](./research/0002-tracer-bullet-results.md) · [Research 0003](./research/0003-prose-linting-vale-vs-remark.md)

---

## Purpose

This document binds the abstract layers and Conformance Levels of [RFC 0001](./rfcs/0001-ubiquitous-language.md) to concrete published standards, authoring syntaxes, and tooling. Keeping concrete specifications and tools here allows the UQL core specification to remain technology-independent while giving implementers a single, verified reference stack.

---

## Reference Stack Overview

```text
+-----------------------------------------------------------------------+
|  Authoring & Concrete Representation Bindings                         |
|  - Domain Algebra: Strict primitive-free TypeSpec profile (.tsp)      |
|    with bare opaque scalars, model-only unions/products, Collection/  |
|    Set, pure Model -> Model ops, and primitive-ban linter rule        |
|  - Representation Binding: Concrete .tsp importing the Domain Algebra |
|    via @@ augment decorators to bind Atom encodings & project         |
|    OpenAPI 3.1, JSON Schema 2020-12, and encapsulated code skeletons  |
|  - Governance / Architecture Models: YAML/JSON + JSON Schema 2020-12  |
|  - Prose References: CommonMark link reference definitions in         |
|    ## References (ordered import precedence, overrides, & quotes)     |
|  - Level 1 Prose Linting: Vale (styles generated from ordered scope)  |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Standard Graph Interchange                                           |
|  - JSON-LD 1.1 @context projecting models & TypeSpec AST to RDF       |
|  - W3C SHACL Core shapes (structural, disjointness, realization,      |
|    vocabulary membership, sh:oneOrMorePath transitive closure)        |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Fast CI & Design-Time Verification (Node.js runtime)                 |
|  - Level 1: Vale (~100 ms, scope: ~heading, case-sensitive markers)   |
|  - Level 2: TypeSpec compiler + primitive-ban linter + AJV / SHACL    |
|  - Level 3: PTIME Datalog engine (witness paths, lifecycles, cycles)  |
|  - Level 3+ (Optional): Alloy export for contradiction/reachability   |
+-----------------------------------------------------------------------+
```

---

## Layer-by-Layer Bindings

### 1. Domain Algebra Authoring — Strict Primitive-Free TypeSpec Profile

The Domain Algebra uses TypeSpec (`@typespec/compiler`) restricted to a **strict primitive-free profile** (no `@typespec/http`, no serialization discriminators, no built-in primitives).

| RFC 0001 Construct | TypeSpec Representation |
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
- An unnamed `union` or anonymous optionality (`T | null`, `T?`, `Optional<T>`) appears anywhere — every alternative outcome (including found vs. absent) is bound to a named domain type `Y`.
- An unencapsulated `Collection<T>` or `Set<T>` appears directly in an `op` parameter/return, a `union` variant, or nested inside another container — both `Collection<T>` (duplicates permitted) and `Set<T>` (elements distinct, distinct in type from `Collection<T>`) are intrinsically non-empty (absence of elements is modeled as an explicit named variant in a closed `union`) and are permitted strictly when wrapped as a dedicated named `model Y is Collection<T>;` / `model Y is Set<T>;` or encapsulated as a member of a named composite `model` (such as `WorkOrder` holding `jobs: Collection<Job>` alongside sibling domain members), with only the named container referenced forward.
- An unbounded open sequence (`Stream<T>`) appears inside a Domain Algebra whose Bounded Context does not explicitly declare a stream-management domain (and even within stream-management domains, `Stream<T>` stays encapsulated inside a named container); otherwise streaming, pagination, and batching belong strictly in Representation Bindings.

This gives instant IDE diagnostics and enforces primitive-free encapsulation, named container wrapping, and transport isolation by construction.

---

### 2. Concrete Representation Bindings & Transport Projection — TypeSpec `@@` Augments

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
- **Alternative Mode**: Repositories maintaining hand-crafted OpenAPI or JSON Schema files can bind them as Level 4 targets verified for conformance against the Domain Algebra.

---

### 3. Governance & Architecture Models — YAML / JSON + JSON Schema 2020-12

- **Format**: Governance hierarchies, Bounded Context vocabularies, architecture topologies, and Lifecycles are authored in YAML or JSON and validated by a minimal published JSON Schema 2020-12 metamodel (`@sourcemeta/jsonschema` or `ajv` Draft 2020-12).
- **Data-Driven Taxonomies**: Domain-specific Enumeration values (open or closed) live inside `vocabulary.concepts` as context data rather than hardcoded JSON Schema `enum` arrays.
- **Reference prototype**: [uql-core.schema.json](../spikes/0001-option-comparison/schemas/uql-core.schema.json).

---

### 4. Level 1: Ordered Prose References & Linting — CommonMark + Vale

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

Order inside `## References` is semantically meaningful, matching import blocks in programming languages:

- **Precedence**: Entries resolve top-to-bottom. Placing `[Account]: <uri>` above `[Glossary]: <uri>` binds `Account` to that specific Concept without bracket markup in body sentences.
- **Bracket-Free Aliasing**: Adding `[Interbank account]: <uri>` disambiguates a second context's Concept cleanly in plain prose.
- **Quotes & Citations**: Verbatim quotes live strictly in the optional title string (`"..."`) of a Reference, allowing humans and agents to inspect source passages on demand without cluttering declarative prose.
- **Ambiguity Diagnostics**: Duplicate Reference labels in `## References` or conflicting surface forms within the same Vocabulary emit a Diagnostic error.

#### Prose Linting — Vale

- **Tool**: [Vale](https://vale.sh/) (single-binary prose linter with CI exit codes and IDE/LSP support).
- **Generated Rules**: A build step reads each document's ordered `## References` (plus doc comments extracted from TypeSpec Domain Algebras) to build the active Vocabulary in precedence order and compiles Vale style files (`UQL.*`):
  - **Surface-form terminology**: Matches declared forms (singular, plural, multi-word phrases) and flags forbidden synonyms or delimiter-suffix workarounds.
  - **Case-sensitive split**: All-caps markers and acronyms (`caseSensitive: true`) compile to `ignorecase: false` rules so ordinary lowercase words do not trigger false positives.
  - **Heading & code-span hygiene**: Terminology rules set `scope: ~heading` to eliminate heading false positives; Vale natively ignores inline code and fenced code blocks.
  - **Editorial & level-specific rules**: Built-in `existence` rules enforce hedging bans, inline-URL bans outside `## References`, and declarative present-tense discipline per document level.
- **YAML Prose Adapter**: Prose stored inside YAML fields (`body`, `specification`, `smells`, etc.) projects deterministically to Markdown for Vale linting (~24 ms for ~370 entries in [Research 0003](./research/0003-prose-linting-vale-vs-remark.md)).
- **Reference prototype**: [run-vale.mjs](../spikes/0002-prose-linters/run-vale.mjs).

---

### 5. Level 2–3: Standard Graph Interchange — JSON-LD 1.1 + W3C SHACL Core

- **Graph Projection**: Both the YAML/JSON metamodel (via a standard JSON-LD 1.1 `@context`) and a TypeSpec emitter (`$onEmit`) project Bounded Contexts into URI-addressed RDF triples (`@id`, `@type`, `rdfs:subClassOf`, `uql:realizes`, `uql:dependsOn`, `uql:referencesConcept`) — zero hand-authored RDF/Turtle required.
- **Standard Constraint Interchange**: W3C SHACL Core expresses structural and graph invariants portably:
  - Cross-context subtype propagation & disjointness (`sh:targetClass` + `sh:not [ sh:class ... ]`).
  - Cross-layer realization integrity (`sh:path uql:realizes; sh:minCount 1; sh:class ...`).
  - Data-driven closed vocabulary membership (`sh:class` over context-declared enumeration members).
  - Transitive graph invariants via `sh:oneOrMorePath`.
- **Node.js Runtime**: Executed via `jsonld`, `n3`, and `rdf-validate-shacl` (~50 ms across benchmark suites in [Research 0002](./research/0002-tracer-bullet-results.md)).
- **Reference prototype**: [shapes.ttl](../spikes/0001-option-comparison/option-c-jsonld-shacl/shapes.ttl) and [verify.mjs](../spikes/0001-option-comparison/option-c-jsonld-shacl/verify.mjs).

---

### 6. Level 3: Witness Paths, Lifecycles & Glossary Graph — PTIME Datalog (+ Optional Alloy)

Pure SHACL Core reports violating endpoints without intermediate witness hops, and multi-argument (from, event, to) lifecycle checks require SPARQL extensions not executed by lightweight JS SHACL engines.

- **Fast CI Engine (PTIME Datalog)**: A compact, function-free Horn-clause engine with stratified negation in Node/TS (~11 ms across benchmark suites) complements SHACL Core for:
  - Exact multi-hop witness paths (A → B → C) on transitive violations.
  - Multi-argument Lifecycle trace verification and terminal-state protection.
  - Glossary graph diagnostics: duplicate surface-form collisions across singular and plural entries, self-referencing definitions, circular definition pairs, and cross-context duplication audits.
- **Optional Design-Time Consistency (Alloy)**: Exporting UQL concepts, Domain Algebra sums/products, relations, lifecycles, and statements to Alloy (bounded relational SAT solving) provides decidable design-time contradiction and reachability checking without slowing routine PR CI.
- **Reference prototype**: [datalog.mjs](../spikes/0001-option-comparison/option-b-datalog/datalog.mjs) and [verify.mjs](../spikes/0001-option-comparison/option-b-datalog/verify.mjs).

---

## Rejected Tooling & Standards

| Candidate | Reason for Rejection in Reference Stack |
|---|---|
| **Unrestricted TypeSpec as Domain Model** | Using raw primitives (`string`, `int32`), string-literal discriminators, and `@route` inside domain files leaks transport concerns upward; replaced by the strict primitive-free TypeSpec profile + external `@@` Representation Bindings. |
| **SMT-LIB (general FOL)** | Undecidable with quantifiers; high encoding cost; poor counterexample mapping to domain models ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **LinkML** | Pulls in ~80+ Python packages (Sphinx, SQLAlchemy, antlr4, pyoxigraph), emits OWL global-property warnings on reused slot names, and still requires custom SHACL/Datalog for transitive and lifecycle rules ([Research 0002](./research/0002-tracer-bullet-results.md)). |
| **CUE** | Acyclic lattice evaluator cannot express general transitive closure over arbitrary graphs and maps JSON Schema 2020-12 `$dynamicRef` lossily ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **Pure CNLs (ACE, SBVR, GF) as primary syntax** | High authoring friction and strict parser rejection stalled developer adoption; replaced by structured modeling + Vale + deterministic prose projection ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **KerML / SysML v2 & Context Mapper (CML)** | Conceptual patterns (Definition vs. Usage, DDD Context Maps) are adopted in RFC 0001; heavyweight MBSE/JVM toolchains are rejected. |

---

## Implementation Open Items

1. **TypeSpec Wire-Projection Emitter**: Build the small `$onEmit` emitter that merges a primitive-free Domain Algebra with `@@wire(...)` Representation Bindings to emit OpenAPI 3.1, JSON Schema 2020-12, and encapsulated code skeletons (since stock `@typespec/openapi3` and `@typespec/json-schema` do not serialize bare opaque `scalar`s directly).
2. **TypeSpec → UQL Graph & Vale Emitter**: Emit JSON-LD / Datalog facts and Vale vocabulary rules directly from the compiled TypeSpec program graph.
3. **Unified Rule Compilation**: Define the compact YAML rule schema that compiles deterministically to both SHACL Core shapes and Datalog checks (avoiding hand-maintained duplicates).
4. **YAML-to-Vale Source Mapping**: Map Vale line/column diagnostics from projected Markdown back to originating YAML file paths, line numbers, and entry IDs.
5. **Alloy Exporter**: Prototype bounded-scope Alloy export for design-time rule-contradiction and lifecycle reachability checks.

---

## References

- [TypeSpec](https://typespec.io/) — Extensible modeling compiler and linter framework
- [Vale](https://vale.sh/) — Syntax-aware prose linter
- [JSON Schema 2020-12](https://json-schema.org/specification) — Structural schema specification
- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) — Linked Data JSON serialization
- [W3C SHACL](https://www.w3.org/TR/shacl/) — Shapes Constraint Language
- [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) — REST API specification
- [Alloy](https://alloytools.org/) — Bounded relational model finder
- [SKOS](https://www.w3.org/TR/skos-reference/) & [OntoLex-Lemon](https://www.w3.org/2016/05/ontolex/) — Vocabulary and lexical modeling standards
