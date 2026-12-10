# Research 0001: Prior Art & Trade-Off Analysis for `uql`

- **Related RFC**: [RFC 0001: Ubiquitous Language (`uql`)](../rfcs/0001-ubiquitous-language.md)
- **Status**: Complete (Initial Pass)
- **Date**: 2026-12-10

---

## 1. Benchmark & Evaluation Criteria

To keep this evaluation grounded in reality rather than abstract theory, every candidate technology is evaluated against a **4-layer real-world benchmark** drawn from our operating bounds:

1. **Governance Layer**: Hierarchical taxonomy (`Value -> Axiom -> Rationale -> Principle -> Rule -> Standard`) + shared Glossary (`open`/`closed` enumerations, disjointness such as *"a Developer is not a User"*) + downstream Bounded Contexts importing the root Glossary without copy-pasting.
2. **Enterprise & System Architecture Layer**: Reusable metamodel separated from company-specific vocabularies (e.g., business horizons/tiers defined as data, not hardcoded enums); cross-layer `Realization` (`Service -> Component`, `SystemArchitecture -> EnterpriseArchitecture`); graph rules including **transitive closure** (e.g., *"No Solution depends on another Solution"*).
3. **Domain & Wire Contract Layer**: A Bounded Context (e.g., `Contract`) owning its domain model once — closed status vs. open inactivation taxonomy, coverage `Term` union, lifecycle transitions (`Pending -> Active <-> Suspended -> Cancelled | Expired`), domain invariants, and typed cross-context identity references (`PolicyId`, `Vin`, `DealerNumber`) — cleanly connected to REST (`OpenAPI 3.1`) and Kafka (`JSON Schema 2020-12`) contracts and multi-language SDK codegen (`.NET`, `NPM`, `Python`).
4. **Human + AI Authoring & Projection**: Clean, diffable text artifacts, navigable web/diagram projections, deterministic verification ("Shift Left"), and zero brittle `[[Term]]es` regex hacks.

All candidates are scored against the six **Design Bounds** in RFC 0001: *Single Source of Truth*, *Contract First*, *Shift Left*, *Reuse Before Invention*, *Decidability Over Ambition*, and *Separation of Concerns*.

---

## 2. The Core Finding: Three Distinct Formal Problems

The single most important takeaway from the prior art is that **"modeling + ubiquitous language + verification"** actually spans **three mathematically distinct problems** that no single tool solves well on its own:

| Problem | Mathematical Paradigm | Example from Benchmark | Why a Single Tool Fails |
|---|---|---|---|
| **A. Wire / Payload Shape & Codegen** | Tree-structured schemas & type systems | OpenAPI 3.1 REST payload, Kafka JSON Schema envelope, `.NET`/`TS`/`Python` SDKs | Graph/ontology tools produce bloated or codegen-hostile JSON Schemas; tree schemas cannot do cross-document graphs. |
| **B. Model Graph & Rule Evaluation** | Closed-world finite relational / graph validation (with transitive closure) | *"Every Service realizes a Component"*; *"No Solution depends on another Solution (`dependsOn+`)"*; cross-context `PolicyId` lookup | Raw JSON Schema and CUE lack native graph references and general transitive closure. |
| **C. Rule Consistency & Lifecycle Verification** | Bounded relational SAT solving or decidable Description Logic (OWL 2 profiles) | *"Do two rules contradict each other?"*; *"Is `Cancelled` truly terminal?"*; *"Can an entity be both `Developer` and `User`?"* | Instance validators (JSON Schema, SHACL, Rego, plain Datalog) check *data against rules*, not whether *the rules themselves are contradictory*. |

Recognizing this split prevents repeating RFC 0001 v0.1's mistake (trying to collapse prose, metamodels, wire schemas, and theorem proving into one custom grammar + SMT-LIB).

---

## 3. Domain-by-Domain Prior Art Evaluation

### 3.1 Metamodeling, Schemas & Ontologies

| Candidate | Strengths | Weaknesses / Failure Modes | Fit for `uql` |
|---|---|---|---|
| **JSON Schema 2020-12** | Universal standard; already proven across governance (`@sourcemeta/jsonschema`) and wire contracts; aligns natively with OpenAPI 3.1. | Tree-centric; no native cross-document entity graph or referential integrity (forces codegen hacks like regex `$dynamicAnchor` generation); no transitive graph constraints; no ontology semantics. | **Essential output & structural contract layer**, insufficient alone as the modeling/graph layer. |
| **LinkML** | Purpose-built YAML metamodeling hub: supports classes, inheritance, mixins, `imports:`, URI prefixes, static + dynamic enums, ontological `meaning` mappings (`SKOS`/`OWL`), and compiles to **JSON Schema 2020-12, SHACL, OWL, OpenAPI, TypeScript, C#, Python**. | Python-centric toolchain (`SchemaView`); multiple-inheritance roll-down can bloat JSON Schema/OpenAPI; weaker wire-level API ergonomics (REST paths, Kafka bindings, Corvus-safe idioms) than TypeSpec; dynamic enums require materialization before JSON Schema/TS/C# emission; expression language does not provide full rule-consistency proving. | **Strongest single off-the-shelf metamodel standard** if Python tooling is acceptable, or a rich blueprint for our metamodel design. |
| **TypeSpec** | Best-in-class developer ergonomics for **transport-agnostic domain/API schemas**; first-class emitters for **OpenAPI 3.1** and **JSON Schema 2020-12** (plus community AsyncAPI 3.1); solves the `Contract.yaml` vs. `Contract.json` duplication cleanly; `@typespec/versioning` for schema evolution. | Not an ontology, glossary, or graph constraint engine; no Bounded Context vocabulary/taxonomy reasoning; no cross-document architecture graph validation; AsyncAPI/Kafka bindings rely on community emitters and custom decorators. | **Best candidate for Domain-to-Wire projection** (solving Layer 4 REST + Kafka contract duplication), **not** the full `uql` core. |
| **JSON-LD 1.1 (+ SKOS / OntoLex-Lemon)** | Turns plain JSON/YAML documents into URI-addressed **Linked Data graphs** via `@context` without forcing authors to write RDF/Turtle; natively solves cross-document `@id` references; pairs directly with `SKOS` (glossaries, `prefLabel`/`altLabel`, taxonomies) and `OntoLex-Lemon` (lexical forms/inflections). | Adds semantic-web conceptual overhead (expansion/compaction/framing); teams must maintain clean discipline between JSON tree shape and RDF graph semantics. | **Very high leverage bridge** between JSON Schema documents and graph/ontology tooling (`SHACL` / `OWL`). |
| **CUE** | Unifies types, constraints, and values into a single deterministic lattice; great module/package composition; imports/exports JSON Schema. | Acyclic lattice evaluator **cannot express general transitive closure** (`dependsOn+`) over arbitrary graphs without cyclic errors or performance blowups; JSON Schema 2020-12 `$dynamicRef` / URI `$ref` mapping is lossy; not designed for ontologies or prose glossaries. | **Not recommended as the graph/modeling core** due to transitive-closure and URI-graph limits. |

---

### 3.2 Graph & Relational Constraint Checking

| Candidate | Decidability & Complexity | Transitive Closure | Counterexample / Violation Quality | Rule Contradiction Checking | Fit for `uql` |
|---|---|---|---|---|---|
| **SHACL (`Core` + `SPARQL`)** | Decidable over finite RDF graphs (Core tractable; recursive shapes need care). | Native via SPARQL property paths (`sh:oneOrMorePath`). | **Excellent**: structured `sh:ValidationReport` pinpointing focus node, path, value, and failed shape. | **No** (validates data against shapes; checking shape satisfiability requires external FOL translation). | **Top contender for Level 2–3 graph validation** if adopting JSON-LD / LinkML. |
| **Datalog (e.g., Soufflé / embedded Datalog)** | **PTIME** data complexity; always terminates (function-free Horn clauses + stratified negation). | **Native & effortless** (recursive rules are Datalog's signature strength). | **Good**: returns exact violating relation tuples (e.g., `violation("solution-isolation", SolA, SolB, Path)`). | **Limited** (detects explicit contradiction rules on *instances*, not existential unsatisfiability of rules alone). | **Top contender for lightweight, zero-RDF Level 2–3 graph & realization checking** (easy to run fast in CI/TS/CLI). |
| **Alloy** | Undecidable in general, **decidable (NP-complete) within bounded scope** via SAT solver. | **Native** (`^r`, `*r` relational operators). | **Gold standard**: synthesizes minimal concrete counterexample graphs/traces automatically. | **Yes (native)**: reports UNSAT / core when constraints contradict or a state machine has deadlocks/unreachable states. | **Best optional Level 3+ design-time verifier** for checking rule consistency & domain lifecycles (like `Contract` state transitions). |
| **OPA (Rego)** | Decidable over finite JSON payloads. | Possible via helper functions/recursion, less natural than Datalog/SHACL for arbitrary graph closure. | **Good**: customizable JSON decision diagnostics. | **No** (policy evaluator, not a consistency prover). | Viable pragmatic fallback for JSON-only CI policy checks, weaker relational foundation than Datalog/SHACL. |
| **OWL 2 (EL / QL / RL profiles)** | **Decidable (PTIME)** for EL/QL/RL profiles. | Transitive object properties (`owl:TransitiveProperty`). | Classifies unsatisfiable concepts (e.g., subtype of disjoint `Developer` and `User`). | **Yes** (for taxonomic/class-level contradictions under open-world semantics). | Useful **specifically for Vocabulary/Taxonomy consistency**, poorly suited for closed-world model validation (Open-World Assumption surprises engineers). |
| **SMT-LIB (General FOL)** | **Undecidable** with quantifiers (`unknown` results); heavy encoding effort. | Awkward / undecidable in general without finitization. | Model output is low-level and hard to map back to domain prose. | Only in restricted decidable fragments. | **Reject as primary backend** (replaces RFC 0001 v0.1's biggest overclaim). |

---

### 3.3 Architecture & Domain Modeling Frameworks

| Candidate | What to Adopt (Conceptual) | What to Avoid |
|---|---|---|
| **Context Mapper (CML)** | Strategic DDD primitives: `BoundedContext`, `ContextMap`, relationship patterns (`Shared Kernel`, `Published Language`, `Conformist`, `Anti-Corruption Layer`, `Upstream`/`Downstream`). | Its Java/Eclipse/Xtext toolchain and brittle one-way `CML -> MDSL -> OpenAPI` forward-generation pipeline (suffers from round-trip drift). |
| **KerML / SysML v2** | Clean distinction between **Definitions** (reusable concept/component types) and **Usages** (concrete instances in a system), plus **textual + graphical parity** over one model. | Full KerML/SysML v2 standard & toolchains — widely criticized as overly complex ("second-system syndrome") for software-centric JSON/YAML workflows. |
| **ArchiMate / C4 / Structurizr** | Standard layered views (Strategy → Business → Application → Technology; Context → Container → Component) as **optional pluggable Vocabularies/Profiles**, never hardcoded into the core metamodel. | Treating diagrams as source of truth or coupling to proprietary modeling tools. |

---

### 3.4 Controlled Natural Languages & Neuro-Symbolic Authoring

| Paradigm | Historical Lesson | Recommendation for `uql` |
|---|---|---|
| **Pure Human-Authored CNLs (`ACE`, `SBVR`, `GF`)** | Rigorous semantics exist (`ACE -> DRS/FOL`, `GF` abstract/concrete syntax), **but adoption consistently stalled** due to strict parser rejections, awkward authoring ("writing Prolog in English"), and manual lexicon maintenance. | **Do not make freehand controlled English the primary source syntax** for formal rules. |
| **Formal AST + Deterministic Prose Projection (GF-inspired)** | One compact formal/structured representation (YAML/JSON/DSL) deterministically projects into clean, grammatical English, HTML docs, and diagrams — guaranteeing zero drift between readable text and checked semantics. | **Strong fit for `uql` rules & model docs**, matching `thruput.se/agents`'s existing YAML → HTML projection model. |
| **Neuro-Symbolic Autoformalization (LLM Front-End + Symbolic Verifier)** | Modern industrial systems (e.g., Amazon Automated Reasoning checks) pair LLMs for drafting/formalizing messy intent with **deterministic symbolic checkers** that accept/reject and drive self-correction. | **Adopt for authoring & prose auditing**: LLMs help draft models/rules, suggest new glossary terms, and flag semantic drift in prose, while **only deterministic tools** gate CI. |
| **Lexical Grounding in Remaining Prose (`SKOS` / `OntoLex-Lemon`)** | Prose fields (`Rationale`, `description`, `smells`) still exist for human judgment. Lexicon-backed term resolution with explicit `forms` / lemmatization resolves domain terms cleanly without `[[Bracket]]es` hacks. | Keep Level 1 lexical grounding **honest**: it checks vocabulary alignment and ambiguity in prose, without pretending prose is FOL. |

---

## 4. Answers to RFC 0001 Research Questions (Summary)

Mapping the findings directly back to the 8 Unresolved Questions in [RFC 0001](../rfcs/0001-ubiquitous-language.md#unresolved-questions--research-agenda):

1. **Metamodel & Schema Foundation**: **JSON Schema 2020-12 alone is not enough** for graphs/cross-references, while **LinkML** or a **thin JSON-LD + JSON Schema 2020-12 metamodel** solves URI-addressed cross-document models cleanly. **TypeSpec** is the strongest complement specifically for projecting Domain Models → OpenAPI 3.1 + JSON Schema 2020-12 wire contracts.
2. **Bounded Context Composition & Scoping**: Prefer **explicit URI-addressed imports with namespace/context mapping** (like LinkML/JSON-LD prefixes + DDD Context Maps). Silent precedence shadowing hides collisions; require explicit aliasing (`import ... as ...` or explicit mapping) and emit an ambiguity `Diagnostic` on unaliased clashes.
3. **Separating Metamodel from Domain Vocabulary**: Follow **KerML's Definition vs. Usage** and **LinkML's Vocabulary/Enum separation**: reusable schemas (`EnterpriseArchitecture`, `SystemArchitecture`, `Governance`) reference *typed concept slots* (e.g., `horizon: ConceptRef<Horizon>`), while each Bounded Context supplies its own `Horizon` taxonomy as data (`closed` or `open` enumeration).
4. **Decidable Constraint Semantics**: Split Level 3 cleanly into two decidable engines:
   - **Instance Graph & Realization Rules** (quantification, negation, cardinality, `dependsOn+` transitive closure) → **Datalog** or **SHACL**.
   - **Design-Time Rule Consistency & Lifecycle State Machines** (contradiction detection, unreachable states, invariants over all possible traces) → **Alloy** (bounded relational SAT) and/or **OWL 2 EL/RL** (for taxonomic disjointness).
5. **Source of Truth for Rules**: Store rules as a **structured/formal AST** (or tiny relational rule DSL) grounded in the Context's Vocabulary, **projecting deterministically to readable prose/HTML**, with optional **LLM-assisted drafting** verified by the deterministic checker.
6. **Lexical Grounding in Prose**: Use **SKOS / OntoLex-Lemon-inspired** term entries (`id`, `prefLabel`, `altLabels`, explicit/lemmatized `forms`) with longest-match resolution over prose fields (skipping code spans) — eliminating `[[Bracket]]es` regexes while keeping prose clearly separated from formal Statements.
7. **Cross-Layer Realization & Wire Binding**: Treat wire contracts (`OpenAPI`, `Kafka JSON Schema`) as **typed projections or verified bindings** of a Bounded Context's Domain Model (either generated via TypeSpec/LinkML or checked for conformance against the Domain Model), and let `SystemArchitecture` reference their canonical `$id` / contract URIs directly.
8. **Scope Boundary (Non-Goals)**: Explicitly exclude general-purpose theorem proving, arbitrary natural-language understanding, runtime application execution, and technology-specific AST linting (which stays in Semgrep / compilers / type checkers).

---

## 5. Three Candidate Reference Architectures for `uql`

Before committing to one stack, three viable architectures emerge from this research:

### Option A: LinkML + Semantic Web Native (`LinkML` + `JSON-LD` + `SHACL` [+ `OWL 2`])
- **How it works**: Author vocabularies and metamodels in LinkML YAML; compile to JSON Schema 2020-12 (for tree validation), SHACL (for graph & transitive-closure rules), and OWL 2 (for taxonomy consistency).
- **Pros**: Maximum reuse of mature, open standards; solves imports, URI prefixes, open/closed enums, and cross-document references out of the box.
- **Cons**: Python-centric toolchain (`SchemaView`, `pyshacl`, `OAK`); RDF/SPARQL conceptual overhead for everyday software engineers; OpenAPI/Corvus wire contract emission still needs custom handling; no native Alloy-style behavioral/lifecycle verification.

### Option B: Contract-First JSON/YAML + Datalog/Alloy (`JSON Schema 2020-12` + Minimal `uql` Metamodel + `Datalog` + optional `Alloy` + optional `TypeSpec`)
- **How it works**: Define a small, published `uql` metamodel in JSON Schema 2020-12 (`BoundedContext`, `Vocabulary`, `Model`, `Realization`, `Rule`). Authors write clean YAML/JSON validated by `@sourcemeta/jsonschema`. A lightweight compiler extracts typed facts `(entity, relation, target)` into **Datalog** (PTIME graph/reference/transitive-closure checking with exact `Violation` tuples), optionally lowers rules/lifecycles to **Alloy** for consistency/state-machine verification, and pairs with **TypeSpec** (or conformance checks) for REST/Kafka wire contracts.
- **Pros**: Zero RDF/Python tax; fits natively into existing TypeScript/Node/CI + JSON Schema 2020-12 workflows (`thruput-io/agents` and `schemas`); fast, deterministic, easy to explain to software engineers; cleanly handles transitive closure and counterexamples.
- **Cons**: We own and maintain the small `uql` metamodel schema and the fact-extractor/Datalog rule surface (moderate custom glue, though far smaller than a custom parser/solver).

### Option C: The JSON-LD Bridge (Minimal `JSON Schema 2020-12` Metamodel + Standard `@context` → `SHACL` / `Datalog` + Optional `TypeSpec`)
- **How it works**: Same developer-facing YAML/JSON + JSON Schema 2020-12 authoring as Option B, **plus** every `uql` schema ships a standard **JSON-LD 1.1 `@context`**. That keeps authoring 100% idiomatic JSON/YAML while making every document simultaneously a valid Linked Data graph consumable by standard `SHACL`, `SKOS`, `OWL 2`, and SPARQL tools (no proprietary graph format).
- **Pros**: Best of both worlds — preserves *Contract First* JSON Schema ergonomics AND standard W3C graph interoperability without forcing authors to learn RDF/Turtle; allows starting with lightweight validation and plugging in SHACL/OWL/Alloy incrementally.
- **Cons**: Requires disciplined schema design so JSON structure and `@context` graph semantics stay cleanly aligned.

---

## 6. Recommended Next Step (Tracer-Bullet Spike)

Before choosing between **Option A (LinkML)**, **Option B (JSON Schema + Datalog/Alloy)**, and **Option C (JSON Schema + JSON-LD Bridge)** on paper, run a small, time-boxed **Step 2 Tracer Bullet** using real data from the benchmark:

1. Take **`thruput-io/agents` `Definitions.yaml` + a downstream context (`pr-review`)** (testing Bounded Context imports, open/closed enumerations, and disjointness).
2. Take **PR #19 (`enterprise-architecture` + `system-architecture` + its 4 rules)** (testing metamodel vs. domain vocabulary separation, cross-layer `Realization`, and transitive rule `"No Solution depends on another Solution"`).
3. Take **`schemas/domains/contract` (`Contract.yaml` + `Contract.json`)** (testing single domain model for `Contract`/`Term`/`Inactivation`, lifecycle transitions, cross-context identity refs to `Policy`/`Vehicle`/`Dealer`, and wire projection/conformance).

Testing Options A/B/C against these three concrete slices will immediately reveal which stack delivers the cleanest ergonomics with the least accidental complexity.
