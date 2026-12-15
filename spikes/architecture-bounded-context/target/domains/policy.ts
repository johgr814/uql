// SSOT: Target Policy Domain Logic (Domain Object Model).
// Zero properties, zero primitives, zero property-level IDs.

import type { Set } from "./logic.ts";
import type { Eligibility, FeatureCodeExpression } from "./eligibility.ts";

export interface Coverage {}

/** Open Enumeration of Term Domain Objects (already pinned in Contract schemas; Subscription is Target). */
export interface Term {}
export interface Subscription extends Term {}

/** Named, intrinsically non-empty distinct container of Term Domain Objects. */
export interface Terms extends Set<Term> {}

export interface Policy {
  eligibility(): Eligibility;
  coverage(): Coverage;
  terms(): Terms;
  refine(eligibility: Eligibility): FeatureCodeExpression;
}
