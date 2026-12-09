import type { createClient } from "arky-sdk/client";
import type { initialize } from "arky-sdk";
import type {
  FindClientFormSubmissionsParams,
  PaginatedResponse,
  ClientFormSubmission,
  ClientFormSubmissionListItem,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type Assignable<A, B> = A extends B ? true : false;
type ClientForms = ReturnType<typeof createClient>["forms"];
type TenantForms = ReturnType<typeof initialize>["forms"];

export type PortalReadContracts = [
  Assert<Equal<keyof ClientFormSubmissionListItem, "id" | "form_id" | "booking_resource_id" | "status" | "language" | "answers" | "stage_id" | "created_at" | "updated_at" | "form_key">>,
  Assert<Assignable<ClientFormSubmissionListItem, ClientFormSubmission>>,
  Assert<Equal<ClientFormSubmissionListItem["form_key"], string>>,
  Assert<Missing<ClientFormSubmissionListItem, "identity_id" | "source" | "email_contact" | "stage_history" | "snapshot">>,
  Assert<Equal<keyof FindClientFormSubmissionsParams, "tenant_id" | "limit" | "cursor">>,
  Assert<Equal<Awaited<ReturnType<ClientForms["findSubmissions"]>>, PaginatedResponse<ClientFormSubmissionListItem>>>,
  Assert<Equal<Awaited<ReturnType<TenantForms["findSubmissions"]>>, PaginatedResponse<ClientFormSubmissionListItem>>>,
  Assert<Equal<Parameters<ClientForms["findSubmissions"]>[0], FindClientFormSubmissionsParams>>,
];
