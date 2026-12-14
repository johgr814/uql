# RFC: Ubiquitous Language (UQL)

- **Version**: 0.4.0
- **Feature Name**: ubiquitous-language (UQL)
- **Status**: Draft
- **Start Date**: 2026-11-21
- **Last Updated**: 2026-12-14

---

## Summary

Ubiquitous Language (UQL) is a bounded, exact language specification for describing software, architecture, and software development. Every UQL artifact uses uniform Prose — written in simple present tense and active voice, free of freestanding adjectives and adverbs outside defined Concepts and Relations — grounded in a Bounded Context's scoped Vocabulary and composed via ordered transitive References. Concept definitions and document bodies obey the exact same Prose rules with no schematic distinction. UQL pairs this linguistic foundation with typed structural Models, finite state Lifecycles, and six decidable declarative Statement forms under one verifiable semantic foundation. Two independent conformant implementations given the same UQL inputs emit the same Diagnostics and Violations. Concrete serialization formats, prose linters, and constraint engines live outside this specification in the [Reference Implementation](../reference-implementation.md). Primitive-free algebraic domain type modeling is specified separately in [Domain Algebra](./domain-algebra.md).

---

## Objective

A conformant UQL workflow satisfies five testable objectives:

1. **Meaning Alignment**: Two independent readers (human or agent) extract the same domain meaning from an artifact, and every Concept in Prose resolves deterministically to one authoritative definition in scope.
2. **Expressibility**: Authors express software, architecture, and software-development artifacts cleanly through Prose, Vocabularies, and Document Schemas without losing technical precision.
3. **Domain Signal**: Every word in Prose carries a pinned Concept, a concrete verb or Relation, or a closed-class function word per [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/) — eliminating filler, narrative padding, and unnamed inline lists standing in for missing Concepts.
4. **Authoring and Navigation**: Authors write delimiter-free Prose in standard repository files without inline bracket hacks or manual styling, and readers follow navigable links from every Concept to its definition.
5. **Scope and Drift Control**: Vocabularies start at Document scope and promote a Concept across Vocabulary Scopes only on reuse across multiple artifacts, while header attestation exposes any edit that bypasses verification.

---

## Motivation

Communication fails whenever humans and AI agents exchange natural language without shared, bounded meaning. Across governance documents, architecture descriptions, domain specifications, and interface contracts, three structural failures recur:

1. **Unbounded terminology**: Identical words carry conflicting assumptions across boundaries, definitions duplicate across repositories, and natural inflections break naive exact-string matching.
2. **Conflated metamodels and domain vocabularies**: Rigid schemas hardcode organization-specific taxonomies instead of treating domain vocabularies as composable context data.
3. **Disconnected models and rules**: Structural entities, directional relations, lifecycles, and cross-context references remain opaque strings detached from the invariants that govern them, leaving contradictions and violations undetectable by static verification.

UQL resolves these failures by specifying an exact abstract model, a deterministic top-to-bottom transitive reference resolution algorithm, six decidable Statement forms with concrete truth conditions, and a normative Diagnostic and Violation catalog.

---

## Design Bounds

1. **Closed Domain Expression**: Every concept-bearing noun and typed Relation in Prose resolves to a scoped Vocabulary or Reference (product or tool names outside the domain are omitted rather than left unlinked); all Prose — across headings, Concept definitions, and document bodies, with no heading exemption and no schematic distinction between a definition and a body — uses present tense and active voice (Tense=Pres, Voice=Act per [Universal Dependencies Features](https://universaldependencies.org/u/feat/)) with concrete verbs, zero freestanding adjectives or adverbs (ADJ, ADV) outside defined Concepts or Relations, and only closed-class function words per [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/).
2. **Single Source of Truth**: Every Concept, Entity, Relation, Lifecycle, and Statement has one authoritative definition; prose views, diagrams, and linter rules are derived or verified projections.
3. **Contract First**: Structural boundaries and cross-context References are explicit, machine-checkable contracts rather than informal conventions.
4. **Shift Left**: Defects are caught at the earliest deterministic conformance level before downstream testing or manual review.
5. **Reuse Before Invention**: Implementations adopt published standards and established tools wherever they satisfy a conformance level.
6. **Decidability Over Ambition**: Every normative check in Levels 1 through 3 terminates deterministically over finite inputs; design-time consistency checking operates under bounded relational satisfiability rather than unbounded first-order theorem proving.
7. **Separation of Concerns**: This specification stays independent of markup formats, serialization syntaxes, prose linters, constraint engines, and downstream type or transport models.

---

## Core Vocabulary

Every concept in this specification carries one definition, explicit surface forms, and optional taxonomic constraints.

| Concept | Surface Forms | Taxonomic / Lexical Properties | Definition |
|---|---|---|---|
| **Bounded Context** | Bounded Context, Bounded Contexts | — | A scope with a URI that owns a Vocabulary, a sequence of References, and any Models, Lifecycles, Statements, and Prose blocks in that scope. |
| **Reference** | Reference, References | Ordered transitive scope binding | A binding from a label to a URI, with or without a Prose quote, that brings a Bounded Context, a Concept, or a source into scope in declaration order. |
| **Vocabulary** | Vocabulary, Vocabularies | Scoped by Vocabulary Scope | A set of Concept definitions and Relation declarations that a Bounded Context owns within a Vocabulary Scope and promotes across scopes on reuse. |
| **Vocabulary Scope** | Vocabulary Scope, Vocabulary Scopes | closed Enumeration of Document, Corpus, Domain, Enterprise | A tier that orders Vocabulary precedence from Document through Corpus and Domain to Enterprise, while standards outside the organization enter by URI. |
| **Concept** | Concept, Concepts | Case-insensitive | A category in a Vocabulary that carries one definition in Prose, surface forms, and any subtype, disjointness, or Enumeration constraints. |
| **Enumeration** | Enumeration, Enumerations | closed or open | A set of member Concepts belonging to a Concept; a closed Enumeration forbids members outside that set, and an open Enumeration permits extension. |
| **Relation** | Relation, Relations | Typed domain & range | A link from a source Concept to a target Concept. |
| **Model** | Model, Models | — | A graph of Entity instances and Relation edges over the scope of a Bounded Context. |
| **Entity** | Entity, Entities | Typed by Concepts | A node with an identifier in a Model that belongs to one or more Concepts. |
| **Realization** | Realization, Realizations | Cross-layer Relation | A Relation that links an Entity or Model at one abstraction layer to the Entity or Model it implements at another abstraction layer. |
| **Lifecycle** | Lifecycle, Lifecycles | Finite state machine | A state machine for a Concept that declares states, terminal states, and transitions from state and event to state. |
| **Statement** | Statement, Statements | Decidable invariant | A constraint in one of the six forms over Concepts, Relations, or Lifecycles in scope. |
| **Prose** | Prose | Present tense, active voice, closed-class glue | Text used across headings, Concept definitions, and document bodies in present tense and active voice without adjectives or adverbs outside a Vocabulary, retaining closed-class function words per [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/). |
| **Source Form** | Source Form, Source UQL | Transient intermediate | Prose without link brackets paired with a sequence of References, serving as a build intermediate that a compiler discards after producing Compiled Form. |
| **Compiled Form** | Compiled Form, Compiled UQL | Single source of truth | The output that a compiler writes when every check passes, holding References, a header digest, and links from every Concept in Prose to its definition; any edit breaks that digest until a compiler verifies the artifact. |
| **Diagnostic** | Diagnostic, Diagnostics | Disjoint from Violation | A defect in a UQL artifact under codes UQL-D01 through UQL-D04 and UQL-D06 through UQL-D08. |
| **Violation** | Violation, Violations | Disjoint from Diagnostic | A counterexample where a Model or Lifecycle trace falsifies a Statement under codes UQL-V01 through UQL-V06. |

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
   - label (non-empty string, unique within its owning References list after ASCII case-folding and whitespace normalization)
   - targetUri (URI pointing to a Bounded Context, a specific Concept, or an external source)
   - quote (optional verbatim Prose string)
3. **Vocabulary**:
   - scope (Vocabulary Scope in {Document, Corpus, Domain, Enterprise}; default Document)
   - concepts (list of Concept)
   - relations (optional list of Relation)
4. **Concept**:
   - id (unique within its owning Vocabulary after ASCII case-folding and whitespace normalization)
   - definition (Prose)
   - forms (non-empty list of surface strings matched case-insensitively; defaults to containing id)
   - subClassOf (optional list of Concept references)
   - disjointWith (optional list of Concept references)
   - enumeration (optional pair of kind in {closed, open} and non-empty member list)
5. **Relation**:
   - id (unique within its owning Vocabulary)
   - source (Concept reference)
   - target (Concept reference)
6. **Model**:
   - entities (list of Entity, each with unique id, non-empty types list, and typed property/relation edges)
7. **Lifecycle**:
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
2. Iterate through C0.references in strict top-to-bottom declaration order, inspecting what targetUri resolves to:
   - If targetUri resolves to a Bounded Context Ci:
     - If Ci.uri is already in Visited, skip it (cycle termination; guaranteed to terminate in at most |Contexts| steps).
     - Otherwise add Ci.uri to Visited, append LocalScope(Ci) to Result, and recursively traverse Ci.references in top-to-bottom order before advancing to the next Reference in C0.
   - If targetUri resolves to a specific Concept or an external source, append SingleBinding(label, targetUri, quote) to Result.
3. If any Reference targetUri cannot be resolved, emit UQL-D01.
4. If two References in the same Bounded Context share the same normalized label, emit UQL-D02.

### 2. Top-to-Bottom Term Precedence

All matching is strictly case-insensitive (ASCII case-folding and whitespace normalization). Lookup Resolve(surface) scans Scope(C0) from index 0 to the end and returns the **first** Concept or Reference binding whose declared surface forms or label match surface:

- Local Concepts in C0 (Document scope) sit at index 0 and take highest precedence unless overridden by an explicit Reference declared for a narrower or alias phrase. A new Concept introduced by a single document stays in Document scope even when wider Corpus, Domain, or Enterprise Vocabularies are referenced, and is promoted to a wider Vocabulary Scope once reused by a second document.
- Earlier References always shadow later References (top-to-bottom import precedence, naturally aligning with Document → Corpus → Domain → Enterprise ordering).
- Placing an explicit Reference (such as Account -> URI-A) above a broader Vocabulary Reference (such as Glossary -> URI-B) binds Account to URI-A, while placing a distinct alias Reference (such as Interbank account -> URI-C) binds that phrase to URI-C with zero inline brackets in body Prose.
- Within any single Vocabulary, two distinct Concepts declaring the same normalized surface form (such as separate singular/plural duplicates or identical forms) emit UQL-D03.

### 3. Maximal-Munch Prose Grounding and Compilation (Level 1)

UQL separates **Source Form** (delimiter-free authoring) from **Compiled Form** (explicitly linked reading projection). Given Source Form Prose (including headings, Concept definitions, and document bodies) outside literal code spans:

1. Verify uniform Prose discipline identically across headings, Concept definitions, and document bodies (no heading exemption and no descriptive-detail carve-out): present tense and active voice (Tense=Pres, Voice=Act per [Universal Dependencies Features](https://universaldependencies.org/u/feat/)) with concrete verbs, zero freestanding ADJ, ADV, INTJ, or X tokens outside defined Concepts or Relations while permitting closed-class function words per [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/), every concept-bearing noun (NOUN, PROPN) resolving to a defined Concept or Reference in scope (product or tool names outside the domain are omitted rather than left unlinked), unambiguous reference to pinned Concepts, and direct domain meaning free of filler or unnamed inline lists standing in for missing Concepts; reject any inline external URL, inline verbatim quote outside References (UQL-D07), or inline bracket/delimiter-suffix workaround (UQL-D08).
2. Collect all in-scope surface forms and Reference labels from Scope(C0), ordered by descending character length (ties broken by Scope(C0) precedence order).
3. Scan Prose (including headings) left-to-right at word boundaries case-insensitively; upon matching a span, bind that span to the winning Concept or Reference and mark the span consumed so shorter sub-terms never match inside an already-matched longer phrase. A Concept's own declaration heading stays unlinked to avoid self-links (UQL-D04) and preserve lowercase fragment slugs; inside a Vocabulary's definitions, cross-references to other Concepts resolve normally while self-references emit UQL-D04.
4. Any explicit Reference label named in Prose that does not exist in Scope(C0) emits UQL-D01.
5. **All-or-None Compilation to Persisted SSOT**: Compilation is all-or-none: a transient Source Form compiles to Compiled Form only when all applicable UQL checks pass with zero errors. Compilation replaces each bound surface span with an explicit navigable link targeting the winning Concept or Reference URI (using lowercase fragment slugs) while preserving the original inflected surface text and casing verbatim (eliminating delimiter-suffix workarounds while giving readers clickable navigation to every definition), preserves the ordered References in the document header, and attaches a deterministic header attestation (spec version and content digest computed over the ordered References and Compiled Form excluding the attestation fields themselves). The Compiled Form is the persisted single source of truth; the transient Source Form is discarded once compiled, and any later edit to the Compiled Form invalidates its attestation digest until re-verified and re-compiled.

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
| **UQL-D01** | UnresolvedReference | 1–2 | A Reference targetUri, Concept reference, Relation endpoint, or referenced label does not resolve in Scope(C0). |
| **UQL-D02** | DuplicateReferenceLabel | 2 | Two References in the same Bounded Context declare the same normalized label. |
| **UQL-D03** | DuplicateSurfaceForm | 2 | Two distinct Concepts in the same Vocabulary declare the same normalized surface form. |
| **UQL-D04** | SelfReferencingDefinition | 2 | A Concept's definition Prose references its own canonical id. |
| **UQL-D06** | InvalidLifecycleSpec | 2 | A Lifecycle declares a transition referencing an undeclared state or originating from a terminal state. |
| **UQL-D07** | InlineReferenceLeak | 1 | A Prose block contains an inline external URL or inline verbatim quote outside References. |
| **UQL-D08** | DelimiterSuffixHack | 1 | A Prose block attaches inflectional or compound suffixes directly outside link delimiters. |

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
  - Enterprise Context C defines Concept Policy ("Retention policy") and Concept Archive.
  - Domain Context B references C and defines Concept Policy ("Access policy").
  - Document Context A references B.
- **Expected Resolution in A**:
  - Flattened Scope(A) = [Local(A), Local(B), Local(C)].
  - Resolve("Policy") and Resolve("policy") both return B:Policy (earlier Reference B shadows transitive Reference C; matching is case-insensitive).
  - Resolve("Archive") returns C:Archive (transitively imported because pulling B pulls C).
  - Outcome: **PASS** (zero Diagnostics).

### Scenario 2: Cross-Context Disjointness and Case-Insensitive Maximal-Munch Grounding

- **Input**:
  - Context Governance defines User (open Enumeration including EndUser), Developer (disjointWith User), and Evidence (forms: Evidence, Evidences).
  - Context Review references Governance, defines Reviewer (subClassOf Developer), declares Entity bob with types [Reviewer, EndUser], and contains Prose: "Reviewers record evidence without bias."
- **Expected Output**:
  - Level 1 Prose: lowercase "reviewers" matches Reviewer and lowercase "evidence" matches Governance:Evidence (**PASS**).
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

1. **Level 1 — Prose, Lexical Hygiene & Compilation**: Implements case-insensitive Maximal-Munch Prose Grounding, Reference resolution, Diagnostics UQL-D01, UQL-D07, UQL-D08, and deterministic all-or-none compilation from transient Source Form to persisted Compiled Form.
2. **Level 2 — Structural, Taxonomic & Referential Integrity**: Implements Transitive Reference Flattening, Top-to-Bottom Precedence, subtype closure, Diagnostics UQL-D01 through UQL-D04 and UQL-D06, and Violations UQL-V01, UQL-V02, UQL-V03, UQL-V05.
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

1. **Scoped Visibility Modifiers**: Pulling one Bounded Context transitively pulls all its References; is an explicit private/non-exported Reference modifier ever required to prevent leaking internal helper vocabularies?
2. **N-ary Relations and Arithmetic Comparisons**: Do future revisions require relations beyond binary edges (such as ternary associations) or numeric comparisons on entity attributes while preserving PTIME decidability?

---

## Related Documents

- [Domain Algebra](./domain-algebra.md) — Primitive-free algebraic domain modeling and external Representation Bindings.
- [Reference Implementation](../reference-implementation.md) — Concrete specifications, interchange bindings, empirical research, and tooling stack implementing UQL and Domain Algebra.
- [Universal Dependencies UPOS](https://universaldependencies.org/u/pos/) & [Universal Dependencies Features](https://universaldependencies.org/u/feat/) — Standard part-of-speech open/closed classes and morphological tense/voice features referenced by UQL Prose.
