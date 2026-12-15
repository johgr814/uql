// SSOT: Product Domain Logic (Sales / Product Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Copies FeatureCodeExpression from Policy.

import type { FeatureCodeExpression } from "./eligibility.ts";
import type { Policy } from "./policy.ts";

export interface Product {
  policy(): Policy;
  featureCodeExpression(): FeatureCodeExpression;
}
