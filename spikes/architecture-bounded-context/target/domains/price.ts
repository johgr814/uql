// SSOT: Price Domain Logic (Sales / Price Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Every Price is immutable by default; soft-deletion is expressed through its validity and publish periods.

import type { Collection } from "./logic.ts";
import type { FeatureCodeExpressions } from "./eligibility.ts";
import type { Product } from "./product.ts";

export interface ListPrice {}

export interface DealerPrice {}

export interface ValidityPeriod {}

export interface PublishPeriod {}

export interface PublishDate {}

/** Open Enumeration of Periodicity Domain Objects (e.g., Weekly, Monthly, Quarterly, Yearly). */
export interface Periodicity {}
export interface Weekly extends Periodicity {}
export interface Monthly extends Periodicity {}
export interface Quarterly extends Periodicity {}
export interface Yearly extends Periodicity {}

export interface Quantity {}

/** Open Enumeration of PriceRule Domain Objects governing a Price. */
export interface PriceRule {}

export interface FeatureCodeExpressionsRule extends PriceRule {
  expressions(): FeatureCodeExpressions;
}

export interface TogetherWith extends PriceRule {
  product(): Product;
}

export interface QuantityRule extends PriceRule {
  quantity(): Quantity;
  price(): OneTimePrice;
}

/** Named, intrinsically non-empty container of PriceRule Domain Objects. */
export interface PriceRules extends Collection<PriceRule> {}
export interface NoPriceRules {}

/** Closed Sum replacing empty PriceRules arrays. */
export type PricingRules = PriceRules | NoPriceRules;

export interface OneTimePrice {
  product(): Product;
  list(): ListPrice;
  dealer(): DealerPrice;
  validityPeriod(): ValidityPeriod;
  publishPeriod(): PublishPeriod;
  rules(): PricingRules;
}

export interface RecurringPrice {
  product(): Product;
  list(): ListPrice;
  dealer(): DealerPrice;
  periodicity(): Periodicity;
  validityPeriod(): ValidityPeriod;
  publishPeriod(): PublishPeriod;
  rules(): PricingRules;
}

/** Closed Sum of Price kinds: OneTimePrice or RecurringPrice. */
export type Price = OneTimePrice | RecurringPrice;

/** Named, intrinsically non-empty container of Price Domain Objects. */
export interface Prices extends Collection<Price> {}
