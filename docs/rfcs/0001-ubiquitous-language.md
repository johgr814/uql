# RFC 0001: Ubiquitous Language (UQL)

- **Feature Name**: ubiquitous-language (UQL)
- **Status**: Draft
- **Start Date**: 2026-11-21
- **Last Updated**: 2026-12-10

---

## Summary

Ubiquitous Language (UQL) is a modeling and language specification that unifies context-scoped vocabularies, a primitive-free Domain Algebra, typed structural models, finite state lifecycles, and falsifiable declarative statements under one verifiable semantic foundation. Concrete authoring syntaxes, interchange formats, prose linters, constraint evaluators, and transport projections live outside this specification in the [Reference Implementation](../reference-implementation.md).

---

## Motivation

Communication fails whenever humans and AI agents exchange natural language without shared, bounded meaning. Across governance documents, architecture descriptions, domain specifications, and interface contracts, four structural failures recur:

1. **Unbounded terminology**: Identical words carry conflicting assumptions across boundaries, definitions duplicate across repositories, and natural inflections break naive exact-string matching.
2. **Conflated metamodels and domain vocabularies**: Rigid schemas hardcode organization-specific taxonomies instead of treating domain vocabularies as composable context data.
3. **Primitive obsession and wire leakage**: Domain models bind directly to raw wire primitives (strings, integers, booleans, serialization discriminators, transport routes), coupling domain meaning to transport and code-generation quirks and duplicating concepts across synchronous and asynchronous contracts.
4. **Disconnected models and rules**: Structural entities, directional relations, lifecycles, and cross-context references remain opaque strings detached from the invariants that govern them, leaving contradictions and violations undetectable by static verification.

UQL resolves these failures by defining an abstract conceptual model with explicit context boundaries, a primitive-free Domain Algebra separated from Representation Bindings, and decidable verification tiers.

---

## Design Bounds

1. **Single Source of Truth**: Every concept, domain type, operation, entity, relation, lifecycle, and statement has one authoritative definition; prose views, diagrams, linter rules, code skeletons, and wire contracts are derived or verified projections.
2. **Contract First**: Structural boundaries and cross-context references are explicit, machine-checkable contracts rather than informal conventions.
3. **Shift Left**: Defects are caught at the earliest deterministic verification level before downstream testing or manual review.
4. **Reuse Before Invention**: Implementations adopt published standards and established tools wherever they satisfy a conformance level.
5. **Decidability Over Ambition**: Verification separates local structural validation, closed-world finite graph evaluation, and bounded design-time consistency rather than claiming general theorem proving over unrestricted natural language.
6. **Primitive-Free Domain Core**: Raw serialization primitives never appear inside a Domain Algebra; every property references another domain type and every operation maps domain types to a domain type.
7. **Separation of Concerns**: The abstract conceptual model stays independent of authoring syntaxes, markup formats, prose linters, constraint engines, and transport bindings.

---

## Core Vocabulary

Every concept in this specification carries one definition, explicit surface forms, and optional casing or taxonomic constraints.

| Concept | Surface Forms | Taxonomic / Lexical Properties | Definition |
|---|---|---|---|
| **Bounded Context** | Bounded Context, Bounded Contexts | — | A URI-addressed scope owning a Vocabulary, a Domain Algebra, zero or more Models, Lifecycles, Statements, and an ordered sequence of References. |
| **Reference** | Reference, References | Ordered scope binding | A binding from a label to a target URI and optional verbatim Prose quote, declaring a cited external source, an imported Vocabulary, or an explicit Concept override or alias; declaration order determines lookup precedence. |
| **Vocabulary** | Vocabulary, Vocabularies | — | The set of Concept definitions and typed Relation declarations valid inside a Bounded Context. |
| **Concept** | Concept, Concepts | — | A named domain category carrying one definition, surface forms, optional case-sensitivity flag, and optional subtype, disjointness, or enumeration constraints. |
| **Enumeration** | Enumeration, Enumerations | closed or open | A set of named member categories belonging to a Concept; a closed enumeration forbids unlisted members, whereas an open enumeration permits extension. |
| **Domain Algebra** | Domain Algebra, Domain Algebras | Primitive-free | A closed algebraic specification composed exclusively of Atoms, Products, Sums, Collections, Sets, and Operations with zero raw serialization primitives. |
| **Atom** | Atom, Atoms | Opaque leaf | An indivisible, encapsulated domain type with no exposed primitive representation inside the Domain Algebra. |
| **Product** | Product, Products | Composite type | An encapsulated composite domain type whose members are typed exclusively as other Domain Algebra types, projected outward only at boundaries. |
| **Sum** | Sum, Sums | closed or open union | A disjoint union composed exclusively of other Domain Algebra types; a closed Sum permits exhaustive case elimination. |
| **Collection** | Collection, Collections | Non-empty encapsulated multiset | An encapsulated, intrinsically non-empty container (at least one element, duplicates permitted) of a single member Domain Algebra type, bound either to a dedicated named type Y or encapsulated as a member of a named composite Product; unencapsulated collections never appear in Operations or Sums. |
| **Set** | Set, Sets | Non-empty encapsulated distinct container | An encapsulated, intrinsically non-empty container (at least one element, elements distinct) of a single member Domain Algebra type, distinct from Collection (Collection of T is not Set of T), bound either to a dedicated named type Y or encapsulated as a member of a named composite Product; unencapsulated sets never appear in Operations or Sums. |
| **Operation** | Operation, Operations | Pure signature | A typed domain morphism taking zero or more Domain Algebra types and returning a Domain Algebra type. |
| **Representation Binding** | Representation Binding, Representation Bindings | External to Domain Algebra | A boundary specification that imports a Domain Algebra without modifying it, binds primitive encodings strictly to Atoms, and projects concrete transports or storage formats. |
| **Relation** | Relation, Relations | Typed domain & range | A directed association linking a source Concept to a target Concept with declared cardinality. |
| **Model** | Model, Models | — | A finite, typed graph of Entity instances and Relation edges expressed over one or more Vocabulary scopes. |
| **Entity** | Entity, Entities | Typed by Concepts | A uniquely identified domain node typed by one or more Concepts. |
| **Realization** | Realization, Realizations | Cross-layer Relation | A typed assertion that an Entity or Model at a concrete abstraction level implements or refines one at a higher abstraction level. |
| **Lifecycle** | Lifecycle, Lifecycles | Finite state machine | The declared states, terminal states, and permitted (from, event, to) transitions of a subject Concept. |
| **Statement** | Statement, Statements | Falsifiable invariant | A declarative present-tense constraint quantified over the Concepts, Relations, or Lifecycles in scope. |
| **Prose** | Prose | — | Human-readable explanatory text grounded in a Vocabulary and checked for lexical and editorial hygiene without serving as an executable logic syntax. |
| **Diagnostic** | Diagnostic, Diagnostics | Disjoint from Violation | A deterministic defect in a UQL artifact itself, such as an invalid structure, leaked raw primitive, unresolved Reference, duplicate Reference label, duplicate surface form, or circular definition. |
| **Violation** | Violation, Violations | Disjoint from Diagnostic | A concrete counterexample demonstrating that a Model, Lifecycle trace, or bound target artifact falsifies a Statement in scope. |

---

## Conceptual Architecture

UQL separates three orthogonal layers:

```text
+-----------------------------------------------------------------------+
|  3. Representation Bindings & Surface Projections (External to Core)  |
|     - Concrete Representation Bindings importing a Domain Algebra     |
|       to bind Atom encodings and project external transports          |
|     - Prose linters, documentation portals, diagrams, code skeletons  |
+-----------------------------------------------------------------------+
                                  ^
                                  |  import / project
                                  v
+-----------------------------------------------------------------------+
|  2. Abstract Conceptual Model (This Specification)                    |
|     - Bounded Contexts & ordered References (imports, overrides, cites) |
|     - Vocabularies: Concepts, Forms, Open/Closed Enumerations,        |
|       Subtyping, Disjointness, Typed Relations                        |
|     - Domain Algebra: Atoms, Products, Sums, Collections, Sets,       |
|       Operations (100% primitive-free)                                |
|     - Models, Entities, Cross-Layer Realizations & Lifecycles         |
|     - Falsifiable Statements                                          |
+-----------------------------------------------------------------------+
                                  |
                                  |  verify
                                  v
+-----------------------------------------------------------------------+
|  1. Conformance Verification Levels (External Implementations)        |
|     - Level 1: Prose & Lexical Hygiene                                |
|     - Level 2: Structural, Algebraic, Taxonomic & Referential Checks  |
|     - Level 3: Transitive Graph, Lifecycle & Consistency Verification |
|     - Level 4: Representation Binding & Transport Projection          |
+-----------------------------------------------------------------------+
```

### Scoping, Encapsulation, and Composition Semantics

1. **URI Identity**: Every Bounded Context has a globally unique URI; every local Concept, Domain Algebra type, and Entity resolves unambiguously relative to its owning URI.
2. **Ordered References as Scope Imports**: Borrowing from academic reference lists and programming-language import blocks, external citations, verbatim quotes, Vocabulary imports, and Concept overrides live in an ordered References block rather than inline inside body Prose. Lookup resolves in top-to-bottom Reference order: an explicit Concept or alias Reference placed above a broader Vocabulary import overrides that term locally without inline delimiters, URLs, or quotes in body text. Duplicate labels within a References block or conflicting surface forms within the same Vocabulary scope emit an ambiguity Diagnostic.
3. **Metamodel vs. Domain Vocabulary Separation**: Reusable structural schemas reference abstract Concept slots, while each Bounded Context supplies domain-specific Enumeration members as context data.
4. **Strict Primitive Exclusion**: Inside a Domain Algebra, referencing a raw primitive (string, integer, boolean, naked array, or literal discriminator) emits a Diagnostic error. Encodings enter strictly through a downstream Representation Binding that imports the Domain Algebra.
5. **Named Wrapping, Non-Empty Containers, and Zero Anonymous Unions**: Every closed Sum — including presence or absence outcomes — is bound to a named domain type Y; any unnamed union or generic optionality emits a Diagnostic error. Every Collection (duplicates permitted) and Set (elements distinct, distinct in type from Collection) over a member type T is intrinsically non-empty (an empty state is never represented by an empty container and instead appears as an explicit named variant in a closed Sum) and is encapsulated inside a named container Y — either as a dedicated named type or as an encapsulated member of a named composite Product holding the container alongside sibling domain properties — with only Y appearing in Operations and Sums. Unbounded open sequences (such as streams) belong strictly to Representation Bindings and emit a Diagnostic error inside a Domain Algebra unless the Bounded Context models stream management itself, in which case the stream is likewise encapsulated inside a named container.
6. **Surface-Form Normalization**: Each Concept declares its canonical identifier, accepted surface forms (covering inflections and plurals without delimiter-suffix workarounds), and an explicit case-sensitivity flag so uppercase markers or acronyms do not collide with ordinary words.
7. **Closed-World Validation vs. Bounded Consistency**: Evaluating Statements against a concrete Model operates under closed-world semantics over finite graphs; checking whether a set of Statements contradicts itself operates under bounded relational satisfiability.

---

## Illustrative Examples (Domain-Independent)

### 1. Ordered References, Bracket-Free Disambiguation, and Disjointness

A root context Governance defines User (an open Enumeration) and Developer as mutually disjoint Concepts. A downstream context Review lists Governance in its ordered References and defines Reviewer as a subtype of Developer.

- Placing an explicit Concept Reference above a broader Vocabulary Reference binds that term locally, and adding an alias Reference disambiguates two colliding Concepts while keeping body Prose free of inline URLs, verbatim quotes, or delimiter brackets.
- External authorities are cited by label in body Prose, with each source URI and optional verbatim quote isolated inside the References block.
- An Entity typed as both Reviewer and User triggers a disjointness Violation via subtype propagation across the imported Reference.
- Prose inside Review references inflected forms declared in Governance without copying definitions or attaching suffixes outside delimiters.

### 2. Primitive-Free Domain Algebra and External Representation Binding

A Library context defines its Domain Algebra with zero primitives:

- **Atoms**: LoanId, MemberId, BookId, DueDate, CalendarDate, FineAmount.
- **Set**: BorrowedBooks as a named Set over BookId (intrinsically non-empty, elements distinct).
- **Products and Closed Sum**: Loan (composed of LoanId, MemberId, DueDate, and BorrowedBooks), CurrentLoan (within the due date), OverdueLoan (past the due date, carrying FineAmount), and LoanStanding (closed union of CurrentLoan and OverdueLoan).
- **Operation**: assessStanding mapping (Loan, CalendarDate) to the named closed Sum LoanStanding (CurrentLoan or OverdueLoan).

A separate Representation Binding imports Library, binds each Atom to a concrete encoding (such as a UUID string, calendar date, or decimal amount), and projects synchronous request-response contracts, asynchronous event contracts, and encapsulated domain code from the single Domain Algebra.

### 3. Transitive Graph Invariants and Cross-Layer Realization

A reusable architecture metamodel defines Tier, Component, Application, Service, realizes, and dependsOn. A context supplies its own closed Enumeration of allowed Tier categories as data.

- *"Every Service realizes an existing Component."* — An unlinked Service emits a realization Violation.
- *"No Application depends on another Application directly or transitively."* — A multi-hop path Application A → Service X → Application B emits a Violation carrying the exact witness path.

### 4. Finite Lifecycle and Cross-Context Identity

A context defines a Lifecycle with declared states, terminal states, permitted (from, event, to) transitions, and typed cross-context references to identity Atoms owned by sibling Bounded Contexts.

- A transition originating from a terminal state emits a lifecycle Violation.
- A reference targeting an undeclared alias or missing Concept emits a Diagnostic.

---

## Conformance Levels

Implementations declare conformance incrementally across four levels:

1. **Level 1 — Prose & Lexical Hygiene**: Verifies Prose fields against the active ordered References and Vocabulary (surface forms, case-sensitive markers, forbidden synonyms, inline-URL and verbatim-quote separation, editorial clarity) while skipping literal code spans and headings.
2. **Level 2 — Structural, Algebraic, Taxonomic & Referential Integrity**: Validates Bounded Context structure, enforces primitive-free Domain Algebra rules (rejecting raw primitives and unnamed collection types inside domain scopes), resolves ordered References and precedence overrides, checks open and closed Enumeration membership, enforces subtype and disjointness axioms, verifies cross-layer Realization links, and detects duplicate Reference labels, duplicate surface forms, or circular definitions (Diagnostic).
3. **Level 3 — Transitive Graph, Lifecycle & Consistency Verification**: Evaluates recursive and transitive Relation invariants with concrete witness paths, verifies Lifecycle traces against permitted transitions and terminal states, and optionally checks Statement sets for design-time contradiction or unreachable lifecycle states.
4. **Level 4 — Representation Binding & Transport Grounding**: Imports a Domain Algebra into concrete Representation Bindings to project or verify external interface contracts, encapsulated domain code skeletons, and technology-specific static analysis targets.

---

## Non-Goals

- Unrestricted open-world natural-language understanding or free-form literary analysis.
- Unbounded first-order theorem proving.
- Runtime application execution or replacing technology-specific static code analyzers.

---

## Open Specification Questions

1. **Canonical Statement Representation**: What minimal abstract syntax for Statements balances deterministic projection to readable Prose with compilation to Level 3 graph and consistency verifiers?
2. **Definition Acyclicity Policy**: Which cycles inside Vocabulary definitions are fatal Diagnostic errors versus permissible mutual clarifications?
3. **Cross-Context Mapping Semantics**: Beyond ordered References and local alias overrides, what minimal primitives are required to express explicit concept equivalence or translation across independent Bounded Contexts?
4. **Key and Variant Uniqueness**: Whole-element uniqueness is captured by Set (distinct from Collection), while ordering belongs to Operations; how is key-based or per-variant uniqueness (such as at most one element per Sum variant) expressed cleanly via Set equality or Statements?

---

## Related Documents

- [Reference Implementation](../reference-implementation.md) — Concrete specifications, authoring syntax, interchange bindings, empirical research, and tooling stack implementing Levels 1–4.
