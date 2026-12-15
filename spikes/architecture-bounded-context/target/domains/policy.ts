// SSOT: Target Policy Domain Logic (Domain Object Model).
// Zero properties, zero primitives, zero property-level IDs.

import type { EligibilitySubject } from "./eligibility.ts";

export interface Coverage {}

export interface Policy extends EligibilitySubject {
  coverage(): Coverage;
}
