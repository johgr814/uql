# RFC: Ubiquitous Language (UQL)

- **Version**: 0.4.0
- **Feature Name**: ubiquitous-language (UQL)
- **Status**: Draft
- **Start Date**: 2026-11-21
- **Last Updated**: 2026-12-14

---

## Summary

Ubiquitous Language (UQL) is a modeling and language specification that unifies context-scoped vocabularies, ordered transitive references, typed structural models, finite state lifecycles, and six decidable declarative statement forms under one verifiable semantic foundation. Two independent conformant implementations given the same UQL inputs emit the same Diagnostics and Violations. Concrete serialization formats, prose linters, and constraint engines live outside this specification in the [Reference Implementation](../reference-implementation.md). Primitive-free algebraic domain type modeling is specified separately in [Domain Algebra](./domain-algebra.md).

---

## Motivation

Communication fails whenever humans and AI agents exchange natural language without shared, bounded meaning. Across governance documents, architecture descriptions, domain specifications, and interface contracts, three structural failures recur:

1. **Unbounded terminology**: Identical words carry conflicting assumptions across boundaries, definitions duplicate across repositories, and natural inflections break naive exact-string matching.
2. **Conflated metamodels and domain vocabularies**: Rigid schemas hardcode organization-specific taxonomies instead of treating domain vocabularies as composable context data.
3. **Disconnected models and rules**: Structural entities, directional relations, lifecycles, and cross-context references remain opaque strings detached from the invariants that govern them, leaving contradictions and violations undetectable by static verification.

UQL resolves these failures by specifying an exact abstract model, a deterministic top-to-bottom transitive reference resolution algorithm, six decidable Statement forms with concrete truth conditions, and a normative Diagnostic and Violation catalog.

---

## Design Bounds

1. **Single Source of Truth**: Every Concept, Entity, Relation, Lifecycle, and Statement has one authoritative definition; prose views, diagrams, and linter rules are derived or verified projections.
2. **Contract First**: Structural boundaries and cross-context References are explicit, machine-checkable contracts rather than informal conventions.
3. **Shift Left**: Defects are caught at the earliest deterministic conformance level before downstream testing or manual review.
4. **Reuse Before Invention**: Implementations adopt published standards and established tools wherever they satisfy a conformance level.
5. **Decidability Over Ambition**: Every normative check in Levels 1 through 3 terminates deterministically over finite inputs; design-time consistency checking operates under bounded relational satisfiability rather than unbounded first-order theorem proving.
6. **Separation of Concerns**: This specification stays independent of markup formats, serialization syntaxes, prose linters, constraint engines, and downstream type or transport models.

---

## Core Vocabulary

Every concept in this specification carries one definition, explicit surface forms, and optional casing or taxonomic constraints.

| Concept | Surface Forms | Taxonomic / Lexical Properties | Definition |
|---|---|---|---|
| **Bounded Context** | Bounded Context, Bounded Contexts | — | A URI-addressed scope owning a Vocabulary, zero or more Models, Lifecycles, Statements, Prose blocks, and an ordered sequence of References. |
| **Reference** | Reference, References | Ordered transitive scope binding | A binding from a label to a target URI and optional verbatim Prose quote, declaring a cited external source, an imported Bounded Context, or an explicit Concept override or alias; declaration order determines lookup precedence. |
| **Vocabulary** | Vocabulary, Vocabularies | — | The set of Concept definitions and typed Relation declarations owned by a Bounded Context. |
| **Concept** | Concept, Concepts | — | A named domain category carrying one definition, surface forms, a case-sensitivity flag, and optional subtype, disjointness, or enumeration constraints. |
| **Enumeration** | Enumeration, Enumerations | closed or open | A set of named member categories belonging to a Concept; a closed Enumeration forbids unlisted members, whereas an open Enumeration permits extension. |
| **Relation** | Relation, Relations | Typed domain & range | A directed association linking a source Concept to a target Concept. |
| **Model** | Model, Models | — | A finite, typed graph of Entity instances and directed Relation edges expressed over the resolved scope of a Bounded Context. |
| **Entity** | Entity, Entities | Typed by Concepts | A uniquely identified domain node typed by one or more Concepts. |
| **Realization** | Realization, Realizations | Cross-layer Relation | A typed assertion that an Entity or Model at a concrete abstraction level implements or refines one at a higher abstraction level. |
| **Lifecycle** | Lifecycle, Lifecycles | Finite state machine | The declared states, terminal states, and permitted (from, event, to) transitions of a subject Concept. |
| **Statement** | Statement, Statements | Decidable invariant | A falsifiable declarative constraint belonging to one of the six normative Statement forms quantified over Concepts, Relations, or Lifecycles in scope. |
| **Prose** | Prose | — | Human-readable explanatory text grounded in a Vocabulary and verified for lexical and citation hygiene without serving as an executable logic syntax. |
| **Source Form** | Source Form, Source UQL | Transient intermediate | Uncompiled, delimiter-free Prose paired with ordered References, used as a temporary authoring or intermediate build artifact during transformation and verification and discarded once compiled. |
| **Compiled Form** | Compiled Form, Compiled UQL | Single source of truth | The persisted, waterstamped output produced when all applicable UQL checks pass with zero errors, preserving ordered References and a tamper-evident header attestation alongside explicit navigable links in body Prose; any subsequent edit invalidates its attestation digest until re-verified and re-compiled. |
| **Diagnostic** | Diagnostic, Diagnostics | Disjoint from Violation | A deterministic defect in a UQL artifact itself (codes UQL-D01 through UQL-D08). |
| **Violation** | Violation, Violations | Disjoint from Diagnostic | A concrete counterexample demonstrating that a Model, Lifecycle trace, or bound artifact falsifies a Statement in scope (codes UQL-V01 through UQL-V06). |

---

## Abstract Data Model

Regardless of concrete serialization syntax, a UQL Bounded Context consists of the following abstract structure:

1. **Bounded Context**:
   - identifier (non-empty string)
   - uri (globally unique URI)
   - references (ordered list of Reference; default empty)
   - vocabulary (optional Vocabulary)
   - models (optional list of Model)
   - lifecycles (optional list of Lifecycle)
   - statements (optional list of Statement)
   - proseBlocks (optional list of Prose)
2. **Reference**:
   - label (non-empty string, unique within its owning References list)
   - targetUri (URI pointing to a Bounded Context, a specific Concept, or an external cited authority)
   - kind (one of: contextImport, conceptBinding, citation)
   - quote (optional verbatim Prose string)
3. **Concept**:
   - id (unique within its owning Vocabulary after ASCII case-folding and whitespace normalization)
   - definition (Prose)
   - forms (non-empty list of surface strings; defaults to containing id)
   - caseSensitive (boolean; default false; true for uppercase markers and acronyms)
   - subClassOf (optional list of Concept references)
   - disjointWith (optional list of Concept references)
   - enumeration (optional pair of kind in {closed, open} and non-empty member list)
4. **Relation**:
   - id (unique within its owning Vocabulary)
   - source (Concept reference)
   - target (Concept reference)
5. **Model**:
   - entities (list of Entity, each with unique id, non-empty types list, and typed property/relation edges)
6. **Lifecycle**:
   - subject (Concept reference)
   - states (non-empty set of state identifiers)
   - terminalStates (subset of states)
   - transitions (set of permitted triples (from, event, to) where from and to belong to states, and from does not belong to terminalStates)
   - observedTraces (optional list of named transition sequences to verify)

---

## Normative Resolution Algorithms

### 1. Transitive Reference Flattening (Pulling One Pulls All)

Importing a Bounded Context transitively imports everything that Bounded Context references. Given a root Bounded Context C0, its effective ordered scope sequence Scope(C0) is computed deterministically by depth-first pre-order traversal with a visited-URI set:

1. Initialize Visited = { C0.uri } and Result = [ LocalScope(C0) ].
2. Iterate through C0.references in strict top-to-bottom declaration order:
   - If the Reference has kind conceptBinding, append SingleBinding(label, targetUri) to Result.
   - If the Reference has kind contextImport pointing to Bounded Context Ci:
     - If Ci.uri is already in Visited, skip it (cycle termination; guaranteed to terminate in at most |Contexts| steps).
     - Otherwise add Ci.uri to Visited, append LocalScope(Ci) to Result, and recursively traverse Ci.references in top-to-bottom order before advancing to the next Reference in C0.
   - If the Reference has kind citation, register (label, targetUri, quote) in the Citation table (available for Prose citation resolution, not as a Concept).
3. If any contextImport or conceptBinding targetUri cannot be resolved, emit UQL-D01.
4. If two References in the same Bounded Context share the same normalized label, emit UQL-D02.

### 2. Top-to-Bottom Term Precedence

Lookup Resolve(surface) scans Scope(C0) from index 0 to the end and returns the **first** Concept whose declared forms match surface (honoring each Concept's caseSensitive flag):

- Local Concepts in C0 sit at index 0 and take highest precedence unless overridden by an explicit conceptBinding declared for a narrower or alias phrase.
- Earlier References always shadow later References (top-to-bottom import precedence).
- Placing an explicit conceptBinding (such as Account -> URI-A) above a broader contextImport (such as Glossary -> URI-B) binds Account to URI-A, while placing a distinct alias conceptBinding (such as Interbank account -> URI-C) binds that phrase to URI-C with zero inline brackets in body Prose.
- Within any single Vocabulary, two distinct Concepts declaring the same normalized surface form (such as separate singular/plural duplicates or identical forms) emit UQL-D03.

### 3. Maximal-Munch Prose Grounding and Compilation (Level 1)

UQL separates **Source Form** (delimiter-free authoring) from **Compiled Form** (explicitly linked reading projection). Given a Source Form Prose block outside headings and literal code spans:

1. Reject any inline external URL, inline verbatim quote outside References (UQL-D07), or inline bracket/delimiter-suffix workaround (UQL-D08).
2. Collect all in-scope surface forms from Scope(C0) and Citation labels, ordered by descending character length (ties broken by Scope(C0) precedence order).
3. Scan Prose left-to-right at word boundaries:
   - For forms with caseSensitive = true, require an exact-case match.
   - For forms with caseSensitive = false, match case-insensitively.
   - Upon matching a span, bind that span to the winning Concept or Citation and mark the span consumed so shorter sub-terms never match inside an already-matched longer phrase.
4. Any explicit Reference label cited in Prose that does not exist in Scope(C0) or the Citation table emits UQL-D01.
5. **All-or-None Compilation to Persisted SSOT**: Compilation is all-or-none: a transient Source Form compiles to Compiled Form only when all applicable UQL checks pass with zero errors. Compilation replaces each bound surface span with an explicit navigable link targeting the winning Concept or Citation URI while preserving the original inflected surface text verbatim (eliminating delimiter-suffix workarounds while giving readers clickable navigation to every definition), preserves the ordered References in the document header, and attaches a deterministic header attestation (spec version and content digest). The Compiled Form is the persisted single source of truth; the transient Source Form is discarded once compiled, and any later edit to the Compiled Form invalidates its attestation digest until re-verified and re-compiled.

---

## Normative Statement Forms and Truth Conditions

UQL defines six decidable Statement forms. Every Statement has a structured abstract form, a deterministic present-tense English projection, and an exact closed-world truth condition over a finite Model M and inferred type closure Types(e) (computed by transitive closure of subClassOf):

| Form | Abstract Structure | Canonical English Projection | Falsification Condition (Violation) |
|---|---|---|---|
| **1. Taxonomy & Enumeration** | Subtype(A, B) or Enum(A, closed/open, [B1..Bn]) | A is a B. / A is a closed (or open) Enumeration of B1, …, Bn. | For closed Enum(A, closed, [B1..Bn]): an Entity e or value bound to A uses a member outside {B1..Bn} (UQL-V02). |
| **2. Disjointness** | Disjoint(A, B) | No A is a B. | There exists an Entity e in M with A in Types(e) and B in Types(e) (UQL-V01). |
| **3. Existence / Realization** | ForAllExists(A, R, B) | Every A R at least one B. | There exists an Entity e in M with A in Types(e) and no edge (e, R, target) where B in Types(target) (UQL-V03). |
| **4. Prohibition (Direct & Transitive)** | Forbid(A, R, B) or ForbidTransitive(A, R+, B) or Acyclic(A, R+) | No A R B. / No A R B directly or transitively. / No A R itself directly or transitively. | There exists a finite path (e0, e1, …, ek) along R (k = 1 for direct; k >= 1 for transitive) where A in Types(e0) and B in Types(ek) (or ek = e0 for Acyclic). Emits UQL-V04 with exact witness path (e0, …, ek). |
| **5. Cardinality** | Cardinality(A, R, B, min, max) | Every A R between min and max B. (Special cases: at most one, exactly one.) | There exists an Entity e in M with A in Types(e) where |{ target : (e, R, target) and B in Types(target) }| < min or > max (UQL-V05). |
| **6. Lifecycle** | Lifecycle(A, Q, T, Delta) | A transitions from s1 to s2 on event; terminal states permit no outgoing transitions. | An observed trace step (s1, event, s2) has s1 or s2 not in Q, or s1 in T, or (s1, event, s2) not in Delta (UQL-V06). Additionally, declaring a permitted transition in Delta with from in T emits UQL-D06. |

### Decidability Guarantee

- **Instance Checking (Levels 2–3)**: Evaluating Forms 1–6 over any finite Model M and finite Lifecycle traces terminates in polynomial time (PTIME) in the size of M.
- **Design-Time Consistency Checking (Level 3 Optional)**: Checking whether a set of Statements (Forms 1–6) admits at least one non-empty satisfying Model or whether every Lifecycle state is reachable operates under bounded relational satisfiability over a declared finite scope bound k.

---

## Normative Diagnostic and Violation Catalog

### Diagnostics (Defects in a UQL Artifact)

| Code | Name | Level | Trigger Condition |
|---|---|---|---|
| **UQL-D01** | UnresolvedReference | 1–2 | A Reference targetUri, Concept reference, Relation endpoint, or cited label does not resolve in Scope(C0) or Citations. |
| **UQL-D02** | DuplicateReferenceLabel | 2 | Two References in the same Bounded Context declare the same normalized label. |
| **UQL-D03** | DuplicateSurfaceForm | 2 | Two distinct Concepts in the same Vocabulary declare the same normalized surface form (with compatible casing). |
| **UQL-D04** | SelfReferencingDefinition | 2 | A Concept's definition Prose cites its own canonical id. |
| **UQL-D05** | CircularDefinition | 2 | Two or more Concepts in a Vocabulary form a definition citation cycle (warning or error per context policy). |
| **UQL-D06** | InvalidLifecycleSpec | 2 | A Lifecycle declares a transition referencing an undeclared state or originating from a terminal state. |
| **UQL-D07** | InlineCitationLeak | 1 | A Prose block contains an inline external URL or inline verbatim quote outside References. |
| **UQL-D08** | DelimiterSuffixHack | 1 | A Prose block attaches inflectional or compound suffixes directly outside citation delimiters. |

### Violations (Counterexamples Falsifying a Statement)

| Code | Name | Level | Required Witness Payload |
|---|---|---|---|
| **UQL-V01** | DisjointnessViolation | 2 | (entityId, conceptA, conceptB) |
| **UQL-V02** | ClosedEnumerationViolation | 2 | (entityId, conceptId, offendingValue, allowedMembers) |
| **UQL-V03** | MissingRequiredRelation | 2 | (entityId, relationId, expectedTargetConcept) |
| **UQL-V04** | ProhibitedRelationViolation | 3 | (statementId, relationId, witnessPath: [e0, e1, …, ek]) |
| **UQL-V05** | CardinalityViolation | 2 | (entityId, relationId, actualCount, min, max) |
| **UQL-V06** | IllegalLifecycleTransition | 3 | (subjectConcept, traceId, fromState, event, toState, isTerminal) |

---

## Conformance Scenarios (Input to Expected Output)

Any conformant implementation produces the following exact outcomes on these tool-agnostic scenarios:

### Scenario 1: Transitive Top-to-Bottom Reference Precedence

- **Input**:
  - Context C defines Concept Policy ("Retention policy") and Concept Archive.
  - Context B references C (contextImport) and defines Concept Policy ("Access policy").
  - Context A references B (contextImport).
- **Expected Resolution in A**:
  - Flattened Scope(A) = [Local(A), Local(B), Local(C)].
  - Resolve("Policy") returns B:Policy (earlier Reference B shadows transitive Reference C).
  - Resolve("Archive") returns C:Archive (transitively imported because pulling B pulls C).
  - Outcome: **PASS** (zero Diagnostics).

### Scenario 2: Cross-Context Disjointness and Case-Sensitive Lexical Grounding

- **Input**:
  - Context Governance defines User (open Enumeration including EndUser), Developer (disjointWith User), and AID (caseSensitive: true, acronym for Automated Inspection Daemon).
  - Context Review references Governance, defines Reviewer (subClassOf Developer), declares Entity bob with types [Reviewer, EndUser], and contains Prose: "A reviewer offers aid without bias."
- **Expected Output**:
  - Level 1 Prose: lowercase "aid" does not match case-sensitive AID (**PASS**).
  - Level 2 Model: bob infers Types(bob) = {Reviewer, Developer, EndUser, User}, falsifying Disjoint(Developer, User) → emits **UQL-V01 (bob, Developer, User)**.

### Scenario 3: Transitive Graph Prohibition with Witness Path and Realization

- **Input**:
  - Vocabulary defines TierCategory (closed Enumeration [Foundation, Domain, Presentation]), Tier, Component, Service, Application, realizes (Service → Component), dependsOn.
  - Statements: Every Service realizes at least one Component; No Application dependsOn Application directly or transitively.
  - Model entities: tier1 (category = Experimental), comp1 (Component), svcBridge (Service, realizes comp1, dependsOn appB), svcOrphan (Service, realizes missingComp), appA (Application, dependsOn svcBridge), appB (Application).
- **Expected Output**:
  - tier1 → **UQL-V02 (tier1, TierCategory, Experimental, [Foundation, Domain, Presentation])**.
  - svcOrphan → **UQL-D01 (missingComp)** and **UQL-V03 (svcOrphan, realizes, Component)**.
  - appA → **UQL-V04 (No Application dependsOn+ Application, dependsOn, [appA, svcBridge, appB])**.

### Scenario 4: Finite Lifecycle Terminal Protection

- **Input**:
  - Lifecycle for Loan: states [Open, Overdue, Closed], terminalStates [Closed], transitions [(Open, MarkOverdue, Overdue), (Open, Close, Closed), (Overdue, Close, Closed)].
  - Trace T1: [(Open, MarkOverdue, Overdue), (Overdue, Close, Closed)].
  - Trace T2: [(Open, Close, Closed), (Closed, Reopen, Open)].
- **Expected Output**:
  - Trace T1 → **PASS**.
  - Trace T2 → **UQL-V06 (Loan, T2, Closed, Reopen, Open, isTerminal = true)**.

---

## Conformance Levels

1. **Level 1 — Prose, Lexical Hygiene & Compilation**: Implements Maximal-Munch Prose Grounding, Reference citation resolution, casing rules, Diagnostics UQL-D01, UQL-D07, UQL-D08, and deterministic compilation from delimiter-free Source Form to linked Compiled Form.
2. **Level 2 — Structural, Taxonomic & Referential Integrity**: Implements Transitive Reference Flattening, Top-to-Bottom Precedence, subtype closure, Diagnostics UQL-D01 through UQL-D06, and Violations UQL-V01, UQL-V02, UQL-V03, UQL-V05.
3. **Level 3 — Transitive Graph, Lifecycle & Consistency Verification**: Implements Statement Forms 4 (transitive paths with exact witness traces) and 6 (Lifecycle trace checking), emitting UQL-V04 and UQL-V06, plus optional bounded-scope design-time consistency checking.
4. **Level 4 — Downstream Artifact Grounding**: Connects a Bounded Context's Concepts and Statements to external domain type models (such as [Domain Algebra](./domain-algebra.md)) and delegates technology-specific code checks to dedicated static analyzers.

---

## Non-Goals

- Unrestricted open-world natural-language understanding or free-form literary analysis.
- Unbounded first-order theorem proving.
- Domain type-system design, transport schema serialization, or code generation (addressed separately in [Domain Algebra](./domain-algebra.md)).
- Runtime application execution or replacing technology-specific static code analyzers.

---

## Open Specification Questions

1. **Definition Acyclicity Policy**: Is UQL-D05 (CircularDefinition) a hard error or a configurable warning for mutually clarifying domain concepts?
2. **Scoped Visibility Modifiers**: Pulling one Bounded Context transitively pulls all its References; is an explicit private/non-exported Reference modifier ever required to prevent leaking internal helper vocabularies?
3. **N-ary Relations and Arithmetic Comparisons**: Do future revisions require relations beyond binary edges (such as ternary associations) or numeric comparisons on entity attributes while preserving PTIME decidability?

---

## Related Documents

- [Domain Algebra](./domain-algebra.md) — Primitive-free algebraic domain modeling and external Representation Bindings.
- [Reference Implementation](../reference-implementation.md) — Concrete specifications, interchange bindings, empirical research, and tooling stack implementing UQL and Domain Algebra.
