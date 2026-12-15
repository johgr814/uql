// SSOT: APIM Gateway service interface aggregating published Domain Service APIs.
// Any API extended here is exposed through the APIM Gateway.

import type { OrderService } from "./order-service.ts";

export interface ApimGateway extends OrderService {}
