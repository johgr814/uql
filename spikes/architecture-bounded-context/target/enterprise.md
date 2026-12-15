---
uql: 0.4.0
sha256: 7248133ba2a4e3eb46f8dc284982fe9bb765f6e1589ff07c6a6e46eec4e76177
references:
  - Vocabulary: ../vocabulary.md
---

# [Target Architecture]: [Enterprise Architecture]

This document serves as the Single Source of Truth for the target [Enterprise Architecture]. It excludes [Transitional Systems][Transitional System], which live in the [Current View].

## [Horizons][Horizon]

- [Tactical Horizon]: scope for initiatives with a lifespan bound to one delivery.
- [Strategic Horizon]: scope for enterprise capabilities that endure across initiatives.
- [Business Facts Horizon]: scope for domain [State] and [Event] records governed as data products.

## [Tiers][Tier]

### [Solution Tier]

[Solution Tier] belongs to [Tactical Horizon]. It hosts [Solutions][Solution] that serve [Clients][Client] through [User Interface] and [External API] [Contracts][Contract].

### [Domain Tier]

[Domain Tier] belongs to [Strategic Horizon]. It hosts [Services][Service] and [Third-Party Services][Third-Party Service] that encapsulate domain logic behind [REST API] [Contracts][Contract].

### [Data Mesh Tier]

[Data Mesh Tier] belongs to [Business Facts Horizon]. It hosts [Channels][Channel] that distribute [State] and [Event] [Contracts][Contract] across [Services][Service] and [Solutions][Solution].

## Target [Flows][Flow]

- Every [Client] interacts with a [Solution] in [Solution Tier] through a [User Interface] or an [External API].
- Every [Solution] invokes a [Service] in [Domain Tier] through a [REST API].
- Every [Solution] consumes a [Channel] in [Data Mesh Tier] through a [State] or an [Event] [Contract].
- Every [Service] in [Domain Tier] publishes to and consumes from a [Channel] in [Data Mesh Tier] through a [State] or an [Event] [Contract].
- Every [Service] in [Domain Tier] encapsulates any [Third-Party Service] behind a [Domain Tier] [Contract].

## Governance [Rules][Rule]

- **Solution Isolation**: No [Solution] depends on a [Solution] directly or transitively.
- **Service Realization**: Every [Service] realizes at least one [Component] in [Domain Tier].
- **Solution Realization**: Every [Solution] realizes at least one [Component] in [Solution Tier].
- **Encapsulated Third-Party Access**: No [Solution] invokes a [Third-Party Service] without a [Service] in [Domain Tier].
- **Curated Legacy Access**: No [Service] or [Solution] reads a [Transitional System] without a [Channel] in [Data Mesh Tier].

## Glossary

### Business Facts Horizon

A [Horizon] for [State] and [Event] records that [Data Mesh Tier] retains and distributes.

### Data Mesh Tier

A [Tier] in [Business Facts Horizon] that hosts [Channels][Channel] carrying [State] and [Event] [Contracts][Contract].

### Domain Tier

A [Tier] in [Strategic Horizon] that hosts [Services][Service] and encapsulates [Third-Party Services][Third-Party Service].

### External API

A [Contract] that a [Solution] exposes to a [Client].

### REST API

A [Contract] that a [Service] in [Domain Tier] exposes over HTTP.

### Solution Tier

A [Tier] in [Tactical Horizon] that hosts [Solutions][Solution] serving [Clients][Client].

### Strategic Horizon

A [Horizon] for capabilities that serve the enterprise across initiatives.

### Tactical Horizon

A [Horizon] for [Solutions][Solution] bound to one initiative that stay isolated from one another.

### Third-Party Service

Forms: Third-Party Service, Third-Party Services

A vendor [Component] that a [Service] in [Domain Tier] encapsulates behind a [Contract].

### User Interface

A [Contract] through which a [Client] operates a [Solution].

[Target Architecture]: ../vocabulary.md#target-architecture
[Enterprise Architecture]: ../vocabulary.md#enterprise-architecture
[Transitional System]: ../vocabulary.md#transitional-system
[Current View]: ../vocabulary.md#current-view
[Horizon]: ../vocabulary.md#horizon
[Tactical Horizon]: #tactical-horizon
[Strategic Horizon]: #strategic-horizon
[Business Facts Horizon]: #business-facts-horizon
[State]: ../vocabulary.md#state
[Event]: ../vocabulary.md#event
[Tier]: ../vocabulary.md#tier
[Solution Tier]: #solution-tier
[Solution]: ../vocabulary.md#solution
[Client]: ../vocabulary.md#client
[User Interface]: #user-interface
[External API]: #external-api
[Contract]: ../vocabulary.md#contract
[Domain Tier]: #domain-tier
[Service]: ../vocabulary.md#service
[Third-Party Service]: #third-party-service
[REST API]: #rest-api
[Data Mesh Tier]: #data-mesh-tier
[Channel]: ../vocabulary.md#channel
[Flow]: ../vocabulary.md#flow
[Rule]: ../vocabulary.md#rule
[Component]: ../vocabulary.md#component
