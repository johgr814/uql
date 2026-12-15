// SSOT: Shared Eligibility and FeatureCodeExpression Domain Logic.
// Zero properties, zero primitives, zero property-level IDs.

import type { Collection } from "./logic.ts";
import type { Specification } from "./vehicle.ts";

export interface Eligible {}
export interface NotEligible {}

/** Closed Enumeration of EligibilityOutcome. */
export type EligibilityOutcome = Eligible | NotEligible;

export interface Eligibility {}

export interface FeatureCodeExpression {
  apply(specification: Specification): EligibilityOutcome;
}

/** Named, intrinsically non-empty container of FeatureCodeExpression Domain Objects. */
export interface FeatureCodeExpressions extends Collection<FeatureCodeExpression> {}
