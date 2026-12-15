// SSOT: Price Domain Logic (Sales / Price Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.

import type { Collection } from "./logic.ts";
import type { FeatureCodeExpressions } from "./eligibility.ts";
import type { Product } from "./product.ts";

export interface ListPrice {}

export interface DealerPrice {}

/** Open Enumeration of Periodicity Domain Objects (e.g., Weekly, Monthly, Quarterly, Yearly). */
export interface Periodicity {}
export interface Weekly extends Periodicity {}
export interface Monthly extends Periodicity {}
export interface Quarterly extends Periodicity {}
export interface Yearly extends Periodicity {}

export interface Quantity {}

export interface FeatureCodeExpressionsRule {
  expressions(): FeatureCodeExpressions;
}

export interface TogetherWith {
  product(): Product;
}

export interface QuantityRule {
  quantity(): Quantity;
  price(): OneTimePrice;
}

/** Open Sum of PriceRule Domain Objects governing a Price. */
export type PriceRule = FeatureCodeExpressionsRule | TogetherWith | QuantityRule;

/** Named, intrinsically non-empty container of PriceRule Domain Objects. */
export interface PriceRules extends Collection<PriceRule> {}
export interface NoPriceRules {}

/** Closed Sum replacing empty PriceRules arrays. */
export type PricingRules = PriceRules | NoPriceRules;

export interface OneTimePrice {
  product(): Product;
  list(): ListPrice;
  dealer(): DealerPrice;
  rules(): PricingRules;
}

export interface RecurringPrice {
  product(): Product;
  list(): ListPrice;
  dealer(): DealerPrice;
  periodicity(): Periodicity;
  rules(): PricingRules;
}

/** Closed Sum of Price kinds: OneTimePrice or RecurringPrice. */
export type Price = OneTimePrice | RecurringPrice;
