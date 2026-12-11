# RFC 0002: Domain Algebra

- **Feature Name**: domain-algebra
- **Status**: Draft
- **Start Date**: 2026-12-11
- **Related Specification**: [RFC 0001: Ubiquitous Language (UQL)](./0001-ubiquitous-language.md)

---

## Summary

Domain Algebra is a primitive-free algebraic modeling specification for software domains. Every domain type is built exclusively from opaque Atoms, composite Products, named Sums, intrinsically non-empty Collections and Sets, and pure Operations — with zero raw serialization primitives, zero anonymous unions or optionality, and zero transport concerns. Concrete wire formats, storage encodings, and transport protocols attach externally through a separate Representation Binding that imports the Domain Algebra without modifying it. Concrete authoring syntax and tooling live in the [Reference Implementation](../reference-implementation.md).

---

## Motivation

Conventional interface and schema languages bind domain types directly to raw wire primitives (strings, integers, booleans, naked arrays, string-literal discriminators, and transport routes). That coupling produces three recurring defects:

1. **Primitive obsession**: Domain signatures lose semantic distinction when unrelated concepts share raw primitive types, allowing illegal values and argument swaps to compile.
2. **Transport and code-generation leakage**: Synchronous request-response specs, asynchronous event envelopes, persistence layers, and multi-language code generators impose conflicting structural idioms, forcing teams to duplicate core domain concepts across wire contracts.
3. **Implicit absence and unnamed containers**: Empty arrays, nullable fields, and anonymous unions smuggle unmodeled domain states into code instead of naming every valid state explicitly.

Domain Algebra prevents these defects by construction: primitives do not exist in the domain layer, every container is non-empty and encapsulated in a named type, every outcome (including absence) is a named closed Sum, and encodings enter strictly at boundaries via Representation Bindings.

---

## Design Bounds

1. **Zero Primitives in Domain Core**: Raw serialization primitives (strings, integers, booleans, naked arrays, literal discriminators) never appear inside a Domain Algebra; every property references another domain type and every operation maps domain types to a domain type.
2. **Make Illegal States Unrepresentable**: Empty collections, nullable shortcuts, and anonymous unions are forbidden; every valid state carries an explicit domain name.
3. **Unidirectional Boundary Dependency**: A Representation Binding imports a Domain Algebra and attaches encodings externally; the Domain Algebra never imports or knows about transports, storage, or serialization formats.
4. **Ubiquitous Language Alignment**: Every Atom, Product, Sum, Collection, Set, and Operation name belongs to the owning Bounded Context's Vocabulary ([RFC 0001](./0001-ubiquitous-language.md)), excluding programming jargon and transport suffixes.

---

## Core Constructs

| Construct | Properties | Definition |
|---|---|---|
| **Domain Algebra** | Primitive-free | A closed algebraic specification belonging to a Bounded Context and composed exclusively of Atoms, Products, Sums, Collections, Sets, and Operations. |
| **Atom** | Opaque leaf | An indivisible, encapsulated domain type with no exposed primitive representation inside the Domain Algebra. |
| **Product** | Encapsulated composite | A composite domain type whose members are private and typed exclusively as other Domain Algebra types, projected outward only at boundaries via structural folding. |
| **Sum** | Named closed or open union | A named disjoint union composed exclusively of other Domain Algebra types; a closed Sum permits exhaustive case elimination. |
| **Collection** | Non-empty encapsulated multiset | An encapsulated, intrinsically non-empty container (at least one element, duplicates permitted) of a single member Domain Algebra type, distinct from Set. |
| **Set** | Non-empty encapsulated distinct container | An encapsulated, intrinsically non-empty container (at least one element, elements distinct) of a single member Domain Algebra type, distinct in type from Collection. |
| **Operation** | Pure domain morphism | A typed signature taking zero or more Domain Algebra types and returning a Domain Algebra type. |
| **Representation Binding** | External boundary layer | A concrete boundary specification that imports a Domain Algebra without modifying it, binds primitive encodings strictly to Atoms, and projects external transports, storage schemas, or encapsulated code skeletons. |

---

## Algebraic Rules

1. **Strict Primitive Exclusion**: Referencing any raw primitive (string, integer, boolean, naked array, or literal discriminator) inside a Domain Algebra emits a Diagnostic error.
2. **Zero Anonymous Unions and Zero Generic Optionality**: Every closed Sum — including presence or absence outcomes — is bound to a named domain type. Anonymous unions, nullable markers, and generic optional wrappers emit a Diagnostic error.
3. **Intrinsically Non-Empty Containers**: Every Collection and Set holds at least one element by definition. An empty state is never represented by an empty container; instead, it appears as an explicit named variant in a closed Sum.
4. **Named Container Encapsulation**: Both Collection (duplicates permitted) and Set (elements distinct, distinct in type from Collection so transforms from Collection to Set are statically typed) never appear unencapsulated in Operations, Sums, or nested containers. Every Collection or Set is encapsulated inside a named container Y — either as a dedicated named type wrapping the container or as an encapsulated member of a named composite Product holding the container alongside sibling domain properties — and only Y appears forward in Operations and Sums.
5. **Ordering as an Operation**: Sorting and ordering are behaviors expressed via Operations, not structural container primitives.
6. **Stream Exclusion**: Unbounded open sequences (such as streams, pages, or batches) belong strictly to Representation Bindings and emit a Diagnostic error inside a Domain Algebra unless the Bounded Context models stream management itself, in which case the stream is likewise encapsulated inside a named container.

---

## Illustrative Example (Domain-Independent)

A Library Bounded Context defines its Domain Algebra with zero primitives:

- **Atoms**: LoanId, MemberId, BookId, DueDate, CalendarDate, FineAmount.
- **Set**: BorrowedBooks as a named Set over BookId (intrinsically non-empty, elements distinct).
- **Products and Closed Sum**: Loan (composed of LoanId, MemberId, DueDate, and BorrowedBooks), CurrentLoan (within the due date), OverdueLoan (past the due date, carrying FineAmount), and LoanStanding (closed union of CurrentLoan and OverdueLoan).
- **Composite Container**: WorkOrder encapsulating a Collection of Job alongside Schedule, with only WorkOrder exposed in Operations.
- **Operation**: assessStanding mapping (Loan, CalendarDate) to the named closed Sum LoanStanding (CurrentLoan or OverdueLoan).

A separate Representation Binding imports Library without modifying it, binds each Atom to a concrete encoding (such as a UUID string, calendar date, or decimal amount), and projects synchronous request-response contracts, asynchronous event contracts, and encapsulated domain code from the single Domain Algebra.

---

## Open Specification Questions

1. **Key and Variant Uniqueness**: Whole-element uniqueness is captured by Set (distinct from Collection), while ordering belongs to Operations; how is key-based or per-variant uniqueness (such as at most one element per Sum variant) expressed cleanly via Set equality or Statements?
2. **Cross-Context Atom Identity**: When one Domain Algebra references an Atom owned by a sibling Bounded Context (such as an external identifier), does it import the Atom directly or declare a local opaque Atom mapped in a Context Map?
3. **Fold and Boundary Projection Semantics**: What minimal elimination contract guarantees exhaustive handling of closed Sums and encapsulated Products across target implementation languages?

---

## Related Documents

- [RFC 0001: Ubiquitous Language (UQL)](./0001-ubiquitous-language.md) — Bounded Contexts, Vocabularies, Ordered References, Models, Lifecycles, and Statements.
- [Reference Implementation](../reference-implementation.md) — Concrete authoring profile, linter enforcement, and transport projection stack.
