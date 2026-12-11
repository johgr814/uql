# Prose Linting: Vale vs. `remark` on Live Rule Corpus

- **Version**: 0.1.0
- **Related RFC**: [Ubiquitous Language (UQL)](../rfcs/ubiquitous-language.md)
- **Prior Research**: [Prior Art & Trade-Off Analysis](./prior-art-and-tradeoffs.md), [Tracer-Bullet Benchmark Results](./tracer-bullet-results.md)
- **Executable Spike**: [spikes/prose-linters/](../../spikes/prose-linters/)
- **Decision**: **Adopt Vale** for Level 1 prose linting (generated from `Vocabulary`), keeping graph/cycle/context checks in Level 2–3 structural verification.
- **Date**: 2026-12-10

---

## 1. Benchmark Corpus

Both linters were run against a live **367-entry governance corpus** (`agents/rules/*.yaml`, ~90 KB across 8 files):
- `Definitions.yaml` (199 entries), `Rules.yaml` (85), `Principles.yaml` (34), `Rationales.yaml` (22), `Axioms.yaml` (9), `Standards.yaml` (8), `CodingPyramid.yaml` (6), `Values.yaml` (4), plus `skills/pr-review/rules/Definitions.yaml` (199 entries) for cross-context duplication measurement.

---

## 2. Empirical Results

| Metric / Capability | Vale 3.30.0 (Initial) | Vale 3.30.0 (Refined: `scope: ~heading` + `caseSensitive`) | `remark` (CommonMark AST) + Glossary Matcher |
|---|---|---|---|
| **Runtime** | `76.0 ms` (`22.3 ms` YAML→MD + `53.8 ms` Vale) | **`103.1 ms`** (`23.9 ms` YAML→MD + `79.2 ms` Vale) | **`52.6 ms`** directly on YAML |
| **Bracket-suffix hacks (`[[Term]]s`)** | **91** caught | **91** caught | **91** caught (12.5% of 727 `[[...]]` citations) |
| **Unbracketed multi-word terms** | `146` (140 false positives on `## Term` headings) | **5 real hits**, **0 heading false positives**, **0 lowercase `should not` false positives** | **6 real hits** (including 2 lowercase `should not` before case-sensitivity split) |
| **Vague hedges (`often`, etc.)** | **3 real hits** (`Axioms`, `Definitions`, `Rationales`) | **3 real hits** | Not built-in |
| **Modals in `Axioms`/`Principles` & URLs outside `Rationales`** | `0` (clean) | `0` (clean) | `0` (clean) |
| **Glossary graph & cross-context checks** | Out of scope for a prose linter | Out of scope (delegated to Level 2–3) | Caught **4 duplicate singular/plural entries**, **4 self-refs**, **17 mutual definition cycles**, **199/199 duplicated definitions** in `pr-review` |

---

## 3. Concrete Issues Surfaced in the Live Corpus

1. **Duplicate singular/plural glossary entries** caused by exact-string `[[Id]]` regex validation:
   - `Domain object` & `Domain objects`
   - `Illegal state` & `Illegal states`
   - `Developer` & `Developers`
   - `User` & `Users`
2. **91 bracket-suffix workarounds** (`[[Rule]]s`, `[[Invariant]]s`, `[[Illegal state]]s`, `[[System Failed State]]s`, `[[Change]]s`, `[[Test]]s`, `[[Type]]s`).
3. **100% glossary duplication across Bounded Contexts**: `skills/pr-review/rules/Definitions.yaml` duplicates all **199 / 199** entries from root `rules/Definitions.yaml` verbatim.
4. **Unbracketed defined terms in prose**: `demonstrable standard` (`Definitions`), `No Code`, `Test Pyramid`, `illegal states`, `Feature Toggles` (`Rationales`).
5. **Case-sensitivity requirement empirically proven**: all-caps RFC 2119 markers (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) **must** be matched case-sensitively (`ignorecase: false`); otherwise ordinary English `"should not"` inside a Rationale triggers false positives.
6. **Definition graph cycles**: 4 self-referencing definitions (`Id`, `Developer`, `Manual test`, `Evidence`) and 17 mutual 2-node cycles (e.g., `Component <-> Module`, `Component <-> Interface`, `Function <-> Return value`, `Bad Code <-> System Decay`).
7. **Editorial hedges**: 3 occurrences of `"often"` weakening falsifiability in `Axioms.yaml`, `Definitions.yaml`, and `Rationales.yaml`.

---

## 4. Decision & Rationale: Why Vale

Adopting **Vale** for Level 1 prose linting obeys *Reuse Before Invention* ("No new code where an external tool or service meets the need") and cleanly separates editorial/lexical linting from model verification:

- **Off-the-shelf prose engine**: single binary, native Markdown/HTML/code-span awareness, built-in style/hedging/substitution/existence checks, CI exit codes, and IDE/LSP integration without maintaining a custom prose linter.
- **Generated from Single Source of Truth**: Vale style rules (`UQL.*`) are generated directly from the Bounded Context's `Vocabulary` (`id`, `forms`, `caseSensitive`, forbidden synonyms) and level-specific rules (`Axiom`/`Principle` declarative checks, `Rationale` citation scope).
- **Heading & casing hygiene solved cleanly**: `scope: ~heading` eliminates heading false positives (146 → 5), and splitting `caseSensitive: true` terms (RFC 2119 markers, acronyms) into an `ignorecase: false` rule eliminates lowercase false matches.
- **Clean boundary with Level 2–3**: Vale handles **prose** (both standalone `.md` files and projected YAML prose fields). Glossary cycles, duplicate singular/plural forms, Bounded Context imports, cross-entity references, and transitive graph constraints stay in the **Level 2–3 structural/graph verifier** (`JSON Schema 2020-12` + `JSON-LD`/`SHACL` + `Datalog`).
