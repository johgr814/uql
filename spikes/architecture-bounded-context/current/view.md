---
uql: 0.4.0
sha256: 967d7b1c7e43207324fce8bd3f38f74d48f0f4448f2a179828226ee8970f0f40
references:
  - Target System: ../target/system.md
  - Policy REST Contract: https://schema-portal.international.com/raw/domains/policy/api/v1/Policy.yaml
  - Policy State Contract: https://schema-portal.international.com/raw/domains/policy/state/v1/Policy.json
  - Policy Service Repository: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Policy
  - Product REST Contract: https://schema-portal.international.com/raw/domains/sales/product/api/v1/Product.yaml
  - Product State Contract: https://schema-portal.international.com/raw/domains/sales/product/state/v1/Product.json
  - Product Service Repository: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Product
  - Price State Contract: https://schema-portal.international.com/raw/domains/sales/price/state/v1/Price.json
  - Pricing Service Repository: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Pricing
  - Order REST Contract: https://schema-portal.international.com/raw/domains/sales/order/api/v1/Order.yaml
  - Order Event Contract: https://schema-portal.international.com/raw/domains/sales/order/event/v2/Order.json
  - Order Service Repository: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Order
  - Contract REST Contract: https://schema-portal.international.com/raw/domains/contract/api/v1/Contract.yaml
  - Contract Event Contract: https://schema-portal.international.com/raw/domains/contract/event/v1/Contract.json
  - Contract Service Repository: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Contract
  - Customer State Contract: https://schema-portal.international.com/raw/domains/customer/state/v1/Customer.json
  - Vehicle State Contract: https://schema-portal.international.com/raw/domains/customer/vehicle/state/v1/Vehicle.json
  - Dealer State Contract: https://schema-portal.international.com/raw/domains/dealer/state/v1/Dealer.json
  - Maintenance Logic: ../target/domains/maintenance.ts
  - Maintenance Opportunity State Contract: https://schema-portal.international.com/raw/domains/maintenance/opportunity/state/v1/MaintenanceOpportunity.json
  - Warranty Inbound Event Contract: https://schema-portal.international.com/raw/domains/warranty/inbound/event/v1/Inbound.json
---

# [Current View] and [Realization]

This document serves as the Single Source of Truth for [Existing] systems and schema-pinned [Realizations][Realization] against [Target System]. Any element in [Target Architecture] that lacks a pinned [Contract] or [Existing] entry here remains future direction.

## [Existing] [Services][Service] and Pinned [Contracts][Contract]

- [APIM Gateway] is [Existing] and exposes `OrderService.create(Order)` via [Order REST Contract] (`v1.0.4`).
- [Policy Service] is [Existing] in [Policy Service Repository] and pins [Policy REST Contract] (`v1.0.2`) and [Policy State Contract] (`v1.1.2`) on `public.contract.policies.state.v1` for `Policy`.
- [Product Service] is [Existing] in [Product Service Repository] and pins [Product REST Contract] and [Product State Contract] (`v1.0.2`) on `public.sales.products.state.v1` for `Product`.
- [Pricing Service] is [Existing] in [Pricing Service Repository] and pins [Price State Contract] (`v1.0.2`) on `public.sales.prices.state.v1` for `Price` binding `Product`.
- [Order Service] is [Existing] in [Order Service Repository] and pins [Order REST Contract] (`v1.0.4`) and [Order Event Contract] (`v2.1.2`) on `public.sales.orders.event.v2` for `OrderService.create(Order)`, `Order`, `OrderItem`, `Transaction`, and `Markup`.
- [Contract Service] is [Existing] in [Contract Service Repository] and pins [Contract REST Contract] (`v1.1.3`) and [Contract Event Contract] (`v1.1.2`) on `public.contract.contracts.event.v1` for `Contract` binding `Policy`, `Vehicle`, `Terms`, and `Lifecycle`.
- [Customer State Contract], [Vehicle State Contract] (`v1.0.3`), and [Dealer State Contract] (`v1.0.2`) are [Existing] [State] [Contracts][Contract] for `Customer`, `Vehicle`, and `Dealer`.

## [Existing] [Solutions][Solution]

- [MIRE] is [Existing], owns `MaintenanceItem` and `Interval`, evaluates `Intervals.filter(Specification, OperationalProfile, MaintenanceHistory)` in [Maintenance Logic], consumes [Policy State Contract] on `public.contract.policies.state.v1`, and pins [Maintenance Opportunity State Contract] (`v1.0.2`) on `public.maintenance.opportunities.state.v1`.
- [Plan Optimizer] is an [Existing] sibling system to [MIRE] that evaluates `CurrentIntervals.over(TimeSpan)` to produce `MaintenancePlan` (`Collection<WorkshopVisit>`) in [Maintenance Logic].

## [Existing] [Transitional Systems][Transitional System]

- [Legacy Identity Bridge]: [Policy REST Contract], [Policy State Contract], and [Product State Contract] carry legacy policy numbers until [Legacy Datastore] retires.
- [Legacy Datastore] is [Existing] and emits [Warranty Inbound Event Contract] on `internal.warranty.inbound.event.v1` through [Capture Adapter], which [Policy Service], [Product Service], [Pricing Service], and [Contract Service] consume until retirement.

## Glossary

### Capture Adapter

A [Transitional System] that extracts records from [Legacy Datastore] and publishes [Event] records to `internal.warranty.inbound.event.v1`.

### Legacy Datastore

A [Transitional System] holding legacy warranty and policy records awaiting retirement.

### Legacy Identity Bridge

A transitional link in [Policy REST Contract], [Policy State Contract], and [Product State Contract] that maps `Policy` and `Product` to legacy policy numbers until [Legacy Datastore] retires.

### MIRE

An [Existing] system that owns `MaintenanceItem` and `Interval` and evaluates `Intervals.filter(...)` in [Maintenance Logic], consumes [Policy State Contract], and publishes [Maintenance Opportunity State Contract].

### Plan Optimizer

An [Existing] sibling system to [MIRE] that evaluates `CurrentIntervals.over(TimeSpan)` to produce `MaintenancePlan` in [Maintenance Logic].

[Current View]: ../vocabulary.md#current-view
[Realization]: ../vocabulary.md#realization
[Existing]: ../vocabulary.md#existing
[Target System]: ../target/system.md
[Target Architecture]: ../vocabulary.md#target-architecture
[Contract]: ../vocabulary.md#contract
[Service]: ../vocabulary.md#service
[APIM Gateway]: ../target/system.md#apim-gateway
[Order REST Contract]: https://schema-portal.international.com/raw/domains/sales/order/api/v1/Order.yaml
[Policy Service]: ../target/system.md#policy-service
[Policy Service Repository]: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Policy
[Policy REST Contract]: https://schema-portal.international.com/raw/domains/policy/api/v1/Policy.yaml
[Policy State Contract]: https://schema-portal.international.com/raw/domains/policy/state/v1/Policy.json
[Product Service]: ../target/system.md#product-service
[Product Service Repository]: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Product
[Product REST Contract]: https://schema-portal.international.com/raw/domains/sales/product/api/v1/Product.yaml
[Product State Contract]: https://schema-portal.international.com/raw/domains/sales/product/state/v1/Product.json
[Pricing Service]: ../target/system.md#pricing-service
[Pricing Service Repository]: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Pricing
[Price State Contract]: https://schema-portal.international.com/raw/domains/sales/price/state/v1/Price.json
[Order Service]: ../target/system.md#order-service
[Order Service Repository]: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Order
[Order Event Contract]: https://schema-portal.international.com/raw/domains/sales/order/event/v2/Order.json
[Contract Service]: ../target/system.md#contract-service
[Contract Service Repository]: https://dev.azure.com/NavistarCollection/NavistarProduction/_git/DS-DD-DataIntegration-Contract
[Contract REST Contract]: https://schema-portal.international.com/raw/domains/contract/api/v1/Contract.yaml
[Contract Event Contract]: https://schema-portal.international.com/raw/domains/contract/event/v1/Contract.json
[Customer State Contract]: https://schema-portal.international.com/raw/domains/customer/state/v1/Customer.json
[Vehicle State Contract]: https://schema-portal.international.com/raw/domains/customer/vehicle/state/v1/Vehicle.json
[Dealer State Contract]: https://schema-portal.international.com/raw/domains/dealer/state/v1/Dealer.json
[State]: ../vocabulary.md#state
[Solution]: ../vocabulary.md#solution
[MIRE]: #mire
[Maintenance Logic]: ../target/domains/maintenance.ts
[Maintenance Opportunity State Contract]: https://schema-portal.international.com/raw/domains/maintenance/opportunity/state/v1/MaintenanceOpportunity.json
[Plan Optimizer]: #plan-optimizer
[Transitional System]: ../vocabulary.md#transitional-system
[Legacy Identity Bridge]: #legacy-identity-bridge
[Legacy Datastore]: #legacy-datastore
[Warranty Inbound Event Contract]: https://schema-portal.international.com/raw/domains/warranty/inbound/event/v1/Inbound.json
[Capture Adapter]: #capture-adapter
[Event]: ../vocabulary.md#event
