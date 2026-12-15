// SSOT: External Truck Order Database (TODB) boundary polled by Order Service.
// Zero properties, zero primitives, zero property-level IDs.

import type { Specification, UnbuiltVehicle } from "../domains/vehicle.ts";

/** External service polled by OrderService for the current Specification of an UnbuiltVehicle. */
export interface TruckOrderDatabase {
  specification(vehicle: UnbuiltVehicle): Specification;
}
