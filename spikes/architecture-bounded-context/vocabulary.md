---
uql: 0.4.0
sha256: dfc0e7a83cb687752abb8c0e754fdcacc00b4c0e8cee0d77cdeb6b851f1a9744
---

# Architecture Vocabulary

This vocabulary serves as the Single Source of Truth for [Architecture] terminology in this [Bounded Context].

## Glossary

### Architecture

Forms: Architecture, Architectures

A specification of [Tiers][Tier], [Components][Component], [Contracts][Contract], [Flows][Flow], and [Rules][Rule] within a [Bounded Context].

### Bounded Context

Forms: Bounded Context, Bounded Contexts

A scope that owns a vocabulary, a [Domain Logic], or an [Architecture] and resolves references in declaration order.

### Channel

Forms: Channel, Channels

A stream or topic that carries [State] or [Event] [Contracts][Contract] between a publisher and a consumer in a [System Architecture].

### Client

Forms: Client, Clients

An actor outside the enterprise that interacts with a [Solution].

### Component

Forms: Component, Components

A building block within a [Tier] of an [Enterprise Architecture] that a [Service], a [Solution], or a [Channel] realizes.

### Contract

Forms: Contract, Contracts

A boundary specification in a schema repository that governs a [Flow] between [Services][Service], [Solutions][Solution], or [Channels][Channel].

### Current View

A record of every [Existing] [Service], [Solution], pinned [Contract], and [Transitional System], linked to a [Target Architecture] through [Realizations][Realization].

### Domain Logic

Forms: Domain Logic, Domain Logics

A model of [Domain Objects][Domain Object] expressed strictly through interfaces with methods returning [Domain Objects][Domain Object], named sums, collections, and sets — without properties, wire primitives, or transport details.

### Domain Object

Forms: Domain Object, Domain Objects

An immutable type in a [Bounded Context] that stays opaque by default and exposes behavior only through methods returning [Domain Objects][Domain Object] until a separate model binds its properties or wire encodings.

### Enterprise Architecture

An [Architecture] that defines [Horizons][Horizon], [Tiers][Tier], [Component] categories, [Flows][Flow], and [Rules][Rule] for an organization.

### Entity

Forms: Entity, Entities

An immutable [Domain Object] (unless otherwise stated) with identity across [Bounded Contexts][Bounded Context] whose properties stay outside the [Architecture] level until a separate model binds them.

### Event

Forms: Event, Events

A record of a transition in a [Bounded Context] that a [Channel] distributes.

### Existing

A status stating that a [Service], a [Solution], a [Contract], or a [Transitional System] operates in the [Current View] rather than remaining future direction in a [Target Architecture].

### Flow

Forms: Flow, Flows

A direction of communication from a source to a target across a [Tier] or [Component] boundary under a [Contract].

### Horizon

Forms: Horizon, Horizons

A category in an [Enterprise Architecture] that classifies [Tiers][Tier] by lifespan and scope.

### Realization

Forms: Realization, Realizations

A link pinning a [Target Architecture] element to an [Existing] [Contract] schema URI so that element moves from future direction into the [Current View].

### Repository

Forms: Repository, Repositories

A codebase store that holds the implementation of an owned [Service].

### Representation Binding

Forms: Representation Binding, Representation Bindings

A layer outside a [Domain Logic] that attaches wire encodings, protocols, and transport headers to emit a [Contract].

### Rule

Forms: Rule, Rules

A constraint in an [Enterprise Architecture] that governs a [System Architecture] and a [Current View].

### Service

Forms: Service, Services

A deployment unit in a [System Architecture] that owns a [Domain Logic], implements service operations over its [Domain Objects][Domain Object], exposes a [Contract], and realizes a [Component].

### Solution

Forms: Solution, Solutions

An application or workflow tool in a [System Architecture] that serves a [Client], consumes [Services][Service] or [Channels][Channel], and realizes a [Component].

### State

A snapshot of an [Entity] that a [Channel] retains by key.

### System Architecture

An [Architecture] of [Services][Service], [Solutions][Solution], [Channels][Channel], and [Flows][Flow] that realizes an [Enterprise Architecture] and connects to [Domain Logics][Domain Logic] and [Contracts][Contract].

### Target Architecture

An [Enterprise Architecture], [Domain Logics][Domain Logic], and a [System Architecture] that define direction without [Transitional Systems][Transitional System].

### Tier

Forms: Tier, Tiers

A layer in an [Enterprise Architecture] that belongs to a [Horizon] and groups [Components][Component] and [Contracts][Contract].

### Transitional System

Forms: Transitional System, Transitional Systems

A system or bridge in a [Current View] that has no counterpart in a [Target Architecture] and awaits retirement.

[Architecture]: #architecture
[Bounded Context]: #bounded-context
[Tier]: #tier
[Component]: #component
[Contract]: #contract
[Flow]: #flow
[Rule]: #rule
[Domain Logic]: #domain-logic
[State]: #state
[Event]: #event
[System Architecture]: #system-architecture
[Solution]: #solution
[Service]: #service
[Channel]: #channel
[Enterprise Architecture]: #enterprise-architecture
[Transitional System]: #transitional-system
[Target Architecture]: #target-architecture
[Realization]: #realization
[Domain Object]: #domain-object
[Entity]: #entity
[Horizon]: #horizon
[Current View]: #current-view
[Existing]: #existing
[Client]: #client
