import type { Days, EpochMilliseconds } from "./time";
import type { Block } from "./block";
import type { EmailContact, OptionalAddress, PostalAddress, PostalAddressInput, SortDirection } from "./common";
import type { CompanyPermission, PermissionAction } from "./permission";
import type { IdentityRolesStatus } from "./tenantRole";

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

export type StorefrontTaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds };

export interface StorefrontTaxRegistration {
  country: string;
  region: string | null;
  identifier: string;
  status: StorefrontTaxRegistrationStatus;
}

export type StorefrontBuyerTax =
  | { type: "standard"; registrations: StorefrontTaxRegistration[] }
  | { type: "reverse_charge"; registration: StorefrontTaxRegistration }
  | { type: "exempt"; reason: string; registrations: StorefrontTaxRegistration[] };

export interface SetCompanyTaxParams {
  tenant_id: string;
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

export interface StorefrontCompany {
  id: string;
  tenant_id: string;
  name: string;
  contact: EmailContact | null;
  tax: StorefrontBuyerTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface Company {
  id: string;
  tenant_id: string;
  name: string;
  contact: EmailContact | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  blocks: Block[];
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

export interface StorefrontCompanyLocation {
  id: string;
  tenant_id: string;
  company_id: string;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddress | null;
  tax: StorefrontBuyerTax;
  purchasing: CompanyPurchasingPolicy;
  fulfillment: CompanyLocationFulfillment;
  status: CompanyLocationStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyLocation {
  id: string;
  tenant_id: string;
  company_id: string;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddress | null;
  tax: BuyerTax;
  purchasing: CompanyPurchasingPolicy;
  fulfillment: CompanyLocationFulfillment;
  status: CompanyLocationStatus;
  blocks: Block[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyRole {
  id: string;
  tenant_id: string;
  company_id: string;
  key: string;
  permissions: CompanyPermission[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyIdentityRoles {
  id: string;
  tenant_id: string;
  company_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontCompanyIdentityRoles {
  id: string;
  tenant_id: string;
  company_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontAccessCompany =
  | ({ type: "company" } & StorefrontCompany)
  | { type: "locations"; id: string; name: string; status: CompanyStatus };

export interface CompanyUserAccess {
  company: StorefrontAccessCompany;
  permissions: CompanyPermission[];
}

export interface CreateCompanyParams {
  tenant_id: string;
  id: string;
  name: string;
  contact?: EmailContact | null;
  billing_address?: PostalAddressInput | null;
  blocks: Block[];
  status: CompanyEditableStatus;
}

export interface GetCompanyParams {
  tenant_id: string;
  id: string;
}

export interface UpdateCompanyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
  blocks: Block[];
  status: CompanyEditableStatus;
}

export interface DeleteCompanyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCompaniesBySearchParams {
  tenant_id: string;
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
  tenant_id: string;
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
  tenant_id: string;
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
  tenant_id: string;
  id: string;
  company_id: string;
  name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  blocks: Block[];
}

export interface GetCompanyLocationParams {
  tenant_id: string;
  id: string;
}

export interface UpdateCompanyLocationParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  blocks: Block[];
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
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  registration: CompanyTaxRegistrationInput;
}

export interface ReviewCompanyTaxRegistrationParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  registration: CompanyTaxRegistrationInput;
  review: CompanyTaxRegistrationReview;
}

export interface SetCompanyPurchasingParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  purchasing: CompanyPurchasingPolicyInput;
}

export interface SetCompanyLocationFulfillmentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fulfillment: CompanyLocationFulfillment;
}

export interface DeleteCompanyLocationParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCompanyLocationsByCompanyParams {
  tenant_id: string;
  ids?: never;
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindCompanyLocationsByIdsParams {
  tenant_id: string;
  ids: string[];
  company_id?: never;
  limit?: never;
  cursor?: never;
}

export type FindCompanyLocationsParams = FindCompanyLocationsByCompanyParams | FindCompanyLocationsByIdsParams;

export interface StorefrontFindCompanyLocationsParams {
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontGetCompanyLocationParams {
  id: string;
}

export interface StorefrontGetCompanyAccessParams {
  id: string;
}

export interface StorefrontUpdateCompanyParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
}

export interface StorefrontCreateCompanyLocationParams {
  id: string;
  company_id: string;
  name: string;
  contact?: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
  blocks: [];
}

export interface StorefrontUpdateCompanyLocationParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyLocationEditableStatus;
}

export interface StorefrontDeleteCompanyLocationParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateCompanyRoleParams {
  tenant_id: string;
  id: string;
  company_id: string;
  key: string;
  permissions: CompanyPermission[];
}

export interface GetCompanyRoleParams {
  tenant_id: string;
  id: string;
  company_id: string;
}

export interface UpdateCompanyRoleParams {
  tenant_id: string;
  id: string;
  company_id: string;
  expected_updated_at: EpochMilliseconds;
  permissions: CompanyPermission[];
}

export interface DeleteCompanyRoleParams {
  tenant_id: string;
  id: string;
  company_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCompanyRolesParams {
  tenant_id: string;
  company_id: string;
  key?: string;
  limit?: number;
  cursor?: string | null;
}

export type CompanyIdentityRolesInvite =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string }
  | { type: "key_by_email"; key: string; email: string; language: string }
  | { type: "key_by_phone"; key: string; number: string; language: string };

export interface CreateCompanyIdentityRolesParams {
  tenant_id: string;
  id: string;
  company_id: string;
  invite: CompanyIdentityRolesInvite;
  role_ids: string[];
}

export interface GetCompanyIdentityRolesParams {
  tenant_id: string;
  id: string;
}

export interface UpdateCompanyIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
  status?: { type: "active" } | { type: "disabled" };
}

export interface DeleteCompanyIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type FindCompanyIdentityRolesBySearchParams = {
  tenant_id: string;
  email?: never;
  role_id?: string;
  limit?: number;
  cursor?: string | null;
} & ({ company_id?: string; identity_id?: never } | { company_id?: never; identity_id?: string });

export interface FindCompanyIdentityRolesByIdentityParams {
  tenant_id: string;
  company_id: string;
  identity_id: string;
  email?: never;
  role_id?: never;
  limit?: never;
  cursor?: never;
}

export interface FindCompanyIdentityRolesByEmailParams {
  tenant_id: string;
  company_id: string;
  email: string;
  identity_id?: never;
  role_id?: never;
  limit?: never;
  cursor?: never;
}

export type FindCompanyIdentityRolesParams =
  | FindCompanyIdentityRolesBySearchParams
  | FindCompanyIdentityRolesByIdentityParams
  | FindCompanyIdentityRolesByEmailParams;

export interface StorefrontFindCompanyIdentityRolesParams {
  company_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontCreateCompanyIdentityRolesParams {
  id: string;
  company_id: string;
  invite: CompanyIdentityRolesInvite;
  role_ids: string[];
}

export interface StorefrontUpdateCompanyIdentityRolesParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
  status?: { type: "active" } | { type: "disabled" };
}

export interface StorefrontDeleteCompanyIdentityRolesParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontResendCompanyInviteParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontFindCompanyRolesParams {
  company_id: string;
  key?: string;
  limit?: number;
  cursor?: string | null;
}

export interface ResendCompanyInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
