// SSOT: Target Order Service API and internal OrderMonitoring scheduled job.
// Separate from the Domain Object model; takes and returns only Domain Objects.

import type { Order, OrderIneligibilities, Orders } from "../domains/order.ts";
import type { ScheduledJob } from "./scheduled-job.ts";
import type { TruckOrderDatabase } from "./todb.ts";

/** Public service API exposed by Order Service (published through ApimGateway). */
export interface OrderService {
  create(order: Order): Order;
}

export interface OrderRemainsEligible {}

/** Closed Sum replacing void/empty-list outcomes during scheduled monitoring. */
export type MonitoringOutcome = OrderRemainsEligible | OrderIneligibilities;

/**
 * Internal scheduled job inside Order Service (not exposed as a public API).
 * Polls TODB for the Specification of every UnbuiltVehicle across open Orders
 * and invokes product.featureCodeExpression().apply(specification) per OrderItem.
 */
export interface OrderMonitoring extends ScheduledJob {
  monitor(orders: Orders, todb: TruckOrderDatabase): MonitoringOutcome;
}
