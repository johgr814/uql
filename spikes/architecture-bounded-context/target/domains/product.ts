// SSOT: Product Domain Logic (Sales / Product Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.

import type { EligibilitySubject } from "./eligibility.ts";
import type { Policy } from "./policy.ts";

export interface Product extends EligibilitySubject {
  policy(): Policy;
}
