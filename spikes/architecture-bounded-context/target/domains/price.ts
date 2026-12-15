// SSOT: Price Domain Logic (Sales / Price Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.

import type { EligibilitySubject } from "./eligibility.ts";
import type { Product } from "./product.ts";

export interface Price extends EligibilitySubject {
  product(): Product;
}
