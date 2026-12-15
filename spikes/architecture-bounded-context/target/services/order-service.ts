// SSOT: Target Order Service operations over Order Domain Logic.
// Separate from the Domain Object model; iterates every OrderItem in Order and returns only Domain Objects.

import type { Order, OrderIneligibilities } from "../domains/order.ts";
import type { UnbuiltVehicle } from "../domains/vehicle.ts";

export interface OrderRemainsEligible {}

/** Closed Sum replacing void/empty-list outcomes when iterating Order.items(). */
export type MonitoringOutcome = OrderRemainsEligible | OrderIneligibilities;

export interface OrderService {
  monitor(order: Order, vehicle: UnbuiltVehicle): MonitoringOutcome;
}
