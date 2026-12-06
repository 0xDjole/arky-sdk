import type { createAdmin } from "arky-sdk/admin";
import type {
  ApiErrorResponse,
  ImportIdentityPreviewOutcome,
  ImportIdentityPreviewRow,
  ImportIdentityRowOutcome,
  ImportIdentityRowResult,
  ImportIdentitiesPreviewResult,
  ImportIdentitiesResult,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Identities = ReturnType<typeof createAdmin>["identities"];

export type UserImportContracts = [
  Assert<Equal<ImportIdentityPreviewOutcome, { type: "create" } | { type: "existing" } | { type: "failed"; error: ApiErrorResponse }>>,
  Assert<Equal<ImportIdentityRowOutcome, { type: "created" } | { type: "existing" } | { type: "failed"; error: ApiErrorResponse }>>,
  Assert<Equal<keyof ImportIdentitiesPreviewResult, "rows_total" | "rows_to_create" | "rows_existing" | "rows_failed" | "rows">>,
  Assert<Equal<ImportIdentitiesPreviewResult["rows"], ImportIdentityPreviewRow[]>>,
  Assert<Equal<keyof ImportIdentitiesResult, "rows_total" | "identities_created" | "rows_existing" | "rows_failed" | "rows">>,
  Assert<Equal<ImportIdentitiesResult["rows"], ImportIdentityRowResult[]>>,
  Assert<Equal<keyof ImportIdentityPreviewRow, "row" | "identity_id" | "outcome">>,
  Assert<Equal<keyof ImportIdentityRowResult, "row" | "identity_id" | "outcome">>,
  Assert<Equal<keyof ApiErrorResponse, "message" | "error" | "status_code" | "validation_errors">>,
  Assert<Equal<Awaited<ReturnType<Identities["previewImport"]>>, ImportIdentitiesPreviewResult>>,
  Assert<Equal<Awaited<ReturnType<Identities["import"]>>, ImportIdentitiesResult>>,
];
