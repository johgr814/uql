// SSOT: Target Contract Domain Logic (Domain Object Model).
// Zero properties, zero primitives, zero property-level IDs.
// Binds Customer, Vehicle, and Policy, and owns Lifecycle.

import type { Customer } from "./customer.ts";
import type { Vehicle } from "./vehicle.ts";
import type { Policy } from "./policy.ts";

export interface Lifecycle {}

export interface Contract {
  customer(): Customer;
  vehicle(): Vehicle;
  policy(): Policy;
  lifecycle(): Lifecycle;
}
