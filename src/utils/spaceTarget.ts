import { isCanonicalId } from "./ids";

export function requireSpaceId(value: unknown): string {
  if (!isCanonicalId(value)) {
    throw new TypeError("A Space target must be an explicit canonical UUID-v4");
  }
  return value;
}
