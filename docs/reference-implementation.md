# `uql` Reference Implementation & Tooling Bindings

- **Implements**: [RFC 0001: Ubiquitous Language (`uql`)](./rfcs/0001-ubiquitous-language.md)
- **Status**: Draft
- **Date**: 2026-12-10
- **Empirical Basis**: [Research 0001](./research/0001-prior-art-and-tradeoffs.md) · [Research 0002](./research/0002-tracer-bullet-results.md) · [Research 0003](./research/0003-prose-linting-vale-vs-remark.md)

---

## Purpose

This document binds the abstract layers and Conformance Levels of [RFC 0001](./rfcs/0001-ubiquitous-language.md) to concrete published standards, file formats, and tooling. Keeping concrete specifications and tools here allows the `uql` core specification to remain technology-independent while giving implementers a single, tested reference stack.

---

## Reference Stack Overview

```text
+-----------------------------------------------------------------------+
|  Authoring & Surface Projections                                      |
|  - YAML / JSON documents validated by JSON Schema 2020-12             |
|  - Level 1 Prose Linting: Vale (styles generated from Vocabulary)     |
|  - Level 4 Wire Contracts (Optional): TypeSpec -> OpenAPI 3.1 &       |
|    JSON Schema 2020-12                                                |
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
|  - Level 2: AJV (Draft 2020-12) / @sourcemeta/jsonschema + SHACL Core |
|  - Level 3: PTIME Datalog engine (witness paths, lifecycles, cycles)  |
|  - Level 3+ (Optional): Alloy export for contradiction/reachability   |
+-----------------------------------------------------------------------+
```

---

## Layer-by-Layer Bindings

### 1. Authoring & Metamodel Schema — `YAML` / `JSON` + `JSON Schema 2020-12`

- **Format**: Authors write human-readable `YAML` or `JSON` documents representing `Bounded Context`s (`id`, `uri`, `imports`, `vocabulary`, `entities`, `lifecycle`, `statements`).
- **Metamodel Contract**: A minimal published `JSON Schema 2020-12` schema validates local document shape, URI formats, and required fields via standard validators (`@sourcemeta/jsonschema` or `ajv` Draft 2020-12).
- **Data-Driven Taxonomies**: Domain-specific `Enumeration` values (`open` or `closed`) live inside `vocabulary.concepts` as context data rather than hardcoded JSON Schema `enum` arrays.
- **Reference prototype**: [uql-core.schema.json](../spikes/0001-option-comparison/schemas/uql-core.schema.json).

---

### 2. Level 1: Prose & Lexical Linting — `Vale`

- **Tool**: [Vale](https://vale.sh/) (single-binary prose linter with CI exit codes and IDE/LSP support).
- **Generated Rules**: A build step compiles each `Bounded Context`'s active `Vocabulary` (local + imported `Concept`s) into Vale style files (`UQL.*`):
  - **Surface-form terminology**: Matches declared `forms` (singular, plural, multi-word phrases) and flags forbidden synonyms or bracket-suffix workarounds.
  - **Case-sensitive split**: All-caps markers and acronyms (`caseSensitive: true`) compile to `ignorecase: false` rules so ordinary lowercase words do not trigger false positives.
  - **Heading & code-span hygiene**: Terminology rules set `scope: ~heading` to avoid false positives on entry headings; Vale natively ignores inline code and fenced code blocks.
  - **Editorial & level-specific rules**: Built-in `existence` rules enforce hedging bans and declarative present-tense discipline per document level.
- **YAML Prose Adapter**: When prose resides inside YAML fields (`body`, `specification`, `smells`, etc.), a deterministic projection step renders those fields to Markdown for Vale linting (~24 ms for ~370 entries in [Research 0003](./research/0003-prose-linting-vale-vs-remark.md)).
- **Reference prototype**: [run-vale.mjs](../spikes/0002-prose-linters/run-vale.mjs).

---

### 3. Level 2–3: Standard Graph Interchange — `JSON-LD 1.1` + `W3C SHACL Core`

- **Graph Projection**: Each `uql` metamodel ships a standard `JSON-LD 1.1` `@context` mapping YAML/JSON structures directly to URI-addressed RDF triples (`@id`, `@type`, `rdfs:subClassOf`, `uql:realizes`, `uql:dependsOn`, `uql:referencesConcept`) — zero hand-authored RDF/Turtle required.
- **Standard Constraint Interchange**: `W3C SHACL Core` expresses structural and graph invariants portably:
  - Cross-context subtype propagation & disjointness (`sh:targetClass` + `sh:not [ sh:class ... ]`).
  - Cross-layer realization integrity (`sh:path uql:realizes; sh:minCount 1; sh:class ...`).
  - Data-driven closed vocabulary membership (`sh:class` over context-declared enumeration members).
  - Transitive graph invariants via `sh:oneOrMorePath` (e.g., disallowing direct or indirect self-class dependencies).
- **Node.js Runtime**: Executed via `jsonld`, `n3`, and `rdf-validate-shacl` (~50 ms across benchmark suites in [Research 0002](./research/0002-tracer-bullet-results.md)).
- **Reference prototype**: [shapes.ttl](../spikes/0001-option-comparison/option-c-jsonld-shacl/shapes.ttl) and [verify.mjs](../spikes/0001-option-comparison/option-c-jsonld-shacl/verify.mjs).

---

### 4. Level 3: Witness Paths, Lifecycles & Glossary Graph — `PTIME Datalog` (+ Optional `Alloy`)

Pure `SHACL Core` has two empirical limits: it reports violating endpoints without intermediate witness hops, and multi-argument `(from, event, to)` lifecycle trace checks require SPARQL extensions not executed by lightweight JS SHACL engines.

- **Fast CI Engine (`PTIME Datalog`)**: A compact, function-free Horn-clause engine with stratified negation in Node/TS (~11 ms across benchmark suites) complements SHACL Core for:
  - Exact multi-hop witness paths (`A -> B -> C`) on transitive violations.
  - Multi-argument `Lifecycle` trace verification and terminal-state protection.
  - Glossary graph diagnostics: duplicate surface-form collisions across singular/plural entries, self-referencing definitions, circular definition pairs, and cross-context duplication audits.
- **Optional Design-Time Consistency (`Alloy`)**: Neither SHACL nor Datalog proves whether an abstract set of `Statement`s is mutually contradictory or whether a `Lifecycle` contains unreachable states. Exporting `uql` concepts, relations, lifecycles, and statements to **Alloy** (bounded relational SAT solving) provides decidable design-time verification without slowing routine PR CI.
- **Reference prototype**: [datalog.mjs](../spikes/0001-option-comparison/option-b-datalog/datalog.mjs) and [verify.mjs](../spikes/0001-option-comparison/option-b-datalog/verify.mjs).

---

### 5. Level 4 (Optional): Wire Contract Projection — `TypeSpec`

- **Role**: For `Bounded Context`s that publish both synchronous REST APIs (`OpenAPI 3.1`) and asynchronous event/state schemas (`JSON Schema 2020-12`), **TypeSpec** (`@typespec/compiler`, `@typespec/openapi3`, `@typespec/json-schema`) compiles a single domain-type specification into both wire formats (~15 ms emitter time), eliminating cross-transport duplication and isolating wire-format idioms from the domain model.
- **Alternative Mode**: Repositories that maintain hand-crafted `OpenAPI` / `JSON Schema` files directly can treat them as Level 4 bound artifacts verified for conformance against the `Bounded Context` rather than generated from TypeSpec.
- **Downstream Code Enforcement**: Technology-specific code rules remain in dedicated static analyzers (e.g., compiler type checks, language linters, AST pattern scanners) linked as Level 4 targets rather than reimplemented inside `uql`.

---

## Rejected Tooling & Standards

| Candidate | Reason for Rejection in Reference Stack |
|---|---|
| **`SMT-LIB` (general FOL)** | Undecidable with quantifiers; high encoding cost; poor counterexample mapping to domain models ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **`LinkML`** | Pulls in ~80+ Python packages (Sphinx, SQLAlchemy, antlr4, pyoxigraph), emits OWL global-property warnings on reused slot names, and still requires custom SHACL/Datalog for transitive and lifecycle rules ([Research 0002](./research/0002-tracer-bullet-results.md)). |
| **`CUE`** | Acyclic lattice evaluator cannot express general transitive closure over arbitrary graphs and maps JSON Schema 2020-12 `$dynamicRef` lossily ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **Pure CNLs (`ACE`, `SBVR`, `GF`) as primary syntax** | High authoring friction and strict parser rejection stalled developer adoption; replaced by structured YAML/JSON + Vale + deterministic prose projection ([Research 0001](./research/0001-prior-art-and-tradeoffs.md)). |
| **`KerML` / `SysML v2` & `Context Mapper (CML)`** | Conceptual patterns (*Definition vs. Usage*, DDD *Context Maps*) are adopted in RFC 0001; heavyweight MBSE/JVM toolchains are rejected. |

---

## Implementation Open Items

1. **Unified Rule Compilation**: Define the compact YAML rule schema that compiles deterministically to both `SHACL Core` shapes and `Datalog` checks (avoiding hand-maintained duplicates).
2. **YAML-to-Vale Source Mapping**: Map Vale line/column diagnostics from projected Markdown back to originating YAML file paths, line numbers, and entry IDs (or evaluate Markdown-with-frontmatter for prose-heavy contexts).
3. **Downstream SDK Codegen Compatibility**: Verify TypeSpec's emitted `anyOf` unions and multi-file `$ref` bundles against target `.NET`, `TypeScript`, and `Python` schema code generators.
4. **Site Rendering & Anchor Injection**: Build a deterministic HTML anchor-link pass driven by `Vocabulary` `forms` and `caseSensitive` flags so rendered docs auto-link domain terms without `[[Bracket]]` markup.
5. **Alloy Exporter**: Prototype bounded-scope Alloy export for design-time rule-contradiction and lifecycle reachability checks.

---

## References

- [Vale](https://vale.sh/) — Syntax-aware prose linter
- [JSON Schema 2020-12](https://json-schema.org/specification) — Structural schema specification
- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) — Linked Data JSON serialization
- [W3C SHACL](https://www.w3.org/TR/shacl/) — Shapes Constraint Language
- [TypeSpec](https://typespec.io/) — API and schema modeling compiler
- [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) — REST API specification
- [Alloy](https://alloytools.org/) — Bounded relational model finder
- [SKOS](https://www.w3.org/TR/skos-reference/) & [OntoLex-Lemon](https://www.w3.org/2016/05/ontolex/) — Vocabulary and lexical modeling standards
