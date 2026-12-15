// SSOT: Price Domain Logic (Sales / Price Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Defines its own FeatureCodeExpressions independently of Policy/Product.

import type { FeatureCodeExpressions } from "./eligibility.ts";
import type { Product } from "./product.ts";

export interface Price {
  product(): Product;
  define(): FeatureCodeExpressions;
}
