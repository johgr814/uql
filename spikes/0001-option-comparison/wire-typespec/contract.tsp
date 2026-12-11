import "@typespec/http";
import "@typespec/json-schema";

using TypeSpec.Http;
using TypeSpec.JsonSchema;

/**
 * Single domain source of truth for the Contract Bounded Context.
 * Emits BOTH OpenAPI 3.1 (REST API) and JSON Schema 2020-12 (Kafka Event Envelope).
 */
@jsonSchema
namespace ContractDomain;

// Cross-context identity types (defined ONCE, shared by REST + Kafka)
@format("uuid")
scalar ContractId extends string;

@format("uuid")
scalar PolicyId extends string;

@minLength(17)
@maxLength(17)
scalar Vin extends string;

@minLength(6)
@maxLength(6)
scalar DealerNumber extends string;

@format("date")
scalar IsoDate extends string;

@pattern("^P(\\d+W|\\d+Y(\\d+M)?(\\d+D)?|\\d+M(\\d+D)?|\\d+D)$")
scalar ReinstatementPeriod extends string;

// Closed status enum
enum ContractStatus {
  active,
  inactive,
}

enum DistanceUnit {
  miles,
  kilometers,
}

// Discriminated Term union (defined ONCE!)
@discriminated(#{ envelope: "none", discriminatorPropertyName: "type" })
union Term {
  date: DateLimit,
  odometer: OdometerLimit,
  hours: HoursLimit,
}

model DateLimit {
  type: "date";
  expirationDate: IsoDate;
}

model OdometerLimit {
  type: "odometer";
  @minValue(1)
  distance: int32;
  unit: DistanceUnit;
}

model HoursLimit {
  type: "hours";
  @minValue(1)
  hours: int32;
}

// Extendable Inactivation union (defined ONCE!)
@discriminated(#{ envelope: "none", discriminatorPropertyName: "type" })
union Inactivation {
  pending: Pending,
  suspended: Suspended,
  cancelled: Cancelled,
  expired: Expired,
}

model Pending {
  type: "pending";
  awaitingActivation: string;
}

model Suspended {
  type: "suspended";
  suspendedDate: IsoDate;
  reinstatementPeriod: ReinstatementPeriod;
}

model Cancelled {
  type: "cancelled";
  cancelledDate: IsoDate;
}

model Expired {
  type: "expired";
  expiredTerm: Term;
}

// REST Read Model
model Contract {
  status: ContractStatus;
  contractId: ContractId;
  policyId: PolicyId;
  vin: Vin;
  dealerNumber: DealerNumber;
  @minItems(1)
  terms: Term[];
  inactivation?: Inactivation;
}

// Kafka Event Models (reusing the EXACT same Term, ContractId, PolicyId, Vin, DealerNumber!)
model ContractActivated {
  contractId: ContractId;
  policyId: PolicyId;
  vin: Vin;
  dealerNumber: DealerNumber;
  @minItems(1)
  terms: Term[];
}

model ContractSuspended {
  contractId: ContractId;
  suspendedDate: IsoDate;
  reinstatementPeriod: ReinstatementPeriod;
}

model ContractReinstated {
  contractId: ContractId;
  reinstatedDate: IsoDate;
}

model ContractCancelled {
  contractId: ContractId;
  cancelledDate: IsoDate;
}

@jsonSchema
model ContractEventEnvelope {
  contractActivated?: ContractActivated | null;
  contractSuspended?: ContractSuspended | null;
  contractReinstated?: ContractReinstated | null;
  contractCancelled?: ContractCancelled | null;
}

// REST API Interface (emits OpenAPI 3.1)
@service(#{ title: "Contract" })
@route("/contracts")
namespace ContractApi {
  @get
  op findContracts(@query vin: Vin, @query asOfDate?: IsoDate): Contract[];

  @get
  @route("/{contractId}")
  op getContract(@path contractId: ContractId, @query asOfDate?: IsoDate): Contract;
}
