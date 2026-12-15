---
uql: 0.4.0
sha256: 3ec5a86f586233310094f1b17d6d3bb5a236937a759ddb4544b00ec487838980
references:
  - Target System: ../target/system.md
  - Policy REST Contract: https://schema-portal.international.com/raw/domains/policy/api/v1/Policy.yaml
  - Policy State Contract: https://schema-portal.international.com/raw/domains/policy/state/v1/Policy.json
  - Product REST Contract: https://schema-portal.international.com/raw/domains/sales/product/api/v1/Product.yaml
  - Product State Contract: https://schema-portal.international.com/raw/domains/sales/product/state/v1/Product.json
  - Price State Contract: https://schema-portal.international.com/raw/domains/sales/price/state/v1/Price.json
  - Order REST Contract: https://schema-portal.international.com/raw/domains/sales/order/api/v1/Order.yaml
  - Order Event Contract: https://schema-portal.international.com/raw/domains/sales/order/event/v2/Order.json
  - Contract REST Contract: https://schema-portal.international.com/raw/domains/contract/api/v1/Contract.yaml
  - Contract Event Contract: https://schema-portal.international.com/raw/domains/contract/event/v1/Contract.json
  - Customer State Contract: https://schema-portal.international.com/raw/domains/customer/state/v1/Customer.json
  - Vehicle State Contract: https://schema-portal.international.com/raw/domains/customer/vehicle/state/v1/Vehicle.json
  - Dealer State Contract: https://schema-portal.international.com/raw/domains/dealer/state/v1/Dealer.json
  - Warranty Inbound Event Contract: https://schema-portal.international.com/raw/domains/warranty/inbound/event/v1/Inbound.json
---

# [Current View] and [Realization]

This document serves as the Single Source of Truth for [Current View] facts and [Realization] bindings against [Target System]. Every wire [Contract] lives in the schema repository and enters by reference without payload duplication; realization gaps derive from comparing this [Current View] against [Target Architecture].

## Live [Realizations][Realization]

- [Policy Service] exposes [Policy REST Contract] (`v1.0.2`) and publishes [Policy State Contract] (`v1.1.2`) on `public.contract.policies.state.v1`. Those [Contracts][Contract] establish `Policy` identity without yet realizing `Eligibility`, `Coverage`, or `PolicyService.create(Coverage)`.
- [Product Service] exposes [Product REST Contract] and publishes [Product State Contract] (`v1.0.2`) on `public.sales.products.state.v1`, realizing [Product Logic].
- [Pricing Service] publishes [Price State Contract] (`v1.0.2`) on `public.sales.prices.state.v1`, realizing [Price Logic].
- [Order Service] exposes [Order REST Contract] (`v1.0.4`) and publishes [Order Event Contract] (`v2.1.2`) on `public.sales.orders.event.v2`, partially realizing [Order Logic] (emitting `orderCreated` without yet realizing `UnbuiltVehicle` monitoring via `Policy.refine(Eligibility)` and `FeatureCodeExpression.apply(Specification)` or `ProductNoLongerEligible` and `PriceNoLongerEligible` events).
- [Contract Service] exposes [Contract REST Contract] (`v1.1.3`) and publishes [Contract Event Contract] (`v1.1.2`) on `public.contract.contracts.event.v1`, partially realizing [Contract Logic] (binding `Policy`, `Vehicle`, and `Lifecycle` while `Customer` is not yet bound directly on `Contract`).
- [Customer State Contract], [Vehicle State Contract] (`v1.0.3`), and [Dealer State Contract] (`v1.0.2`) distribute `Customer`, `Vehicle`, and `Dealer` [State].

## [Transitional Systems][Transitional System]

- [Legacy Identity Bridge]: [Policy REST Contract], [Policy State Contract], and [Product State Contract] carry legacy policy numbers until [Legacy Datastore] retires.
- [Legacy Datastore] emits [Warranty Inbound Event Contract] on `internal.warranty.inbound.event.v1` through [Capture Adapter], satisfying Curated Legacy Access while [Policy Service], [Product Service], [Pricing Service], and [Contract Service] consume that [Channel] until retirement.

## Glossary

### Capture Adapter

A [Transitional System] that extracts records from [Legacy Datastore] and publishes [Event] records to `internal.warranty.inbound.event.v1`.

### Legacy Datastore

A [Transitional System] holding legacy warranty and policy records awaiting retirement.

### Legacy Identity Bridge

A transitional link in [Policy REST Contract], [Policy State Contract], and [Product State Contract] that maps `Policy` and `Product` to legacy policy numbers until [Legacy Datastore] retires.

[Current View]: ../vocabulary.md#current-view
[Realization]: ../vocabulary.md#realization
[Target System]: ../target/system.md
[Contract]: ../vocabulary.md#contract
[Target Architecture]: ../vocabulary.md#target-architecture
[Policy Service]: ../target/system.md#policy-service
[Policy REST Contract]: https://schema-portal.international.com/raw/domains/policy/api/v1/Policy.yaml
[Policy State Contract]: https://schema-portal.international.com/raw/domains/policy/state/v1/Policy.json
[Product Service]: ../target/system.md#product-service
[Product REST Contract]: https://schema-portal.international.com/raw/domains/sales/product/api/v1/Product.yaml
[Product State Contract]: https://schema-portal.international.com/raw/domains/sales/product/state/v1/Product.json
[Product Logic]: ../target/domains/product.ts
[Pricing Service]: ../target/system.md#pricing-service
[Price State Contract]: https://schema-portal.international.com/raw/domains/sales/price/state/v1/Price.json
[Price Logic]: ../target/domains/price.ts
[Order Service]: ../target/system.md#order-service
[Order REST Contract]: https://schema-portal.international.com/raw/domains/sales/order/api/v1/Order.yaml
[Order Event Contract]: https://schema-portal.international.com/raw/domains/sales/order/event/v2/Order.json
[Order Logic]: ../target/domains/order.ts
[Contract Service]: ../target/system.md#contract-service
[Contract REST Contract]: https://schema-portal.international.com/raw/domains/contract/api/v1/Contract.yaml
[Contract Event Contract]: https://schema-portal.international.com/raw/domains/contract/event/v1/Contract.json
[Contract Logic]: ../target/domains/contract.ts
[Customer State Contract]: https://schema-portal.international.com/raw/domains/customer/state/v1/Customer.json
[Vehicle State Contract]: https://schema-portal.international.com/raw/domains/customer/vehicle/state/v1/Vehicle.json
[Dealer State Contract]: https://schema-portal.international.com/raw/domains/dealer/state/v1/Dealer.json
[State]: ../vocabulary.md#state
[Transitional System]: ../vocabulary.md#transitional-system
[Legacy Identity Bridge]: #legacy-identity-bridge
[Legacy Datastore]: #legacy-datastore
[Warranty Inbound Event Contract]: https://schema-portal.international.com/raw/domains/warranty/inbound/event/v1/Inbound.json
[Capture Adapter]: #capture-adapter
[Channel]: ../vocabulary.md#channel
[Event]: ../vocabulary.md#event
