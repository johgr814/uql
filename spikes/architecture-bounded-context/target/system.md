---
uql: 0.4.0
sha256: 81fd42da5fb7fd73328936164b6762a2c0bf8676abf8283d59eef3a9e1f12218
references:
  - Enterprise: ./enterprise.md
  - Policy Logic: ./domains/policy.ts
  - Policy Service Operations: ./services/policy-service.ts
  - Contract Logic: ./domains/contract.ts
  - Order Logic: ./domains/order.ts
  - Order Service Operations: ./services/order-service.ts
  - APIM Gateway API: ./services/apim-gateway.ts
  - TODB Boundary: ./services/todb.ts
  - Product Logic: ./domains/product.ts
  - Price Logic: ./domains/price.ts
  - Price Service Operations: ./services/price-service.ts
  - Customer Logic: ./domains/customer.ts
  - Vehicle Logic: ./domains/vehicle.ts
  - Dealer Logic: ./domains/dealer.ts
  - Maintenance Logic: ./domains/maintenance.ts
---

# [Target Architecture]: [System Architecture]

This document serves as the Single Source of Truth for the target [System Architecture] topology. It realizes [Enterprise], binds [Services][Service] to [Domain Logics][Domain Logic] and service operations, and omits wire payloads and [Transitional Systems][Transitional System].

## [Services][Service]

- [APIM Gateway] exposes published [Domain Tier] [REST API] operations defined in [APIM Gateway API].
- [Policy Service] realizes [Domain Tier], owns [Policy Logic], and implements [Policy Service Operations].
- [Product Service] realizes [Domain Tier] and owns [Product Logic].
- [Pricing Service] realizes [Domain Tier], owns [Price Logic], and implements [Price Service Operations].
- [Order Service] realizes [Domain Tier], owns [Order Logic], and implements [Order Service Operations].
- [Contract Service] realizes [Domain Tier] and owns [Contract Logic].

## [Solutions][Solution]

- [Policy Configuration Tool] realizes [Solution Tier].
- [Self-Service Portal] realizes [Solution Tier].
- [Contract Management] realizes [Solution Tier].

## [Channels][Channel]

- [Policy State Channel] realizes [Data Mesh Tier] and carries [State] for [Policy Logic].
- [Maintenance Item State Channel] realizes [Data Mesh Tier] and carries [State] for `MaintenanceItem` types in [Maintenance Logic].
- [Product State Channel] realizes [Data Mesh Tier] and carries [State] for [Product Logic].
- [Price State Channel] realizes [Data Mesh Tier] and carries [State] for [Price Logic].
- [Customer State Channel] realizes [Data Mesh Tier] and carries [State] for [Customer Logic].
- [Vehicle State Channel] realizes [Data Mesh Tier] and carries [State] for [Vehicle Logic].
- [Dealer State Channel] realizes [Data Mesh Tier] and carries [State] for [Dealer Logic].
- [Order Event Channel] realizes [Data Mesh Tier] and carries [Event] records for [Order Logic].
- [Contract Event Channel] realizes [Data Mesh Tier] and carries [Event] records for [Contract Logic].

## Directed [Flows][Flow]

- [Policy Configuration Tool] invokes [Policy Service] through [Policy Service Operations] over a [REST API].
- [Policy Service] publishes to [Policy State Channel].
- [Product Service] consumes [Policy State Channel] and [Maintenance Item State Channel] and publishes to [Product State Channel], aligning those dependencies with [Product Logic] (`PolicyProduct`, `MaintenanceItemProduct`, `RemoteServiceProduct`, `BundleProduct`).
- [Pricing Service] consumes [Product State Channel] and publishes to [Price State Channel].
- [Self-Service Portal] consumes [Product State Channel] and [Price State Channel] and invokes [Order Service] through [APIM Gateway] over a [REST API].
- [Order Service] consumes [Customer State Channel], [Dealer State Channel], [Vehicle State Channel], [Product State Channel], and [Price State Channel], exposes `OrderService.create(Order)` through [APIM Gateway], runs internal `ScheduledJob` `OrderMonitoring` polling [TODB] through [TODB Boundary] for the `Specification` of every `UnbuiltVehicle` and invoking `product.featureCodeExpression().apply(specification)`, and publishes [Order Logic] transitions and eligibility events to [Order Event Channel], aligning those dependencies with [Order Logic] binding `Customer`, `Dealer`, `Vehicle`, `Product`, and `Price`.
- [Contract Service] consumes [Policy State Channel], [Customer State Channel], [Vehicle State Channel], and [Order Event Channel], and publishes to [Contract Event Channel], aligning those dependencies with [Contract Logic] binding `Policy`, `Customer`, and `Vehicle`.
- [Contract Management] invokes [Contract Service] through a [REST API] and consumes [Policy State Channel] and [Contract Event Channel].

## Glossary

### APIM Gateway

A gateway [Service] that publishes selected [Domain Tier] [REST API] interfaces (defined in [APIM Gateway API]) to [Solutions][Solution] and [Clients][Client].

### Contract Event Channel

A [Channel] in [Data Mesh Tier] that distributes [Contract Logic] transitions as [Event] records.

### Contract Management

A [Solution] in [Solution Tier] through which a [Client] manages contracts.

### Contract Service

A [Service] in [Domain Tier] that owns [Contract Logic], exposes a [REST API], consumes [Policy State Channel], [Customer State Channel], [Vehicle State Channel], and [Order Event Channel], and publishes to [Contract Event Channel].

### Customer State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Customer Logic] snapshots as [State].

### Dealer State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Dealer Logic] snapshots as [State].

### Maintenance Item State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes `MaintenanceItem` types from [Maintenance Logic] as [State].

### Order Event Channel

A [Channel] in [Data Mesh Tier] that distributes [Order Logic] transitions as [Event] records.

### Order Service

A [Service] in [Domain Tier] that owns [Order Logic], implements [Order Service Operations], exposes a [REST API], polls [TODB] for `UnbuiltVehicle` `Specification`, and publishes to [Order Event Channel].

### Policy Configuration Tool

A [Solution] in [Solution Tier] through which a [Client] configures policies.

### Policy Service

A [Service] in [Domain Tier] that owns [Policy Logic], implements [Policy Service Operations], exposes a [REST API], and publishes to [Policy State Channel].

### Policy State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Policy Logic] snapshots as [State].

### Price State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Price Logic] snapshots as [State].

### Pricing Service

A [Service] in [Domain Tier] that owns [Price Logic], implements [Price Service Operations], consumes [Product State Channel], and publishes to [Price State Channel].

### Product Service

A [Service] in [Domain Tier] that owns [Product Logic], consumes [Policy State Channel] and [Maintenance Item State Channel], and publishes to [Product State Channel].

### Product State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Product Logic] snapshots as [State].

### Self-Service Portal

A [Solution] in [Solution Tier] through which a [Client] places orders via [Order Service].

### TODB

Truck Order Database — an external [Third-Party Service] encapsulated behind [Order Service] and polled through [TODB Boundary] for `UnbuiltVehicle` `Specification`.

### Vehicle State Channel

A [Channel] in [Data Mesh Tier] that retains and distributes [Vehicle Logic] snapshots as [State].

[Target Architecture]: ../vocabulary.md#target-architecture
[System Architecture]: ../vocabulary.md#system-architecture
[Enterprise]: ./enterprise.md
[Service]: ../vocabulary.md#service
[Domain Logic]: ../vocabulary.md#domain-logic
[Transitional System]: ../vocabulary.md#transitional-system
[APIM Gateway]: #apim-gateway
[Domain Tier]: ./enterprise.md#domain-tier
[REST API]: ./enterprise.md#rest-api
[APIM Gateway API]: ./services/apim-gateway.ts
[Policy Service]: #policy-service
[Policy Logic]: ./domains/policy.ts
[Policy Service Operations]: ./services/policy-service.ts
[Product Service]: #product-service
[Product Logic]: ./domains/product.ts
[Pricing Service]: #pricing-service
[Price Logic]: ./domains/price.ts
[Price Service Operations]: ./services/price-service.ts
[Order Service]: #order-service
[Order Logic]: ./domains/order.ts
[Order Service Operations]: ./services/order-service.ts
[TODB]: #todb
[TODB Boundary]: ./services/todb.ts
[Third-Party Service]: ./enterprise.md#third-party-service
[Contract Service]: #contract-service
[Contract Logic]: ./domains/contract.ts
[Solution]: ../vocabulary.md#solution
[Policy Configuration Tool]: #policy-configuration-tool
[Solution Tier]: ./enterprise.md#solution-tier
[Self-Service Portal]: #self-service-portal
[Contract Management]: #contract-management
[Channel]: ../vocabulary.md#channel
[Policy State Channel]: #policy-state-channel
[Data Mesh Tier]: ./enterprise.md#data-mesh-tier
[State]: ../vocabulary.md#state
[Maintenance Item State Channel]: #maintenance-item-state-channel
[Maintenance Logic]: ./domains/maintenance.ts
[Product State Channel]: #product-state-channel
[Price State Channel]: #price-state-channel
[Customer State Channel]: #customer-state-channel
[Customer Logic]: ./domains/customer.ts
[Vehicle State Channel]: #vehicle-state-channel
[Vehicle Logic]: ./domains/vehicle.ts
[Dealer State Channel]: #dealer-state-channel
[Dealer Logic]: ./domains/dealer.ts
[Order Event Channel]: #order-event-channel
[Event]: ../vocabulary.md#event
[Contract Event Channel]: #contract-event-channel
[Flow]: ../vocabulary.md#flow
[Client]: ../vocabulary.md#client
