# Research 0002: Tracer-Bullet Benchmark Results (Options A, B, C & TypeSpec)

- **Related RFC**: [RFC 0001: Ubiquitous Language (`uql`)](../rfcs/0001-ubiquitous-language.md)
- **Prior Research**: [Research 0001: Prior Art & Trade-Off Analysis](./0001-prior-art-and-tradeoffs.md)
- **Executable Spike**: [spikes/0001-option-comparison/](../../spikes/0001-option-comparison/)
- **Date**: 2026-12-10

---

## 1. Benchmark Setup

All candidate stacks were tested live (Node.js `v24.22.0`, Python `3.15.2`) against three real-world slices modeled directly from `thruput-io/agents`, `thruput-io/agents#19`, and `schemas/domains/contract`:

1. **Slice 1 — Bounded Context Imports & Disjointness** ([governance.yaml](../../spikes/0001-option-comparison/data/governance.yaml) + [pr-review.yaml](../../spikes/0001-option-comparison/data/pr-review.yaml))
   - `pr-review` imports `governance` via URI alias `gov` (no glossary copy-paste).
   - `Reviewer subClassOf gov:Developer`, `gov:EndUser subClassOf gov:User`, `Developer disjointWith User`.
   - Negative test: `bob-conflict` typed as `[Reviewer, gov:EndUser]` must trigger a cross-context inferred disjointness violation.
   - Lexical test: prose `"Avoid compatibility branches for environments where the tool does not run."` must resolve inflected terms without `[[Bracket]]es` syntax.
2. **Slice 2 — Metamodel vs. Data Vocabulary, Realization & Transitive Closure** ([architecture-valid.yaml](../../spikes/0001-option-comparison/data/architecture-valid.yaml) + [architecture-broken.yaml](../../spikes/0001-option-comparison/data/architecture-broken.yaml))
   - Company `Horizon` taxonomy (`tactical`, `strategic`, `business-facts`, `already-present`) defined as **context data**, not a hardcoded schema enum.
   - Positive test: valid topology passes with zero violations.
   - Negative tests: (a) 2-hop transitive violation `sol-dealer-portal -> svc-bridge -> sol-claims-app`, (b) orphan realization `svc-orphan -> comp-does-not-exist`, (c) invalid horizon `"imaginary-horizon"`.
3. **Slice 3 — Domain Lifecycle, Cross-Context Identity & Wire Projection** ([contract-domain.yaml](../../spikes/0001-option-comparison/data/contract-domain.yaml) + [sibling-contexts.yaml](../../spikes/0001-option-comparison/data/sibling-contexts.yaml) + [contract.tsp](../../spikes/0001-option-comparison/wire-typespec/contract.tsp))
   - `Contract` references `policy:PolicyId`, `vehicle:Vin`, `dealer:DealerNumber` (valid) and `missingCtx:GhostId` (invalid diagnostic).
   - Valid lifecycle trace (`Pending -> Active -> Suspended -> Active -> Cancelled`) passes; illegal transition (`Cancelled --ContractReinstated--> Active`) triggers a violation.
   - Single `Contract` wire model compiles to **both** OpenAPI 3.1 (REST) and JSON Schema 2020-12 (Kafka events).

---

## 2. Empirical Results Matrix

| Dimension | Option A: `LinkML` 1.12.1 | Option B: `JSON Schema 2020-12` + `Datalog` | Option C: `JSON Schema` + `JSON-LD 1.1` + `SHACL Core` | Wire Sub-Spike: `TypeSpec` 1.19 |
|---|---|---|---|---|
| **Runtime / Footprint** | Python 3.15, **~80+ packages** (Sphinx, SQLAlchemy, openpyxl, antlr4, pyoxigraph, rdflib, pydantic) | Pure Node.js (`ajv`, `yaml`) — ~35-line Datalog engine | Pure Node.js (`jsonld`, `n3`, `rdf-validate-shacl`) | Pure Node.js (`@typespec/*`) |
| **Execution Speed** | `2,515 ms` (4-target compile) | **`11.2 ms`** (all 4 suites) | **`50.5 ms`** (all 4 suites) | `751 ms` CLI (`9 ms` OpenAPI + `6 ms` JSON Schema emit) |
| **Slice 1: Cross-Context Disjointness** | Emits OWL/SHACL; needs external reasoner/SHACL runner | **PASS** — caught `bob-conflict` via `subClassOf+` | **PASS** — caught `bob-conflict` in pure W3C SHACL Core | N/A (wire layer) |
| **Slice 1: Prose Lexical Grounding** | Not built-in | **PASS** — maximal-munch matched `compatibility branches`, `environments` | Not built-in (needs lexical pass) | N/A |
| **Slice 2: 2-Hop Transitive `dependsOn+`** | Not expressible natively; requires hand-written SHACL | **PASS** — caught + **exact witness path** `sol-dealer-portal -> svc-bridge -> sol-claims-app` | **PASS** — caught via 6-line pure W3C `sh:oneOrMorePath` (`focus=sol-dealer-portal, value=sol-claims-app`) | N/A |
| **Slice 2: Broken Realization & Data-Driven Horizon** | Realization `range: Component` generates SHACL; dynamic enums need OAK materialization | **PASS** — caught both cleanly | **PASS** — caught both in pure SHACL Core | N/A |
| **Slice 3: Cross-Context Concept Refs** | Supported via `prefixes:` / `slot_uri`, dropped in JSON Schema output | **PASS** — resolved `policy/vehicle/dealer`, flagged `missingCtx:GhostId` | **PASS** — flagged `MissingReferencedConcept` | Shared types inside TypeSpec imports |
| **Slice 3: Lifecycle Transition Check** | Not built-in | **PASS** — caught `Cancelled --ContractReinstated--> Active [terminal state]` | Requires `sh:SPARQLConstraint` (unsupported by JS `rdf-validate-shacl`; needs `pyshacl`) or reified keys | N/A (wire layer) |
| **Single Model -> OpenAPI 3.1 + JSON Schema 2020-12** | Emitted `uql-arch.schema.json` (242 lines), forced `type: enum: ["DateLimit"]`, weaker REST/Kafka idioms | N/A | N/A | **PASS** — 140-line `contract.tsp` emitted clean OpenAPI 3.1.0 + JSON Schema 2020-12 with zero type duplication |

---

## 3. Concrete Friction Observed (No Hand-Waving)

1. **LinkML (`Option A`) friction**:
   - Heavy Python dependency tree (~80+ transitive packages including Sphinx and SQLAlchemy) conflicts with a lightweight Node/JSON Schema CI toolchain.
   - Emitted 3 `DeprecationWarning`s, 2 `Ambiguous attribute: dependsOn` warnings (due to OWL global property semantics when both `Service` and `Solution` define `dependsOn`), and an `RDFCanonicalizationWarning` fallback from `pyoxigraph` to `rdflib`.
   - Still requires writing custom SHACL shapes or Datalog rules for transitive architectural constraints (`SolutionIsolation`) and lifecycle verification.
2. **JSON-LD + SHACL (`Option C`) friction**:
   - `rdf-validate-shacl` threw `TypeError: this.factory.clownface is not a function` when passed `rdf-ext` v2's factory (fixed by omitting `{ factory: rdf }` so it uses its built-in factory).
   - Pure SHACL Core (`sh:oneOrMorePath`) caught the 2-hop transitive violation cleanly, **but** only reported the endpoints (`focus=sol-dealer-portal, value=sol-claims-app`) rather than the intermediate witness node (`svc-bridge`).
   - Multi-argument behavioral rules (like `(from, event, to)` lifecycle traces) exceed pure SHACL Core and require SHACL-SPARQL (which the JS `rdf-validate-shacl` library does not run).
3. **Datalog (`Option B`) friction**:
   - Fast (`11.2 ms`), expressive, and produced the clearest counterexample traces — **but** its fact schema and rule functions are custom rather than a published W3C standard unless paired with a standard interchange projection.
4. **TypeSpec (`Wire Sub-Spike`) nuances**:
   - Eliminated 100% of duplication between REST OpenAPI 3.1 and Kafka JSON Schema 2020-12 in `15 ms` emit time.
   - Emitted `anyOf` (instead of `oneOf`) for unions and split JSON Schema into multi-file `$ref`s (`Term.json` -> `DateLimit.json`), which pairs cleanly with an existing bundling pipeline but needs a targeted C# `Corvus.JsonSchema` / `NJsonSchema` codegen check before adopting in `schemas/`.

---

## 4. Recommended Direction for RFC 0001 (v0.3)

The spike points cleanly to a **layered, Node-native, zero-RDF-authoring architecture** that combines the best properties of **Option C**, **Option B**, and **TypeSpec** while rejecting Option A's Python/LinkML weight:

1. **Authoring & Structural Contract (`JSON Schema 2020-12` + YAML/JSON)**:
   - Authors write clean YAML/JSON validated by a small, published `uql` metamodel in JSON Schema 2020-12 (`BoundedContext`, `Vocabulary`, `Model`, `Realization`, `Lifecycle`, `Rule`).
   - Domain taxonomies (such as `Horizon`, `ContractStatus`, `Inactivation`) live as context data (`open` / `closed` enumerations), never hardcoded schema enums.
2. **Standard Graph Projection (`JSON-LD 1.1` `@context` → `SHACL Core`)**:
   - Ship a standard JSON-LD `@context` with the `uql` metamodel so any `uql` document is automatically a valid Linked Data graph.
   - Use **W3C SHACL Core** as the standard interchange format for structural, cross-context, disjointness, vocabulary-membership, and transitive graph constraints (`sh:oneOrMorePath`).
3. **Fast Verification & Behavioral Engine (`PTIME Datalog` + Lexical Pass, optional `Alloy`)**:
   - Run a small deterministic JS/TS Datalog engine in CI (~11 ms) for:
     - exact multi-hop counterexample witness paths (`A -> B -> C`),
     - multi-argument lifecycle transition checking,
     - Level 1 maximal-munch lexical grounding over prose fields.
   - Keep **Alloy** as an optional Level 3+ export solely for design-time rule-contradiction and exhaustive state-machine checking (never required in fast everyday PR lint).
4. **Wire Contract Binding (Optional `TypeSpec` Projection)**:
   - For Bounded Contexts publishing REST + Kafka wire contracts (like `schemas/domains/contract`), evaluate **TypeSpec** as the single-source wire projection layer (or verify existing OpenAPI/JSON Schema contracts against the `uql` domain model), keeping codegen quirks isolated from the domain model.
