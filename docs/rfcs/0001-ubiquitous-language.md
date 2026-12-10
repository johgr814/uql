# RFC 0001: Ubiquitous Language (`uql`)

- **Feature Name**: `ubiquitous-language` (`uql`)
- **Status**: Draft (Research)
- **Start Date**: 2026-11-21
- **Last Updated**: 2026-12-10

---

## Summary

`Ubiquitous Language` (`uql`) is a proposed modeling and language foundation that connects **context-scoped domain vocabularies**, **typed system and domain models**, and **verifiable declarative rules** so that humans and AI agents share one unambiguous, machine-checkable source of truth.

This RFC establishes the problem statement, design bounds, conceptual architecture, and open research questions for `uql`. It intentionally avoids prematurely locking in a concrete grammar, schema stack, or logic solver before evaluating existing standards and prior art.

---

## Motivation

### 1. Shared language breaks down at scale

Communication fails whenever humans and AI agents exchange natural language without a shared, bounded meaning for the words they use. Across governance handbooks, domain specs, architecture diagrams, and code:

- The same word means different things in different **Bounded Contexts** (e.g., *User*, *Account*, *Contract*, *Service*).
- Terms are defined informally, duplicated across repositories, or left implicit.
- Rules and invariants are written as inert prose that no tool can evaluate against the models or systems they govern.

### 2. Schema-validated governance hits a ceiling when extended into modeling

Representing engineering governance (values, axioms, principles, rules, definitions) as schema-validated data already solves a large part of the problem: it creates a single source of truth that can be validated statically and rendered for both humans and agents.

However, extending that approach from **governance** into **domain and architecture modeling** exposes three structural gaps:

1. **Terminology and context boundaries do not scale with regexes.** Validating explicit `[[Term]]` citations with generated regular expressions breaks on natural inflections (`[[Environment]]s`), ignores unbracketed domain words, and lacks cross-context vocabulary composition — forcing teams to copy-paste glossaries across bounded contexts.
2. **Domain vocabulary leaks into rigid schemas.** When a modeling schema hardcodes organization- or domain-specific categories (such as custom business horizons or fixed architectural tiers) as closed schema enums, the schema stops being reusable across contexts and conflates the *metamodel* with a specific *domain vocabulary*.
3. **Models and rules stay disconnected.** An architecture or domain model may declare typed entities, relations, contracts, and directional flows, while architectural or business rules (e.g., *"No Solution depends on another Solution"* or *"Every Withdrawal references an Account"*) sit beside them as opaque prose strings. Cross-entity references (`from`, `to`, `tier`, `publishes`, `realizes`) remain untyped strings, and no automated check can verify whether a concrete model satisfies the rules or realizes a higher-level model.
4. **Transport and codegen constraints fracture domain models.** When REST APIs (OpenAPI), event/state streams (JSON Schema), and multi-language SDK generators enforce incompatible structural idioms (such as `discriminator` + `allOf` vs. `oneOf` + `const`, or reserved identifier workarounds), teams duplicate core domain concepts across wire contracts. Meanwhile, cross-context identity references (e.g., a Contract referencing a Policy, Vehicle, or Dealer owned by sibling contexts) devolve into unlinked primitive types, and domain lifecycle rules remain trapped in `description` fields.

### 3. Why now

Classical Controlled Natural Languages (such as ACE, SBVR, and GF) and formal modeling languages (such as Alloy, OWL, and TLA+) have existed for decades, yet rarely saw everyday adoption because authoring strict formalisms by hand is high-friction and maintaining glossaries manually does not scale.

AI agents change the authoring economics — assisting with drafting, term extraction, formalization, and translation — **provided** they are paired with an honest, deterministic, standard-backed core that verifies structure, references, and constraints without relying on LLM judgment.

---

## Design Bounds

Any design for `uql` operates within the following bounds:

1. **Single Source of Truth**: Every concept, model element, and rule is defined once and referenced everywhere else; human-readable documentation, diagrams, and agent views are generated projections rather than maintained copies.
2. **Contract First**: Structure and interchange formats build on published standards (such as JSON Schema or established semantic/modeling standards) rather than ad-hoc prose formats.
3. **Shift Left**: Verification belongs at the earliest, cheapest, most deterministic layer that can decide it — schema/type checking and static analysis before tests, and deterministic checking before human or LLM review.
4. **Reuse Before Invention**: Adopt existing standards, formalisms, and tools wherever they fit; only invent new syntax or tooling for the genuine gap between them.
5. **Decidability Over Ambition**: Prefer a restricted, decidable formal core over finite typed models rather than claiming sound verification over arbitrary open-world natural language.
6. **Separation of Concerns**: Keep the **conceptual metamodel**, **surface authoring/presentation bindings**, **transport/wire projections**, and **verification backends** cleanly decoupled so codegen or wire-format quirks never dictate the domain model.

---

## Conceptual Architecture

Rather than coupling one markup format, one English grammar, and one solver into a monolith, `uql` separates three layers:

```text
+-----------------------------------------------------------------------+
|  3. Surface Bindings & Projections                                    |
|     - Authoring formats (structured YAML/JSON, controlled prose/DSL)  |
|     - Rendered views (web docs, diagrams, agent-ready context packs)  |
+-----------------------------------------------------------------------+
                                  ^
                                  |  parse / project
                                  v
+-----------------------------------------------------------------------+
|  2. Core Conceptual Model (Abstract Layer)                            |
|     - Bounded Contexts & URI-addressed Vocabulary Imports / Mappings  |
|     - Vocabularies: Concepts, Taxonomies (open/closed enums, subtypes)|
|       and Typed Relations (arity, domain/range)                       |
|     - Models: Typed entities, relationships, and cross-layer          |
|       realization (e.g., Governance -> Enterprise -> System -> Code)  |
|     - Statements / Rules: Falsifiable invariants quantified over a    |
|       Context's Vocabulary and Model                                  |
+-----------------------------------------------------------------------+
                                  |
                                  |  lower / check
                                  v
+-----------------------------------------------------------------------+
|  1. Verification & Grounding Backends                                 |
|     - Level 1: Lexical & Context Term Resolution                      |
|     - Level 2: Model Structure, Typed References & Realization        |
|     - Level 3: Decidable Constraint Evaluation & Consistency Checking |
+-----------------------------------------------------------------------+
```

### Core Concepts (Draft)

| Concept | Role |
|---|---|
| **Bounded Context** | An explicit, URI-addressed scope owning a Vocabulary, Models, and Statements, with declared imports and mappings to other contexts. |
| **Vocabulary (Glossary / Ontology)** | The set of defined **Concepts** (types/terms), **Taxonomies** (subtyping, open/closed enumerations), **Lifecycle States & Events**, and **Relations** (typed links with arity and domain/range) valid inside a Bounded Context. |
| **Model** | A finite, typed graph of entities and relations expressed using one or more Vocabularies (e.g., a governance taxonomy, a domain model, an enterprise architecture, or a system architecture). |
| **Realization** | A typed mapping asserting that a concrete lower-level Model or wire contract (e.g., a System Architecture, OpenAPI spec, or Kafka event schema) refines or implements a higher-level Model (e.g., an Enterprise Architecture or Domain Model). |
| **Statement (Rule / Invariant)** | A falsifiable declarative constraint expressed over the Concepts and Relations in scope. |
| **Diagnostic** | A deterministic error or warning in a `uql` artifact itself (e.g., undefined term, broken reference, ambiguity, invalid typing, unsatisfiable constraint). |
| **Violation** | A concrete counterexample where a Model or target artifact falsifies a Statement in scope. |

---

## Motivating Examples

These examples illustrate the target capabilities `uql` must support; exact concrete syntax is intentionally left open pending research.

### Example 1: Architecture Modeling & Verifiable Rules

A reusable architecture metamodel defines general concepts (`Tier`, `Component`, `Contract`, `Flow`, `Solution`, `Service`, `dependsOn`, `realizes`). An organization's Bounded Context defines its own domain vocabulary (e.g., its specific `Horizon` values and `Tier` taxonomy) as **data**, not hardcoded schema enums.

Over a concrete architecture model, statements become checkable against the model graph:

- *"No `Solution` depends on another `Solution`."*
  - Checked against the modeled `Flow` / `dependsOn` relation; if `Solution A -> Solution B` exists directly or transitively, verification emits a concrete `Violation` naming the offending edge.
- *"Every `Service` realizes a `Component` in the referenced `EnterpriseArchitecture`."*
  - Checked as cross-layer referential and realization integrity between a System Architecture model and its Enterprise Architecture model.
- *"Every `Topic` referenced by a `Service` is declared in the same `SystemArchitecture` or an imported `BoundedContext`."*
  - Checked statically without custom regex codegen.

### Example 2: Domain Lifecycle, Wire Projections & Cross-Context Identity

A `Contract` Bounded Context defines its domain model once — including a **closed** status taxonomy (`Active | Inactive`), an **open/extendable** inactivation taxonomy (`Pending | Suspended | Cancelled | Expired`), coverage `Term` limits (`DateLimit | OdometerLimit | HoursLimit`), lifecycle events (`Activated`, `Suspended`, `Reinstated`, `Cancelled`), and typed cross-context identity references to sibling contexts (`PolicyId -> Policy`, `Vin -> Vehicle`, `DealerNumber -> Dealer`):

- *"A `Suspended` `Contract` is reversible and transitions only to `Active` (via `Reinstated`) within `ReinstatementPeriod`, or to `Cancelled`."*
- *"A `Cancelled` `Contract` is permanent."*
- *"The first exhausted `Term` expires a `Contract`."*

REST read contracts (`OpenAPI 3.1`) and event contracts (`JSON Schema 2020-12` over Kafka) either **project from** or **verify against** this single domain model, keeping codegen idioms (`allOf` vs. `oneOf`, language-specific reserved-name workarounds) isolated to the binding layer instead of duplicating concepts across wire schemas. System Architecture models reference those published contract URIs directly rather than redeclaring endpoints and topics as plain strings.

### Example 3: Governance Taxonomy & Rule Grounding

A governance context models `Value -> Axiom -> Rationale -> Principle -> Rule -> Standard` as a typed hierarchy with a shared `Definitions` vocabulary. A downstream context (such as a `pr-review` skill) **imports** the root governance context and extends it with local terms and rules instead of duplicating `Definitions.yaml`. Rules reference concepts naturally without brittle `[[Bracket]]es` syntax.

---

## Conformance Levels (Target)

To keep adoption incremental and honest about what each layer can guarantee:

1. **Level 1 — Vocabulary & Lexical Integrity**: Resolves terms across Bounded Context imports, handles surface forms/inflections cleanly, and rejects undefined or genuinely ambiguous references (`Diagnostic`).
2. **Level 2 — Structural & Referential Integrity**: Validates Models against their metamodel/schemas, checks typed cross-entity and cross-document references, and verifies cross-layer `Realization` links.
3. **Level 3 — Constraint Evaluation & Consistency**: Evaluates declarative Statements over finite Models to produce concrete `Violation` counterexamples, and checks rule sets for unsatisfiability or contradiction within a chosen **decidable** logic fragment.
4. **Level 4 — Target Artifact Grounding (Exploratory)**: Projects or compiles `uql` constraints into downstream enforcement tools (e.g., JSON Schema validators, OpenAPI/type checks, Semgrep rules, property-based tests, or architecture fitness functions).

---

## Drawbacks and Risks

- **Metamodel complexity**: Over-generalizing the metamodel risks reinventing UML, MOF, or heavyweight Semantic Web stacks that developers avoid.
- **Authoring friction**: If writing valid models or statements requires mastering arcane syntax, teams will bypass it and drift back to unverified prose.
- **Expressiveness vs. decidability trade-off**: Natural-sounding statements easily cross into undecidable first-order logic or rely on implicit real-world semantics (e.g., antonyms, temporal state transitions, arithmetic) that a solver cannot know unless explicitly modeled.
- **Tooling ecosystem lock-in**: Choosing an obscure formalism violates *Reuse Before Invention* and raises maintenance cost; choosing a weak formalism (like raw JSON Schema alone) forces fragile workarounds.

---

## Prior Art to Evaluate

Rather than assuming one stack up front, the research phase will evaluate prior art across four domains against our Design Bounds:

| Domain | Candidates to Evaluate | Core Question |
|---|---|---|
| **Metamodeling, Schemas & Ontologies** | `JSON Schema 2020-12`, `LinkML`, `TypeSpec`, `JSON-LD` + `RDF`/`RDFS`, `OWL 2` (and profiles EL/QL/RL), `SKOS`, `OntoLex-Lemon`, `CUE` | What gives us composable, URI-addressed vocabularies + metamodels + typed cross-references while cleanly projecting to or coexisting with JSON Schema / OpenAPI? |
| **Graph & Relational Constraint Checking** | `SHACL`, `Datalog` / `Soufflé`, `Alloy`, `OPA` (`Rego`), `CUE`, `SMT-LIB` (decidable fragments) | What decidable engine best evaluates architectural/domain rules over finite models and detects contradictions? |
| **Architecture & Domain Modeling** | `Context Mapper` (`CML`), `C4` / `Structurizr`, `ArchiMate`, `SysML v2` / `KerML`, `OpenAPI` / `AsyncAPI` | How should Enterprise, System, Domain, and Governance models compose and express cross-layer `Realization`? |
| **Controlled Natural Languages & Authoring** | `ACE` + `DRT`, `SBVR`, `GF` (Grammatical Framework), `EARS` / `FRET`, Neuro-symbolic LLM formalization | Should prose be the primary source syntax (CNL), a generated projection from a formal AST, or LLM-assisted authoring checked by a deterministic core? |

---

## Unresolved Questions & Research Agenda

The following questions must be answered through structured research and small tracer-bullet prototypes before specifying concrete syntax or semantics:

1. **Metamodel & Schema Foundation**: Can `LinkML`, `JSON-LD + SHACL`, `CUE`, or a minimal layer over `JSON Schema 2020-12` serve as the single source of truth for vocabularies, metamodels, and typed cross-document references — without inventing a custom schema language?
2. **Bounded Context Composition & Scoping**: How should one Bounded Context import, extend, specialize, or alias another context's Vocabulary? When two imported contexts define the same term, should resolution use explicit context mapping, ordered precedence (shadowing), or emit an ambiguity `Diagnostic`?
3. **Separating Metamodel from Domain Vocabulary**: How should reusable modeling schemas (e.g., Enterprise Architecture, System Architecture, Governance) parameterize domain-specific taxonomies (e.g., horizons, tiers, roles) so those values live in a context's Vocabulary rather than hardcoded schema enums?
4. **Decidable Constraint Semantics**: What exact logic fragment covers practical governance, architecture, and domain invariants (universal/existential quantification, negation, transitive closure like `dependsOn+`, cardinality, simple comparisons) while remaining decidable, fast, and capable of producing clear `Violation` counterexamples?
5. **Source of Truth for Rules — CNL vs. Formal AST + Projection**: Should humans/agents author rules in a Controlled Natural Language parsed into an AST, or author a concise formal/structured representation that projects into readable English (and optionally use LLMs to draft/translate with deterministic verification)?
6. **Lexical Grounding in Prose**: Where prose remains part of an artifact (definitions, rationales, smells, descriptions), how should surface forms, plurals/inflections, and multi-word terms resolve cleanly without bracket clutter (`[[Term]]es`) or silent false matches?
7. **Cross-Layer Realization & Wire-Contract Binding**: How are traceability and realization links expressed across abstraction levels (`Governance -> Enterprise Architecture -> System Architecture -> Domain Model -> Wire Contracts (OpenAPI/Kafka) -> Code`), and how do wire contracts either project from or verify against the domain model without leaking codegen quirks upward?
8. **Scope Boundary (Non-Goals)**: What explicitly stays *outside* `uql` (e.g., arbitrary literary prose, runtime execution, general-purpose theorem proving, technology-specific AST linting)?

---

## References

- [JSON Schema 2020-12](https://json-schema.org/specification) — JSON Schema Specification (Draft 2020-12)
- [LinkML](https://linkml.io/) — Linked Data Modeling Language
- [TypeSpec](https://typespec.io/) — API-first and schema modeling language emitting OpenAPI, JSON Schema, and SDKs
- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) — W3C Recommendation: JSON-LD 1.1
- [SHACL](https://www.w3.org/TR/shacl/) — W3C Recommendation: Shapes Constraint Language
- [OWL 2](https://www.w3.org/TR/owl2-overview/) — W3C Recommendation: OWL 2 Web Ontology Language
- [SKOS](https://www.w3.org/TR/skos-reference/) — W3C Recommendation: Simple Knowledge Organization System
- [OntoLex-Lemon](https://www.w3.org/2016/05/ontolex/) — W3C Community Group Report: Lexicon Model for Ontologies
- [CUE](https://cuelang.org/) — CUE: Validate, define, and use dynamic and text-based data
- [Alloy](https://alloytools.org/) — Daniel Jackson: Software Abstractions / Alloy
- [Context Mapper](https://contextmapper.org/) — Strategic & Tactical DDD Modeling DSL
- [KerML / SysML v2](https://www.omg.org/sysml/sysmlv2/) — OMG Systems Modeling Language (SysML v2) and Kernel Modeling Language
- [ArchiMate](https://www.opengroup.org/archimate-forum/archimate-overview) — The Open Group: ArchiMate Enterprise Architecture Modeling Language
- [DDD](https://www.domainlanguage.com/ddd/) — Eric Evans: Domain-Driven Design (2003)
- [ACE](http://attempto.ifi.uzh.ch/site/) — Attempto Controlled English
- [SBVR](https://www.omg.org/spec/SBVR/) — OMG Semantics of Business Vocabulary and Business Rules
- [GF](https://www.grammaticalframework.org/) — Aarne Ranta: Grammatical Framework
- [EARS](https://alistairmavin.com/ears/) — Alistair Mavin et al.: Easy Approach to Requirements Syntax
- [FRET](https://github.com/NASA-SW-VnV/fret) — NASA Formal Requirements Elicitation Tool
- [CommonMark](https://spec.commonmark.org/0.31.2/) — CommonMark Specification
- [SMT-LIB](https://smt-lib.org/) — The SMT-LIB Standard
