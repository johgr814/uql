// SSOT: Vehicle Domain Logic (Customer / Vehicle Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Every Vehicle IS a Specification (Collection<FeatureCode>), identified by VIN (BuiltVehicle) or not (UnbuiltVehicle).

import type { Collection } from "./logic.ts";

export interface FeatureCode {}

/** Named, intrinsically non-empty container of FeatureCode Domain Objects. */
export interface Specification extends Collection<FeatureCode> {}

/** Alias for Specification before VIN identity is assigned. */
export type Asset = Specification;

/** A Vehicle not yet identified by VIN; transforms into BuiltVehicle upon build. */
export interface UnbuiltVehicle extends Specification {}

/** Named, intrinsically non-empty container of UnbuiltVehicle Domain Objects. */
export interface UnbuiltVehicles extends Collection<UnbuiltVehicle> {}

/** A Vehicle identified by VIN. */
export interface BuiltVehicle extends Specification {}

/** Closed Sum: every Vehicle IS a Specification, identified by VIN or not. */
export type Vehicle = UnbuiltVehicle | BuiltVehicle;
