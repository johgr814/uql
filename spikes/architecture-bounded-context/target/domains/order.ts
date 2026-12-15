// SSOT: Target Order Domain Logic (Sales / Order Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Pure relationship binding Customer, Dealer, and OrderItems (each binding Vehicle, Product, Price, Markup),
// with Transaction as its own Domain Object, plus per-OrderItem eligibility monitoring events.

import type { Collection } from "./logic.ts";
import type { Customer } from "./customer.ts";
import type { Dealer } from "./dealer.ts";
import type { Specification, UnbuiltVehicle, Vehicle } from "./vehicle.ts";
import type { Product } from "./product.ts";
import type { Price } from "./price.ts";

/** Open Enumeration of Transaction Domain Objects (e.g., Wholesale, DirectAgency). */
export interface Transaction {}
export interface Wholesale extends Transaction {}
export interface DirectAgency extends Transaction {}

export interface DealerMarkup {}
export interface NoDealerMarkup {}

/** Closed Sum replacing nullable dealerMarkup on OrderItem. */
export type Markup = DealerMarkup | NoDealerMarkup;

export interface OrderItemEligible {}

export interface ProductNoLongerEligible {
  item(): OrderItem;
  product(): Product;
  vehicle(): UnbuiltVehicle;
}

export interface PriceNoLongerEligible {
  item(): OrderItem;
  price(): Price;
  vehicle(): UnbuiltVehicle;
}

/** Closed Sum of eligibility events emitted for an OrderItem. */
export type OrderEligibilityEvent = ProductNoLongerEligible | PriceNoLongerEligible;

/** Named, intrinsically non-empty collection of eligibility events across one or more OrderItems. */
export interface OrderIneligibilities extends Collection<OrderEligibilityEvent> {}

/** Closed Sum of evaluating one OrderItem against an UnbuiltVehicle specification. */
export type OrderItemEligibility = OrderItemEligible | OrderIneligibilities;

export interface OrderItem {
  vehicle(): Vehicle;
  product(): Product;
  price(): Price;
  markup(): Markup;
  evaluate(specification: Specification): OrderItemEligibility;
}

/** Named, intrinsically non-empty container of OrderItem Domain Objects. */
export interface OrderItems extends Collection<OrderItem> {}

export interface Order {
  customer(): Customer;
  dealer(): Dealer;
  items(): OrderItems;
  transaction(): Transaction;
}

/** Named, intrinsically non-empty container of Order Domain Objects. */
export interface Orders extends Collection<Order> {}
