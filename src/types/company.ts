import type { IdentityScope } from "./session";
import type { Days, EpochMilliseconds } from "./time";
import type { EmailContact, OptionalAddress, OptionalText, PostalAddress, PostalAddressInput, SortDirection } from "./common";
import type { PermissionAction, AccessRuleType } from "./permission";
import type { CompanyGrantInvite, CompanyGrantLocations, CompanyGrantStatus } from "./access";

export type CompanyStatus =
  | { type: "active" }
  | { type: "archived" };

export type TaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds; reason: OptionalText };

export interface TaxRegistration {
  country: string;
  region: OptionalText;
  identifier: string;
  status: TaxRegistrationStatus;
}

export interface VerifiedTaxRegistration {
  country: string;
  region: OptionalText;
  identifier: string;
  verified_at: EpochMilliseconds;
}

export type BuyerTax =
  | { type: "standard"; registrations: TaxRegistration[] }
  | { type: "reverse_charge"; registration: VerifiedTaxRegistration }
  | { type: "exempt"; reason: string; registrations: TaxRegistration[] };

export type ClientTaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds };

export interface ClientTaxRegistration {
  country: string;
  region: OptionalText;
  identifier: string;
  status: ClientTaxRegistrationStatus;
}

export type ClientBuyerTax =
  | { type: "standard"; registrations: ClientTaxRegistration[] }
  | { type: "reverse_charge"; registration: VerifiedTaxRegistration }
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
  | { type: "on_account_due_on_receipt"; billing_address: PostalAddress }
  | { type: "on_account_net"; term: number; billing_address: PostalAddress };

export interface CompanyPurchasingPolicy {
  payment: CompanyPaymentPolicy;
  allowed_payment_option_ids: string[];
  purchase_order_number_required: boolean;
}

export type CompanyPaymentPolicyInput =
  | { type: "standard_checkout"; billing_address: PostalAddressInput | null }
  | { type: "on_account_due_on_receipt"; billing_address: PostalAddressInput }
  | { type: "on_account_net"; term: number; billing_address: PostalAddressInput };

export interface CompanyPurchasingPolicyInput {
  payment: CompanyPaymentPolicyInput;
  allowed_payment_option_ids: string[];
  purchase_order_number_required: boolean;
}

export interface ClientCompany {
  id: string;
  space_id: string;
  key: string;
  legal_name: string;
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
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientCompanyLocation {
  id: string;
  space_id: string;
  company_id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  tax: ClientBuyerTax;
  purchasing: CompanyPurchasingPolicy;
  shipping_address: PostalAddress | null;
  status: CompanyStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyLocation {
  id: string;
  space_id: string;
  company_id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  shipping_address: PostalAddress | null;
  status: CompanyStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyIdentityAccess {
  id: string;
  space_id: string;
  company_id: string;
  identity_scope: IdentityScope;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status: CompanyGrantStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientCompanyIdentityAccess {
  id: string;
  space_id: string;
  company_id: string;
  identity_scope: IdentityScope;
  access_ids: string[];
  locations: CompanyGrantLocations;
  status: CompanyGrantStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientAccessCompany =
  | ({ type: "company" } & ClientCompany)
  | { type: "locations"; id: string; key: string; legal_name: string; status: CompanyStatus };

export interface CompanyUserAccess {
  company: ClientAccessCompany;
  locations: CompanyGrantLocations;
  rules: AccessRuleType[];
}

export interface CreateCompanyParams {
  space_id: string;
  id: string;
  key: string;
  legal_name: string;
  contact?: EmailContact | null;
  billing_address?: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface GetCompanyParams {
  space_id: string;
  id: string;
}

export interface GetCompanyByKeyParams {
  space_id: string;
  key: string;
}

export interface UpdateCompanyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  legal_name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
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
  key: string;
  legal_name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface GetCompanyLocationParams {
  space_id: string;
  id: string;
}

export interface GetCompanyLocationByKeyParams {
  space_id: string;
  company_id: string;
  key: string;
}

export interface UpdateCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  legal_name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface CompanyTaxRegistrationInput {
  country: string;
  region: OptionalText;
  identifier: string;
}

export type CompanyTaxRegistrationReview =
  | { type: "verified" }
  | { type: "rejected"; reason: OptionalText }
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
  company_id: string;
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
  legal_name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
}

export interface ClientCreateCompanyLocationParams {
  space_id: string;
  id: string;
  company_id: string;
  key: string;
  legal_name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface ClientUpdateCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  legal_name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface ClientDeleteCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateCompanyIdentityAccessParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyGrantInvite;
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
  limit?: number;
  cursor?: string | null;
}

export interface ClientCreateCompanyIdentityAccessParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyGrantInvite;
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
  status?: CompanyStatus["type"];
  sort_field?: "created_at" | "updated_at";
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

export interface ClientCompanyIdentityAccessFindParams extends CompanyIdentityAccessFindParams {
  company_id: string;
}
