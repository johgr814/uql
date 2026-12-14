# UQL Quick Reference (v0.3.0)

## 1. The Six Normative Statement Forms

| Form | Canonical Present-Tense English | Violation Code |
|---|---|---|
| **1. Taxonomy / Enumeration** | `A is a B.` / `A is a closed (or open) Enumeration of B1, …, Bn.` | `UQL-V02` |
| **2. Disjointness** | `No A is a B.` | `UQL-V01` |
| **3. Existence / Realization** | `Every A R at least one B.` | `UQL-V03` |
| **4. Prohibition (Direct & Transitive)** | `No A R B.` / `No A R B directly or transitively.` / `No A R itself directly or transitively.` | `UQL-V04` (with witness path) |
| **5. Cardinality** | `Every A R at most one B.` / `Every A R exactly one B.` | `UQL-V05` |
| **6. Lifecycle** | `A transitions from S1 to S2 on Event; terminal states permit no outgoing transitions.` | `UQL-V06` |

## 2. Diagnostic Codes

| Code | Name | Meaning |
|---|---|---|
| `UQL-D01` | UnresolvedReference | Broken Reference target or undefined cited label |
| `UQL-D02` | DuplicateReferenceLabel | Two entries in `## References` share a normalized label |
| `UQL-D03` | DuplicateSurfaceForm | Two Concepts in one Vocabulary share a surface form |
| `UQL-D04` | SelfReferencingDefinition | A Concept definition cites its own canonical id |
| `UQL-D05` | CircularDefinition | Mutual definition cycle in a Vocabulary |
| `UQL-D06` | InvalidLifecycleSpec | Transition uses undeclared state or leaves a terminal state |
| `UQL-D07` | InlineCitationLeak | Inline external URL or long verbatim quote outside `## References` |
| `UQL-D08` | DelimiterSuffixHack | `[[Term]]s` suffix hack or unnecessary `[[Term]]` bracket in prose |

## 3. Ordered `## References` Rules

- **Top-to-bottom precedence**: Local Concepts first, then `## References` in declaration order (earlier overrides later).
- **Transitive imports**: Pulling one Bounded Context transitively pulls all of its References (depth-first with visited-URI cycle termination).
- **Bracket-free disambiguation**: Place `[Term]: <uri-1>` above `[Glossary]: <uri-2>`, and add `[Alias term]: <uri-2>` to disambiguate both contexts cleanly in plain prose.

## 4. Before and After Transformation Example

**Before (loose prose):**

```markdown
# Double-entry balance

Accounting is generally the measurement of financial information. Every ledger entry must balance debits and credits ([Luca Pacioli](https://example.org/pacioli-1494)): "a person should not go to sleep at night until the debits equal the credits."

- You should record both [[Debit Account]]s and [[Credit Account]]s on every transfer.
```

**After (UQL):**

```markdown
# Double-entry balance

Every Ledger entry balances its Debit and Credit, as established in Summa de Arithmetica.

- Every Transfer records a Debit Account and a Credit Account.

## References

[Summa de Arithmetica]: https://example.org/pacioli-1494 "Luca Pacioli: A person should not go to sleep at night until the debits equal the credits."
[Glossary]: https://example.org/accounting/glossary.json
```
