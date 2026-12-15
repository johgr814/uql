// SSOT: Remote Service Domain Logic.
// Zero properties, zero primitives, zero property-level IDs.

import type { Collection } from "./logic.ts";

/** Open Enumeration of RemoteService Domain Objects (e.g., LockDoors, UnlockDoors). */
export interface RemoteService {}
export interface LockDoors extends RemoteService {}
export interface UnlockDoors extends RemoteService {}

/** Named, intrinsically non-empty container of RemoteService Domain Objects. */
export interface RemoteServices extends Collection<RemoteService> {}
