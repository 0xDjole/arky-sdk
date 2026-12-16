import type { IdentityScope } from "./session";
import type { Days, EpochMilliseconds } from "./time";
import type { Field } from "./field";
import type { EmailContact, OptionalAddress, PostalAddress, PostalAddressInput, SortDirection } from "./common";
import type { PermissionAction, AccessRule } from "./permission";
import type { CompanyGrantLocations, IdentityAccessStatus } from "./access";

export type CompanyStatus =
  | { type: "active" }
  | { type: "archived" }
  | { type: "deleting" };

export type CompanyEditableStatus = Exclude<CompanyStatus, { type: "deleting" }>;

export type TaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds; reason: string | null };

export interface TaxRegistration {
  country: string;
  region: string | null;
  identifier: string;
  status: TaxRegistrationStatus;
}

export type BuyerTax =
  | { type: "standard"; registrations: TaxRegistration[] }
  | { type: "reverse_charge"; registration: TaxRegistration }
  | { type: "exempt"; reason: string; registrations: TaxRegistration[] };

export type ClientTaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds };

export interface ClientTaxRegistration {
  country: string;
  region: string | null;
  identifier: string;
  status: ClientTaxRegistrationStatus;
}

export type ClientBuyerTax =
  | { type: "standard"; registrations: ClientTaxRegistration[] }
  | { type: "reverse_charge"; registration: ClientTaxRegistration }
  | { type: "exempt"; reason: string; registrations: ClientTaxRegistration[] };

export interface SetCompanyTaxParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  tax: BuyerTax;
}

export type PaymentTerms =
  | { type: "due_on_receipt" }
  | { type: "net"; term: Days };

export type CompanyPaymentPolicy =
  | { type: "standard_checkout"; billing_address: OptionalAddress }
  | { type: "on_account"; terms: PaymentTerms; billing_address: PostalAddress };

export interface CompanyPurchasingPolicy {
  payment: CompanyPaymentPolicy;
  allowed_payment_option_ids: string[];
  purchase_order_number_required: boolean;
}

export type CompanyPaymentPolicyInput =
  | { type: "standard_checkout"; billing_address: PostalAddressInput | null }
  | { type: "on_account"; terms: PaymentTerms; billing_address: PostalAddressInput };

export interface CompanyPurchasingPolicyInput {
  payment: CompanyPaymentPolicyInput;
  allowed_payment_option_ids: string[];
  purchase_order_number_required: boolean;
}

export interface ClientCompany {
  id: string;
  space_id: string;
  name: string;
  contact: EmailContact | null;
  tax: ClientBuyerTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface Company {
  id: string;
  space_id: string;
  name: string;
  contact: EmailContact | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  fields: Field[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type CompanyLocationFulfillment =
  | { type: "routing" }
  | { type: "served_from"; tenant_location_id: string };

export type CompanyLocationStatus =
  | { type: "active" }
  | { type: "archived" };

export type CompanyLocationEditableStatus = CompanyLocationStatus;

export interface ClientCompanyLocation {
  id: string;
  space_id: string;
  company_id: string;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddress | null;
  tax: ClientBuyerTax;
  purchasing: CompanyPurchasingPolicy;
  fulfillment: CompanyLocationFulfillment;
  status: CompanyLocationStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyLocation {
  id: string;
  space_id: string;
  company_id: string;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddress | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  fulfillment: CompanyLocationFulfillment;
  status: CompanyLocationStatus;
  fields: Field[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyIdentityAccess {
  id: string;
  space_id: string;
  company_id: string;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status: IdentityAccessStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientCompanyIdentityAccess {
  id: string;
  space_id: string;
  company_id: string;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status: IdentityAccessStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientAccessCompany =
  | ({ type: "company" } & ClientCompany)
  | { type: "locations"; id: string; name: string; status: CompanyStatus };

export interface CompanyUserAccess {
  company: ClientAccessCompany;
  locations: CompanyGrantLocations;
  rules: AccessRule[];
}

export interface CreateCompanyParams {
  space_id: string;
  id: string;
  name: string;
  contact?: EmailContact | null;
  billing_address?: PostalAddressInput | null;
  fields: Field[];
  status: CompanyEditableStatus;
}

export interface GetCompanyParams {
  space_id: string;
  id: string;
}

export interface UpdateCompanyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
  fields: Field[];
  status: CompanyEditableStatus;
}

export interface DeleteCompanyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCompaniesBySearchParams {
  space_id: string;
  ids?: never;
  tax_registration_country?: never;
  tax_registration_identifier?: never;
  query?: string;
  status?: CompanyStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindCompaniesByIdsParams {
  space_id: string;
  ids: string[];
  tax_registration_country?: never;
  tax_registration_identifier?: never;
  query?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export interface FindCompaniesByTaxRegistrationParams {
  space_id: string;
  ids?: never;
  tax_registration_country: string;
  tax_registration_identifier: string;
  query?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: number;
  cursor?: string | null;
}

export type FindCompaniesParams = FindCompaniesBySearchParams | FindCompaniesByIdsParams | FindCompaniesByTaxRegistrationParams;

export interface CreateCompanyLocationParams {
  space_id: string;
  id: string;
  company_id: string;
  name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  fields: Field[];
}

export interface GetCompanyLocationParams {
  space_id: string;
  id: string;
}

export interface UpdateCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  fields: Field[];
}

export interface CompanyTaxRegistrationInput {
  country: string;
  region: string | null;
  identifier: string;
}

export type CompanyTaxRegistrationReview =
  | { type: "verified" }
  | { type: "rejected"; reason: string | null }
  | { type: "remove" };

export interface SubmitCompanyTaxRegistrationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  registration: CompanyTaxRegistrationInput;
}

export interface ReviewCompanyTaxRegistrationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  registration: CompanyTaxRegistrationInput;
  review: CompanyTaxRegistrationReview;
}

export interface SetCompanyPurchasingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  purchasing: CompanyPurchasingPolicyInput;
}

export interface SetCompanyLocationFulfillmentParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fulfillment: CompanyLocationFulfillment;
}

export interface DeleteCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCompanyLocationsByCompanyParams {
  space_id: string;
  ids?: never;
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindCompanyLocationsByIdsParams {
  space_id: string;
  ids: string[];
  company_id?: never;
  limit?: never;
  cursor?: never;
}

export type FindCompanyLocationsParams = FindCompanyLocationsByCompanyParams | FindCompanyLocationsByIdsParams;

export interface ClientFindCompanyLocationsParams {
  space_id: string;
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientGetCompanyLocationParams {
  space_id: string;
  id: string;
}

export interface ClientGetCompanyAccessParams {
  space_id: string;
  id: string;
}

export interface ClientUpdateCompanyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
}

export interface ClientCreateCompanyLocationParams {
  space_id: string;
  id: string;
  company_id: string;
  name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  fields: [];
}

export interface ClientUpdateCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
}

export interface ClientDeleteCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type CompanyIdentityAccessInvite =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string }
  | { type: "key_by_email"; key: string; email: string; language: string }
  | { type: "key_by_phone"; key: string; number: string; language: string };

export interface CreateCompanyIdentityAccessParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyIdentityAccessInvite;
  access_ids: string[];
  locations: CompanyGrantLocations;
}

export interface GetCompanyIdentityAccessParams {
  space_id: string;
  id: string;
}

export interface UpdateCompanyIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status?: { type: "active" } | { type: "disabled" };
}

export interface DeleteCompanyIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type FindCompanyIdentityAccessBySearchParams = {
  space_id: string;
  identity_scope?: never;
  email?: never;
  access_id?: string;
  limit?: number;
  cursor?: string | null;
} & ({ company_id?: string; identity_id?: never } | { company_id?: never; identity_id?: string });

export interface FindCompanyIdentityAccessByIdentityParams {
  space_id: string;
  identity_scope?: never;
  company_id: string;
  identity_id: string;
  email?: never;
  access_id?: never;
  limit?: never;
  cursor?: never;
}

export interface FindCompanyIdentityAccessByEmailParams {
  space_id: string;
  identity_scope?: IdentityScope;
  company_id: string;
  email: string;
  identity_id?: never;
  access_id?: never;
  limit?: never;
  cursor?: never;
}

export type FindCompanyIdentityAccessParams =
  | FindCompanyIdentityAccessBySearchParams
  | FindCompanyIdentityAccessByIdentityParams
  | FindCompanyIdentityAccessByEmailParams;

export interface ClientFindCompanyIdentityAccessParams {
  space_id: string;
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientCreateCompanyIdentityAccessParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyIdentityAccessInvite;
  access_ids: string[];
  locations: CompanyGrantLocations;
}

export interface ClientUpdateCompanyIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status?: { type: "active" } | { type: "disabled" };
}

export interface ClientDeleteCompanyIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientResendCompanyInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientFindCompanyAssignableAccessParams {
  space_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ResendCompanyInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CompanyFindParams {
  space_id: string;
  index: string;
  query?: string;
  status?: string;
  sort_field?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CompanyLocationFindParams {
  space_id: string;
  index: string;
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface CompanyIdentityAccessFindParams {
  space_id: string;
  index: string;
  company_id?: string;
  identity_id?: string;
  access_id?: string;
  limit?: number;
  cursor?: string | null;
}
