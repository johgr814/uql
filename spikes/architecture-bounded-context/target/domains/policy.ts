// SSOT: Target Policy Domain Logic (Domain Object Model).
// Zero properties, zero primitives, zero property-level IDs.

import type { Eligibility, FeatureCodeExpression } from "./eligibility.ts";

export interface Coverage {}

export interface Policy {
  eligibility(): Eligibility;
  coverage(): Coverage;
  refine(eligibility: Eligibility): FeatureCodeExpression;
}
