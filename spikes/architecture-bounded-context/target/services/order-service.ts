// SSOT: Target Order Service operations over Order Domain Logic.
// Separate from the Domain Object model; takes and returns only Domain Objects.
// Monitors all UnbuiltVehicles by polling TODB for Specification and invoking
// product.featureCodeExpression().apply(specification) and Price rules across every OrderItem.

import type { OrderIneligibilities, Orders } from "../domains/order.ts";
import type { TruckOrderDatabase } from "./todb.ts";

export interface OrderRemainsEligible {}

/** Closed Sum replacing void/empty-list outcomes when monitoring open Orders. */
export type MonitoringOutcome = OrderRemainsEligible | OrderIneligibilities;

export interface OrderService {
  /**
   * Monitors every UnbuiltVehicle across orders by polling todb for its current Specification
   * and evaluating product.featureCodeExpression().apply(specification) and Price rules per OrderItem.
   */
  monitor(orders: Orders, todb: TruckOrderDatabase): MonitoringOutcome;
}
