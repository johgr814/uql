// SSOT: Target Policy Domain Logic (Domain Object Model).
// Zero properties, zero primitives, zero property-level IDs.

import type { Set } from "./logic.ts";
import type { Eligibility, FeatureCodeExpression } from "./eligibility.ts";

export interface Coverage {}

export interface Term {}

/** Named, intrinsically non-empty distinct container of Term Domain Objects (already pinned in Contract schemas). */
export interface Terms extends Set<Term> {}

export interface Policy {
  eligibility(): Eligibility;
  coverage(): Coverage;
  terms(): Terms;
  refine(eligibility: Eligibility): FeatureCodeExpression;
}
