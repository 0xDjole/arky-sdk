import { isRecord } from "./record";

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
