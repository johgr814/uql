// SSOT: Maintenance Domain Logic (Maintenance Bounded Context).
// Zero properties, zero primitives, zero property-level IDs.

import type { Collection } from "./logic.ts";
import type { Specification } from "./vehicle.ts";

/** Open Enumeration of MaintenanceItem Domain Objects (e.g., Brakes, OilChange). */
export interface MaintenanceItem {}
export interface Brakes extends MaintenanceItem {}
export interface OilChange extends MaintenanceItem {}

export interface Interval {}

export interface OperationalProfile {}

export interface MaintenanceHistory {}

export interface TimeSpan {}

export interface PlannedDateForVisit {}

/** Named, intrinsically non-empty container of MaintenanceItem Domain Objects. */
export interface MaintenanceItems extends Collection<MaintenanceItem> {}

export interface WorkshopVisit {
  items(): MaintenanceItems;
  plannedDate(): PlannedDateForVisit;
}

/** Named, intrinsically non-empty container of WorkshopVisit Domain Objects produced by Plan Optimizer. */
export interface MaintenancePlan extends Collection<WorkshopVisit> {}

/** Named, intrinsically non-empty container of filtered Interval Domain Objects. */
export interface CurrentIntervals extends Collection<Interval> {
  over(timeSpan: TimeSpan): MaintenancePlan;
}

/** Named, intrinsically non-empty container of Interval Domain Objects. */
export interface Intervals extends Collection<Interval> {
  filter(
    specification: Specification,
    operationalProfile: OperationalProfile,
    maintenanceHistory: MaintenanceHistory,
  ): CurrentIntervals;
}
