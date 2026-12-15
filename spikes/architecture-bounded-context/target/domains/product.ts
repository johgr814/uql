// SSOT: Product Domain Logic (Sales / Product Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.
// Product is a Sum of PolicyProduct, MaintenanceItemProduct, RemoteServiceProduct, and BundleProduct.

import type { Collection } from "./logic.ts";
import type { FeatureCodeExpression } from "./eligibility.ts";
import type { Policy } from "./policy.ts";
import type { MaintenanceItems } from "./maintenance.ts";
import type { RemoteServices } from "./remote-service.ts";

export interface PolicyProduct {
  policy(): Policy;
  featureCodeExpression(): FeatureCodeExpression;
}

export interface MaintenanceItemProduct {
  maintenanceItems(): MaintenanceItems;
}

export interface RemoteServiceProduct {
  remoteServices(): RemoteServices;
}

/** Named, intrinsically non-empty container of bundled Product Domain Objects. */
export interface BundledProducts extends Collection<Product> {}

export interface BundleProduct {
  products(): BundledProducts;
}

/** Closed Sum of Product kinds: PolicyProduct, MaintenanceItemProduct, RemoteServiceProduct, or BundleProduct. */
export type Product =
  | PolicyProduct
  | MaintenanceItemProduct
  | RemoteServiceProduct
  | BundleProduct;
