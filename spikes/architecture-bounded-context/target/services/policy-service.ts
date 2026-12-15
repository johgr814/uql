// SSOT: Target Policy Service operations over Policy Domain Logic.
// Separate from the Domain Object model; takes and returns only Domain Objects.

import type { Coverage } from "../domains/policy.ts";

export interface PolicyService {
  create(coverage: Coverage): Coverage;
}
