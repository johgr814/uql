// SSOT: Shared Eligibility trait across Policy, Product, and Price Domain Logic.
// Zero properties, zero primitives, zero property-level IDs.

import type { Specification } from "./vehicle.ts";

export interface Eligible {}
export interface NotEligible {}

/** Closed Enumeration of EligibilityOutcome. */
export type EligibilityOutcome = Eligible | NotEligible;

export interface Eligibility {
  evaluate(specification: Specification): EligibilityOutcome;
}

/** Trait shared by Domain Objects that carry Eligibility (Policy, Product, Price). */
export interface EligibilitySubject {
  eligibility(): Eligibility;
}
