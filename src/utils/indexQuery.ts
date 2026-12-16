import { requireId } from "./ids";
import { isPlainObject, isRecord } from "./record";
import { checkRecordQueries } from "./recordQuery";
import { requireTenantId } from "./tenantTarget";

export function checkKeys(value: unknown, allowed: readonly string[]): asserts value is Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new TypeError("Unexpected index request fields");
  }
}

export function checkText(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.length || value.trim() !== value) {
    throw new TypeError("Index keys and search text must be nonempty and trimmed");
  }
}

export function checkScalar(value: unknown): void {
  if (typeof value === "string") return;
  if (!Number.isSafeInteger(value) || Object.is(value, -0)) {
    throw new TypeError("Lookup values must be strings or safe integers");
  }
}

export function checkSiteLookup(params: Record<string, unknown>): void {
  checkKeys(params, ["values", "limit"]);
  if (!Array.isArray(params.values) || !params.values.length) throw new TypeError("A lookup needs at least one value");
  if (params.limit !== undefined && params.limit !== 1) throw new TypeError("A site lookup can return at most one record");
  for (const value of params.values) checkScalar(value);
}

export function checkDirection(direction: unknown): void {
  if (direction !== undefined && direction !== "asc" && direction !== "desc") {
    throw new TypeError("A sort direction must be asc or desc");
  }
}

export function checkSearch(audience: "collections/query" | "records/query" | "products/query" | "site", params: Record<string, unknown>) {
  const record = audience === "records/query" || audience === "site";
  checkKeys(params, [
    "query", "sort_field", "sort_direction", "created_at_from", "created_at_to", "limit", "cursor",
    ...(audience === "site" ? ["identity_key"] : ["status"]),
    ...(audience === "collections/query" ? ["key", "ids"] : ["filters", "mode"]),
    ...(audience === "products/query" ? ["record_query", "variant_filters"] : []),
  ]);
  if (params.key !== undefined) checkText(params.key);
  if (params.ids !== undefined) {
    if (!Array.isArray(params.ids)) throw new TypeError("Collection IDs must be an array");
    for (const id of params.ids) requireId(id, "collection");
  }
  if (params.mode !== undefined) {
    if (params.mode !== "keyword" && params.mode !== "semantic" && params.mode !== "hybrid") {
      throw new TypeError("Unsupported search mode");
    }
    checkText(params.query);
    if (params.mode !== "keyword" && params.variant_filters !== undefined) {
      throw new TypeError("Variant filters require keyword search");
    }
    if (params.mode !== "keyword" && (params.sort_field !== undefined || params.sort_direction !== undefined)) {
      throw new TypeError("Semantic and hybrid searches use relevance order");
    }
  }
  if (audience === "products/query") checkRecordQueries(params.record_query, true);
  checkDirection(params.sort_direction);
  const statuses = ["active", "draft", "archived", "deleting", ...(record ? ["scheduled", "final", "withdrawn"] : [])];
  if (params.status !== undefined && !statuses.some((status) => status === params.status)) {
    throw new TypeError("Unsupported search status");
  }
  if (params.sort_field !== undefined && !["key", "status", "created_at", "updated_at"].some((key) => key === params.sort_field)) {
    throw new TypeError("Unsupported search sort field");
  }
  for (const value of [params.query, params.identity_key]) {
    if (value !== undefined) checkText(value);
  }
  for (const value of [params.filters, params.variant_filters]) {
    if (value !== undefined && !Array.isArray(value)) throw new TypeError("Search filters must be arrays");
  }
  for (const value of [params.created_at_from, params.created_at_to]) {
    if (value !== undefined && !Number.isSafeInteger(value)) throw new TypeError("Search timestamps must be safe integers");
  }
}

export function checkFlatQuery(request: unknown): Record<string, unknown> {
  if (!isRecord(request)) throw new TypeError("Index query request must be an object");
  checkText(request.index);
  const { limit, cursor } = request;
  if (limit !== undefined && (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit < 1)) {
    throw new TypeError("An index query limit must be a positive safe integer");
  }
  const lookup = "values" in request;
  if (cursor !== undefined && (lookup || cursor !== null)) checkText(cursor);
  return request;
}

const allowedCatalogQueryParams = [
  "space_id",
  "index",
  "company_id",
  "company_location_id",
  "include_price",
  "buy_only",
  "types",
  "records",
  "filters",
  "choice_filters",
  "price",
  "price_basis",
  "query",
  "mode",
  "sort",
  "direction",
  "limit",
  "cursor",
] as const;

const fieldQueryOperations = new Set([
  "equals",
  "greater_than",
  "greater_than_or_equal",
  "less_than",
  "less_than_or_equal",
]);

const recurringCadenceIntervals = new Set(["day", "week", "month", "year"]);

export function checkFieldQueries(clauses: unknown, allowIdentity: boolean): void {
  if (clauses === undefined) return;
  if (!Array.isArray(clauses)) throw new TypeError("Field queries must be an array");
  for (const clause of clauses) {
    if (!isPlainObject(clause)) throw new TypeError("A field query must be a plain object");
    checkText(clause.key);
    switch (clause.type) {
      case "text": {
        checkKeys(clause, ["type", "key", "values"]);
        if (!Array.isArray(clause.values) || clause.values.some((value) => typeof value !== "string")) {
          throw new TypeError("A text field query needs a string array of values");
        }
        break;
      }
      case "localized_text": {
        checkKeys(clause, ["type", "key", "locale", "values"]);
        checkText(clause.locale);
        if (!Array.isArray(clause.values) || clause.values.some((value) => typeof value !== "string")) {
          throw new TypeError("A localized text field query needs a string array of values");
        }
        break;
      }
      case "select_one":
      case "select_many": {
        checkKeys(clause, ["type", "key", "values"]);
        if (!Array.isArray(clause.values)) {
          throw new TypeError("A select field query needs an array of values");
        }
        for (const value of clause.values) checkText(value);
        break;
      }
      case "number": {
        checkKeys(clause, ["type", "key", "operation", "value"]);
        if (typeof clause.operation !== "string" || !fieldQueryOperations.has(clause.operation)) {
          throw new TypeError("Unsupported field query operation");
        }
        if (typeof clause.value !== "number" || !Number.isFinite(clause.value)) {
          throw new TypeError("A number field query needs a finite number");
        }
        break;
      }
      case "boolean": {
        checkKeys(clause, ["type", "key", "value"]);
        if (typeof clause.value !== "boolean") {
          throw new TypeError("A boolean field query needs a boolean value");
        }
        break;
      }
      case "date": {
        checkKeys(clause, ["type", "key", "operation", "value"]);
        if (typeof clause.operation !== "string" || !fieldQueryOperations.has(clause.operation)) {
          throw new TypeError("Unsupported field query operation");
        }
        checkText(clause.value);
        break;
      }
      case "date_time": {
        checkKeys(clause, ["type", "key", "operation", "value"]);
        if (typeof clause.operation !== "string" || !fieldQueryOperations.has(clause.operation)) {
          throw new TypeError("Unsupported field query operation");
        }
        if (typeof clause.value !== "number" || !Number.isSafeInteger(clause.value) || Object.is(clause.value, -0)) {
          throw new TypeError("A date_time field query needs an epoch millisecond safe integer");
        }
        break;
      }
      case "identity": {
        if (!allowIdentity) {
          throw new TypeError("Choice filters do not support identity queries");
        }
        checkKeys(clause, ["type", "key", "identity_ids"]);
        if (!Array.isArray(clause.identity_ids)) {
          throw new TypeError("An identity field query needs an array of identity IDs");
        }
        for (const id of clause.identity_ids) requireId(id, "identity");
        break;
      }
      case "booking_service": {
        checkKeys(clause, ["type", "key", "booking_service_ids"]);
        if (!Array.isArray(clause.booking_service_ids)) {
          throw new TypeError("A booking service field query needs an array of IDs");
        }
        for (const id of clause.booking_service_ids) requireId(id, "booking service");
        break;
      }
      case "booking_resource": {
        checkKeys(clause, ["type", "key", "booking_resource_ids"]);
        if (!Array.isArray(clause.booking_resource_ids)) {
          throw new TypeError("A booking resource field query needs an array of IDs");
        }
        for (const id of clause.booking_resource_ids) requireId(id, "booking resource");
        break;
      }
      default:
        throw new TypeError("Unsupported field query type");
    }
  }
}

function checkCatalogPrice(price: unknown): void {
  if (price === undefined) return;
  if (!isPlainObject(price)) throw new TypeError("Catalog price filter must be a plain object");
  checkKeys(price, ["min_amount", "max_amount"]);
  for (const bound of [price.min_amount, price.max_amount]) {
    if (
      bound !== undefined &&
      bound !== null &&
      (typeof bound !== "number" || !Number.isSafeInteger(bound) || Object.is(bound, -0) || bound < 0)
    ) {
      throw new TypeError("Catalog price filter amounts must be non-negative safe integers");
    }
  }
  if (
    typeof price.min_amount === "number" &&
    typeof price.max_amount === "number" &&
    price.min_amount > price.max_amount
  ) {
    throw new TypeError("Catalog price filter min_amount cannot exceed max_amount");
  }
}

function checkCatalogPriceBasis(basis: unknown): void {
  if (basis === undefined) return;
  if (!isPlainObject(basis)) throw new TypeError("Catalog price basis must be a plain object");
  switch (basis.type) {
    case "product_unit":
    case "booking_offering":
    case "access_one_time":
      checkKeys(basis, ["type"]);
      break;
    case "access_every": {
      checkKeys(basis, ["type", "cadence"]);
      if (!isPlainObject(basis.cadence)) throw new TypeError("Recurring cadence must be a plain object");
      checkKeys(basis.cadence, ["interval", "interval_count"]);
      if (typeof basis.cadence.interval !== "string" || !recurringCadenceIntervals.has(basis.cadence.interval)) {
        throw new TypeError("Unsupported recurring cadence interval");
      }
      if (
        typeof basis.cadence.interval_count !== "number" ||
        !Number.isSafeInteger(basis.cadence.interval_count) ||
        basis.cadence.interval_count < 1
      ) {
        throw new TypeError("Recurring cadence interval_count must be a positive safe integer");
      }
      break;
    }
    default:
      throw new TypeError("Unsupported catalog price basis");
  }
}

export function checkCatalogQuery(request: unknown): Record<string, unknown> {
  if (!isPlainObject(request)) throw new TypeError("Catalog query request must be a plain object");
  checkFlatQuery(request);
  requireTenantId(request.space_id);
  checkKeys(request, allowedCatalogQueryParams);
  const { space_id: _spaceId, ...params } = request;
  if (params.company_id !== undefined) requireId(params.company_id, "company");
  if (params.company_location_id !== undefined) requireId(params.company_location_id, "company location");
  if (params.include_price !== undefined && typeof params.include_price !== "boolean") {
    throw new TypeError("include_price must be a boolean");
  }
  if (params.buy_only !== undefined && typeof params.buy_only !== "boolean") {
    throw new TypeError("buy_only must be a boolean");
  }
  if (params.types !== undefined) {
    if (!Array.isArray(params.types)) throw new TypeError("Catalog item types must be an array");
    for (const itemType of params.types) {
      if (itemType !== "product" && itemType !== "booking_service") {
        throw new TypeError("Unsupported catalog item type");
      }
    }
  }
  checkRecordQueries(params.records, true);
  checkFieldQueries(params.filters, true);
  checkFieldQueries(params.choice_filters, false);
  checkCatalogPrice(params.price);
  checkCatalogPriceBasis(params.price_basis);
  if (params.query !== undefined && typeof params.query !== "string") {
    throw new TypeError("Catalog search query must be a string");
  }
  if (params.mode !== undefined) {
    if (params.mode !== "keyword" && params.mode !== "semantic" && params.mode !== "hybrid") {
      throw new TypeError("Unsupported catalog search mode");
    }
    if (typeof params.query !== "string" || !params.query.trim()) {
      throw new TypeError("Explicit catalog search mode requires a nonblank query");
    }
    if (params.mode !== "keyword" && (params.sort !== undefined || params.direction !== undefined)) {
      throw new TypeError("Semantic and hybrid searches use relevance order");
    }
  }
  if (params.sort !== undefined && params.sort !== "position" && params.sort !== "starting_price") {
    throw new TypeError("Unsupported catalog sort");
  }
  checkDirection(params.direction);
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));
}
