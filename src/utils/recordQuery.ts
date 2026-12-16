import { requireId } from "./ids";
import { isRecord } from "./record";

function checkKeys(value: object, allowed: readonly string[]) {
  const extra = Object.keys(value).find((key) => !allowed.includes(key));
  if (extra !== undefined) throw new TypeError(`Unknown record filter field: ${extra}`);
}

function checkFilters(filters: unknown): asserts filters is unknown[] {
  if (!Array.isArray(filters)) throw new TypeError("Record filters must be an array");
  const keys = new Set<string>();
  for (const filter of filters) {
    if (!isRecord(filter) || typeof filter.key !== "string" || !filter.key.trim() || keys.has(filter.key)) {
      throw new TypeError("Record filters need distinct field keys");
    }
    keys.add(filter.key);
    switch (filter.type) {
      case "select": {
        checkKeys(filter, ["type", "key", "option_keys", "match"]);
        const options = filter.option_keys;
        if (
          !Array.isArray(options) || !options.length || new Set(options).size !== options.length ||
          Array.from(options).some((key) => typeof key !== "string" || !key.trim()) ||
          (filter.match !== undefined && filter.match !== "any" && filter.match !== "all")
        ) {
          throw new TypeError("A select filter needs distinct option keys and an optional any or all match");
        }
        break;
      }
      case "number":
        checkKeys(filter, ["type", "key", "operation", "value"]);
        if (
          !Number.isFinite(filter.value) ||
          !["equals", "less_than", "less_than_or_equal", "greater_than", "greater_than_or_equal"].some(
            (operation) => operation === filter.operation,
          )
        ) {
          throw new TypeError("A number filter needs a comparison and a finite value");
        }
        break;
      case "boolean":
        checkKeys(filter, ["type", "key", "value"]);
        if (typeof filter.value !== "boolean") throw new TypeError("A boolean filter needs a boolean value");
        break;
      case "geo_location": {
        checkKeys(filter, ["type", "key", "center", "radius_meters"]);
        const { center, radius_meters } = filter;
        if (!isRecord(center) || !Number.isFinite(center.lat) || !Number.isFinite(center.lon) || !Number.isFinite(radius_meters)) {
          throw new TypeError("A location filter needs a center and a finite radius");
        }
        checkKeys(center, ["lat", "lon"]);
        break;
      }
      default:
        throw new TypeError("Unsupported record filter type");
    }
  }
}

export function checkRecordQueries(clauses: unknown, allowDescendants = false): void {
  if (clauses === undefined) return;
  if (!Array.isArray(clauses)) throw new TypeError("Record queries must be an array");
  const ids = new Set<string>();
  for (const clause of clauses) {
    if (!isRecord(clause)) throw new TypeError("A record query must be an object");
    checkKeys(clause, ["record_id", "filters", "include_descendants"]);
    const id = requireId(clause.record_id, "record");
    if (ids.has(id)) throw new TypeError("A query can name each record only once");
    ids.add(id);
    const { filters = [], include_descendants = false } = clause;
    checkFilters(filters);
    if (typeof include_descendants !== "boolean") throw new TypeError("include_descendants must be a boolean");
    if (include_descendants && (!allowDescendants || filters.length > 0)) {
      throw new TypeError("Only a product search can include descendants, without filters on that record");
    }
  }
}
