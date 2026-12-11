# RFC 0001: Ubiquitous Language (`uql`)

- **Feature Name**: `ubiquitous-language` (`uql`)
- **Status**: Draft (Refined)
- **Start Date**: 2026-11-21
- **Last Updated**: 2026-12-10
- **Empirical Basis**: [Research 0001 (Prior Art)](../research/0001-prior-art-and-tradeoffs.md) · [Research 0002 (Tracer Bullets)](../research/0002-tracer-bullet-results.md) · [Research 0003 (Prose Linting)](../research/0003-prose-linting-vale-vs-remark.md)

---

## Summary

`Ubiquitous Language` (`uql`) is a layered modeling and language foundation that connects **context-scoped domain vocabularies**, **typed system and domain models**, **verifiable declarative rules**, and **prose linting** so that humans and AI agents share one unambiguous, machine-checkable source of truth.

Backed by prior-art research and executable tracer-bullet spikes, this RFC defines a Node-native, standard-backed architecture built on **JSON Schema 2020-12**, **Vale** (for prose linting), **JSON-LD 1.1 + W3C SHACL Core** (for standard graph interchange), **PTIME Datalog** (for fast witness-path and lifecycle verification), and optional **TypeSpec** (for single-source REST + Kafka wire contract projection).

---

## Motivation

### 1. Shared language breaks down at scale

Communication fails whenever humans and AI agents exchange natural language without a shared, bounded meaning for the words they use. Across governance handbooks, domain specs, architecture models, wire contracts, and code:

- The same word means different things in different **Bounded Contexts** (e.g., *User*, *Account*, *Contract*, *Service*).
- Terms are defined informally, duplicated across repositories, or left implicit.
- Rules and invariants are written as inert prose that no tool can evaluate against the models or systems they govern.

### 2. Real-world ceilings observed when extending governance into modeling

Evaluating live governance, architecture, and contract repositories surfaces four concrete ceilings:

1. **Bracket-regex terminology does not scale.** Enforcing `[[Term]]` citations with generated regular expressions forces awkward inflection workarounds (91 instances of `[[Rule]]s`, `[[Illegal state]]s`, `[[Change]]s` in a 367-entry corpus), forces duplicate singular/plural definitions (`User`/`Users`, `Developer`/`Developers`, `Domain object`/`Domain objects`), misses unbracketed terms, and lacks Bounded Context imports — causing downstream contexts to duplicate entire glossaries verbatim (199/199 entries).
2. **Domain vocabulary leaks into rigid schemas.** Baking organization- or domain-specific categories (such as business horizons or fixed tiers) into closed JSON Schema enums conflates the reusable *metamodel* with a specific *domain vocabulary*.
3. **Models and rules stay disconnected.** Architecture and domain schemas declare entities, contracts, and directional flows, while architectural or business rules (*"No Solution depends on another Solution"*, *"Every Service realizes a Component"*) sit beside them as opaque strings over untyped cross-references.
4. **Transport and codegen constraints fracture domain models.** Incompatible idioms across OpenAPI 3.1 (`discriminator` + `allOf`), Kafka JSON Schema 2020-12 (`oneOf` + `const`), and multi-language SDK generators cause teams to duplicate core domain concepts across wire schemas while leaving lifecycle rules trapped in `description` fields and cross-context identities (`PolicyId`, `Vin`, `DealerNumber`) unlinked.

### 3. Why now

Classical Controlled Natural Languages (`ACE`, `SBVR`, `GF`) stalled in everyday engineering adoption due to strict syntax rejection and manual lexicon maintenance. Modern AI agents remove the authoring friction (drafting, formalizing, proposing terms), **provided** deterministic, standard-backed tools remain the sole authority in CI.

---

## Design Bounds

1. **Single Source of Truth**: Every concept, model element, and rule is defined once and referenced everywhere else; documentation, Vale styles, diagrams, and wire schemas are generated or verified projections.
2. **Contract First**: All interchange formats build on published standards (`JSON Schema 2020-12`, `JSON-LD 1.1`, `W3C SHACL`, `OpenAPI 3.1`) rather than ad-hoc formats.
3. **Shift Left**: Catch defects at the earliest deterministic layer — schema/type validation → prose & lexical linting → graph/constraint verification → optional design-time consistency checking → tests and review.
4. **Reuse Before Invention**: Adopt existing tools and standards (`Vale`, `JSON Schema 2020-12`, `JSON-LD`, `SHACL`, `TypeSpec`, `Alloy`) wherever they fit; build minimal glue only for the genuine gap between them.
5. **Decidability Over Ambition**: Separate **three mathematically distinct problems** — tree wire validation, closed-world finite graph checking (PTIME / SHACL Core), and bounded design-time consistency (Alloy / OWL 2) — instead of claiming general `SMT-LIB` solving over arbitrary English prose.
6. **Separation of Concerns**: Keep the **conceptual metamodel**, **prose linting**, **graph/rule verification**, and **wire-contract projections** cleanly decoupled.

---

## Reference Architecture

```text
+-----------------------------------------------------------------------+
|  Authoring & Projections                                              |
|  - YAML / JSON documents validated by JSON Schema 2020-12             |
|  - Prose fields & Markdown linted by Vale (styles generated from UQL) |
|  - Rendered views (web docs, diagrams, agent context packs)           |
|  - Optional wire projection via TypeSpec -> OpenAPI 3.1 + JSON Schema |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Core Conceptual Model (JSON Schema 2020-12 + JSON-LD 1.1 @context)   |
|  - Bounded Contexts & URI-addressed Vocabulary Imports (explicit alias)|
|  - Vocabularies: Concepts, Forms, Case-Sensitivity, Open/Closed Enums,|
|    Subtyping, Disjointness, Typed Relations                           |
|  - Models & Realizations: Typed entities, flows, cross-layer links    |
|  - Lifecycles & Rules: State machines & declarative graph invariants  |
+-----------------------------------------------------------------------+
                                  |
                                  v
+-----------------------------------------------------------------------+
|  Deterministic Verification Backends (Node-native CI, < 150 ms)       |
|  - Level 1 (Prose): Vale (generated UQL styles, scope: ~heading)      |
|  - Level 2 (Structure & Graph): JSON Schema 2020-12 + W3C SHACL Core  |
|  - Level 3 (Witness & Lifecycle): PTIME Datalog (~11 ms) + optional   |
|    Alloy export for design-time contradiction / exhaustiveness checks |
+-----------------------------------------------------------------------+
```

### Core Concepts

| Concept | Role |
|---|---|
| **Bounded Context** | A URI-addressed scope owning a Vocabulary, Models, Lifecycles, and Statements, with explicit aliased `imports` (eliminating glossary copy-pasting and silent shadowing). |
| **Vocabulary** | Defined **Concepts** (`id`, `definition`, surface `forms`, `caseSensitive` flag for markers/acronyms, `subClassOf`, `disjointWith`, `open`/`closed` `enumeration`) and typed **Relations**. |
| **Model** | A finite, typed graph of entities and relations expressed using one or more Vocabularies (governance, domain, enterprise architecture, system architecture). |
| **Realization** | A typed link asserting that a concrete lower-level Model or wire contract (e.g., `Service` → `Component`, `SystemArchitecture` → `EnterpriseArchitecture`, contract URI) implements a higher-level Model. |
| **Lifecycle** | Explicit finite states, `terminalStates`, and allowed `(from, event, to)` transitions for a domain subject. |
| **Statement (Rule)** | A falsifiable declarative invariant over a Context's Vocabulary and Model (stored in structured/standard form and deterministically projected to readable prose). |
| **Diagnostic** | A deterministic error in a `uql` artifact itself (schema error, unresolved import alias, duplicate plural form, ambiguous unaliased clash, definition cycle). |
| **Violation** | A concrete counterexample where a Model, Lifecycle trace, or target artifact falsifies a Statement (e.g., exact multi-hop path `sol-dealer-portal -> svc-bridge -> sol-claims-app`, or illegal transition `Cancelled --ContractReinstated--> Active`). |

---

## Technology Decisions (Grounded in Tracer Bullets)

| Concern | Chosen Approach | Rationale & Empirical Evidence |
|---|---|---|
| **Metamodel & Authoring Format** | Minimal published **JSON Schema 2020-12** metamodel; authors write clean YAML/JSON | Zero RDF/Turtle authoring tax; fits existing CI; separates domain taxonomies (`Horizon`, `ContractStatus`, `Inactivation`) into context data rather than hardcoded schema enums. |
| **Prose Linting (Level 1)** | **Vale** with styles generated from the active `Vocabulary` | Obeys *Reuse Before Invention*; single binary, native code-span ignoring, IDE/LSP + CI ready. With `scope: ~heading` and `ignorecase: false` for all-caps markers (`MUST`, `SHOULD NOT`), eliminated all 140 heading false positives while catching real hedges (`often`), 91 bracket-suffix hacks, and unbracketed multi-word terms in `~103 ms` ([Research 0003](../research/0003-prose-linting-vale-vs-remark.md)). |
| **Standard Graph Interchange (Level 2–3)** | **JSON-LD 1.1 `@context`** → **W3C SHACL Core** | Turns plain YAML/JSON into standard Linked Data graphs without custom formats. 45 lines of pure W3C SHACL Core validated cross-context disjointness, broken realizations, data-driven closed vocabularies, and 2-hop transitive rules (`sh:oneOrMorePath`) in `50.5 ms` in pure Node.js ([Research 0002](../research/0002-tracer-bullet-results.md)). |
| **Witness Paths, Lifecycles & Glossary Graph (Level 3)** | Lightweight **PTIME Datalog** engine in Node/TS | Pure SHACL Core reports endpoints without intermediate witness nodes and cannot express multi-argument `(from, event, to)` lifecycle checks without SPARQL. A ~35-line PTIME Datalog engine ran all 4 benchmark suites in `11.2 ms`, returning exact witness paths (`A -> B -> C`), terminal-state transition violations, and glossary cycle/duplication diagnostics ([Research 0002](../research/0002-tracer-bullet-results.md)). |
| **Rule Contradiction & Exhaustive State Checking (Level 3+ Optional)** | Optional **Alloy** export | Neither SHACL nor Datalog checks whether two rules contradict each other in the abstract. Bounded relational SAT (`Alloy`) provides decidable contradiction/deadlock checking at design time without slowing PR CI. |
| **Domain-to-Wire Projection (Level 4 Optional)** | **TypeSpec** (or conformance verification against OpenAPI/JSON Schema) | Compiled a single 140-line `Contract` model into **both** OpenAPI 3.1 (`9 ms`) and JSON Schema 2020-12 (`6 ms`) with zero type duplication ([Research 0002](../research/0002-tracer-bullet-results.md)). |

### Explicitly Rejected Alternatives

- **General `SMT-LIB` over parsed English prose**: Undecidable with quantifiers, high encoding cost, and fragile natural-language parsing.
- **Pure human-authored CNL (`ACE`, `SBVR`, `GF`) as primary source syntax**: Historically high adoption friction; replaced by structured source of truth + deterministic prose projection + Vale linting + optional LLM drafting.
- **`LinkML` as core runtime**: Capable metamodel, but pulls in ~80+ Python packages (Sphinx, SQLAlchemy, antlr4, pyoxigraph), triggers OWL global-property warnings on reused slot names (`dependsOn`), and still requires hand-written SHACL/Datalog for transitive and lifecycle rules ([Research 0002](../research/0002-tracer-bullet-results.md)).
- **`CUE` as graph/rule engine**: Acyclic lattice evaluator cannot express general transitive closure (`dependsOn+`) or map JSON Schema 2020-12 `$dynamicRef` cleanly ([Research 0001](../research/0001-prior-art-and-tradeoffs.md)).
- **Full `KerML` / `SysML v2` or `Context Mapper (CML)` toolchains**: Borrow conceptual distinctions (*Definition vs. Usage*, DDD *Context Maps*), reject heavyweight JVM/MBSE toolchains.

---

## Conformance Levels

1. **Level 1 — Prose & Lexical Hygiene (`Vale`)**: Generated Vale vocabularies/styles enforce approved term `forms`, `caseSensitive` markers, forbidden synonyms, editorial clarity (hedging, level-appropriate voice), and elimination of `[[Bracket]]es` hacks across Markdown and projected YAML prose.
2. **Level 2 — Structural, Vocabulary & Referential Integrity (`JSON Schema 2020-12` + `JSON-LD` + `SHACL Core`)**: Validates documents against the `uql` metamodel, resolves cross-context `imports` with explicit aliasing (rejecting unaliased clashes), validates data-driven open/closed taxonomies, checks concept disjointness, and verifies cross-layer `Realization` links.
3. **Level 3 — Transitive Graph, Lifecycle & Consistency Verification (`SHACL Core` + `PTIME Datalog` [+ optional `Alloy`])**: Evaluates recursive/transitive invariants (`dependsOn+`) with exact witness paths, checks `(from, event, to)` lifecycle traces and glossary cycles, and optionally exports to Alloy for design-time contradiction checking.
4. **Level 4 — Wire Contract & Artifact Grounding (`TypeSpec` / Downstream Linters)**: Projects a Bounded Context's domain types to OpenAPI 3.1 + Kafka JSON Schema 2020-12 (or checks conformance of hand-maintained contracts) and hands off code-level standards to technology-specific static analysis (e.g., Semgrep, compilers, type checkers).

---

## Non-Goals

- Arbitrary open-world natural-language understanding or free-form literary prose linting beyond terminology and configurable Vale style packs.
- General-purpose theorem proving over unbounded first-order logic.
- Runtime application execution or replacing technology-specific AST linters (`Semgrep`, `Biome`, Roslyn, etc.).
- Replacing `OpenAPI`, `JSON Schema`, or `AsyncAPI` as wire interchange standards.

---

## Drawbacks and Risks

- **YAML-to-Vale projection friction**: Vale excels on Markdown/HTML/plain text, so linting prose stored inside structured YAML fields requires either a tiny deterministic YAML→Markdown projection step (measured at `~24 ms` for 367 entries) or a Vale-compatible format convention.
- **Dual-validator alignment**: Keeping `SHACL Core` shapes and `Datalog` rules derived from one canonical rule representation requires discipline so we do not maintain two hand-written copies of the same constraint.
- **Wire codegen idioms**: TypeSpec emits `anyOf` (not `oneOf`) and multi-file `$ref`s for JSON Schema 2020-12; compatibility with downstream C# generators (`Corvus.JsonSchema` / `NJsonSchema`) must be verified before adopting TypeSpec in contract repos.

---

## Remaining Open Questions

1. **Canonical Rule Representation**: What minimal structured YAML/JSON rule syntax should serve as the single source of truth that compiles to **both** `SHACL Core` (for standard graph interchange), `Datalog` (for fast CI witness paths), and readable English prose?
2. **YAML Field Line Mapping for Vale**: When projecting YAML prose fields to Vale for CI/IDE diagnostics, how should line/column locations map cleanly back to the originating YAML file and entry `id` (or should prose-heavy contexts adopt Markdown-with-frontmatter)?
3. **TypeSpec + C# Codegen Compatibility**: Does bundling TypeSpec's emitted OpenAPI 3.1 and JSON Schema 2020-12 outputs pass `Corvus.JsonSchema` / `NJsonSchema` codegen cleanly (especially discriminated unions `anyOf` vs. `oneOf` and reserved property names)?
4. **HTML Auto-Linking Without `[[Brackets]]`**: When moving from `[[Term]]` brackets to Vale-linted natural prose (`forms` + `caseSensitive`), how should the site renderer inject anchor links deterministically from the `Vocabulary` without corrupting code spans or partial words?
5. **Alloy Lowering Scope**: Which subset of `uql` rules and lifecycles warrants automated Alloy export for design-time contradiction/reachability checking?

---

## References

- [Research 0001: Prior Art & Trade-Off Analysis](../research/0001-prior-art-and-tradeoffs.md)
- [Research 0002: Tracer-Bullet Benchmark Results](../research/0002-tracer-bullet-results.md)
- [Research 0003: Prose Linting — Vale vs. `remark`](../research/0003-prose-linting-vale-vs-remark.md)
- [Vale](https://vale.sh/) — Syntax-aware prose linter
- [JSON Schema 2020-12](https://json-schema.org/specification) — JSON Schema Specification (Draft 2020-12)
- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) — W3C Recommendation: JSON-LD 1.1
- [SHACL](https://www.w3.org/TR/shacl/) — W3C Recommendation: Shapes Constraint Language
- [TypeSpec](https://typespec.io/) — API-first and schema modeling language
- [Alloy](https://alloytools.org/) — Daniel Jackson: Software Abstractions / Alloy
- [SKOS](https://www.w3.org/TR/skos-reference/) — W3C Recommendation: Simple Knowledge Organization System
- [OntoLex-Lemon](https://www.w3.org/2016/05/ontolex/) — W3C Community Group Report: Lexicon Model for Ontologies
- [DDD](https://www.domainlanguage.com/ddd/) — Eric Evans: Domain-Driven Design (2003)
- [CommonMark](https://spec.commonmark.org/0.31.2/) — CommonMark Specification
