import type { IdentityScope } from "./session";
import type { Days, EpochMilliseconds } from "./time";
import type { Currency, EmailContact, OptionalAddress, OptionalText, PostalAddress, PostalAddressInput, SortDirection, When } from "./common";
import type { PermissionAction, AccessRuleType } from "./permission";
import type { CompanyGrantInvite, CompanyGrantLocations, CompanyGrantStatus } from "./access";

export type CompanyStatus =
  | { type: "active" }
  | { type: "archived" };

export type TaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds; reason: OptionalText };

export type TaxRegistration =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string; status: TaxRegistrationStatus }
  | { type: "vat_id"; country: string; identifier: string; status: TaxRegistrationStatus };

export type VerifiedTaxRegistration =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string; verified_at: EpochMilliseconds }
  | { type: "vat_id"; country: string; identifier: string; verified_at: EpochMilliseconds };

export type PartyTax =
  | { type: "standard"; registrations: TaxRegistration[] }
  | { type: "reverse_charge"; registrations: VerifiedTaxRegistration[] }
  | { type: "exempt"; reason: string; registrations: TaxRegistration[] };

export type StorefrontTaxRegistrationStatus =
  | { type: "unverified" }
  | { type: "verified"; verified_at: EpochMilliseconds }
  | { type: "rejected"; rejected_at: EpochMilliseconds };

export type StorefrontTaxRegistration =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string; status: StorefrontTaxRegistrationStatus }
  | { type: "vat_id"; country: string; identifier: string; status: StorefrontTaxRegistrationStatus };

export type StorefrontPartyTax =
  | { type: "standard"; registrations: StorefrontTaxRegistration[] }
  | { type: "reverse_charge"; registrations: VerifiedTaxRegistration[] }
  | { type: "exempt"; reason: string; registrations: StorefrontTaxRegistration[] };

export interface SetCompanyTaxParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  tax: PartyTax;
}

export type PaymentTerms =
  | { type: "due_on_receipt" }
  | { type: "net"; term: Days };

export type CompanyPaymentPolicy =
  | { type: "standard_checkout"; billing_address: OptionalAddress }
  | { type: "on_account_due_on_receipt"; billing_address: PostalAddress }
  | { type: "on_account_net"; term: number; billing_address: PostalAddress };

export type PurchaseOrderNumberRequirement = { type: "none" } | { type: "required" };

export type CompanyCreditLimit = { type: "unlimited" } | { type: "max"; amount: number };

export type CompanyOrderRule =
  | { type: "purchase_order_number"; requirement: PurchaseOrderNumberRequirement }
  | { type: "credit_limit"; currency: Currency; limit: CompanyCreditLimit };

export interface CompanyPurchasingPolicy {
  payment: CompanyPaymentPolicy;
  allowed_payment_option_ids: string[];
  order_rules: CompanyOrderRule[];
}

export type CompanyPaymentPolicyInput =
  | { type: "standard_checkout"; billing_address: PostalAddressInput | null }
  | { type: "on_account_due_on_receipt"; billing_address: PostalAddressInput }
  | { type: "on_account_net"; term: number; billing_address: PostalAddressInput };

export interface CompanyPurchasingPolicyInput {
  payment: CompanyPaymentPolicyInput;
  allowed_payment_option_ids: string[];
  order_rules: CompanyOrderRule[];
}

export interface StorefrontCompany {
  id: string;
  space_id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  tax: StorefrontPartyTax;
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
  tax: PartyTax;
  purchasing: CompanyPurchasingPolicy;
  status: CompanyStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontCompanyLocation {
  id: string;
  space_id: string;
  company_id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  tax: StorefrontPartyTax;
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
  tax: PartyTax;
  purchasing: CompanyPurchasingPolicy;
  shipping_address: PostalAddress | null;
  status: CompanyStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyGrant {
  id: string;
  space_id: string;
  company_id: string;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
  status: CompanyGrantStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontCompanyGrant {
  id: string;
  space_id: string;
  company_id: string;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
  status: CompanyGrantStatus;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontAccessCompany =
  | ({ type: "company" } & StorefrontCompany)
  | { type: "locations"; id: string; key: string; legal_name: string; status: CompanyStatus };

export interface OwnCompanyAccess {
  company: StorefrontAccessCompany;
  locations: CompanyGrantLocations;
  rules: AccessRuleType[];
}

export interface CreateCompanyParams {
  space_id: string;
  id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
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
  contact: EmailContact | null;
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

export type CompanyTaxRegistrationInput =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string }
  | { type: "vat_id"; country: string; identifier: string };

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

export interface StorefrontFindCompanyLocationsParams {
  space_id: string;
  company_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontGetCompanyLocationParams {
  space_id: string;
  id: string;
}

export interface StorefrontGetCompanyAccessParams {
  space_id: string;
  id: string;
}

export interface StorefrontUpdateCompanyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  legal_name: string;
  contact: EmailContact | null;
  billing_address: PostalAddressInput | null;
}

export interface StorefrontCreateCompanyLocationParams {
  space_id: string;
  id: string;
  company_id: string;
  key: string;
  legal_name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface StorefrontUpdateCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  legal_name: string;
  contact: EmailContact | null;
  shipping_address: PostalAddressInput | null;
  billing_address: PostalAddressInput | null;
  status: CompanyStatus;
}

export interface StorefrontDeleteCompanyLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateCompanyGrantParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyGrantInvite;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
}

export interface GetCompanyGrantParams {
  space_id: string;
  id: string;
}

export interface UpdateCompanyGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
  status: { type: "active" } | { type: "disabled" } | null;
}

export interface DeleteCompanyGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type FindCompanyGrantBySearchParams = {
  space_id: string;
  identity_scope?: never;
  email?: never;
  access_id?: string;
  limit?: number;
  cursor?: string | null;
} & ({ company_id?: string; identity_id?: never } | { company_id?: never; identity_id?: string });

export interface FindCompanyGrantByIdentityParams {
  space_id: string;
  identity_scope?: never;
  company_id: string;
  identity_id: string;
  email?: never;
  access_id?: never;
  limit?: never;
  cursor?: never;
}

export interface FindCompanyGrantByEmailParams {
  space_id: string;
  identity_scope?: IdentityScope;
  company_id: string;
  email: string;
  identity_id?: never;
  access_id?: never;
  limit?: never;
  cursor?: never;
}

export type FindCompanyGrantParams =
  | FindCompanyGrantBySearchParams
  | FindCompanyGrantByIdentityParams
  | FindCompanyGrantByEmailParams;

export interface StorefrontFindCompanyGrantsParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontCreateCompanyGrantParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  company_id: string;
  invite: CompanyGrantInvite;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
}

export interface StorefrontUpdateCompanyGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
  locations: CompanyGrantLocations;
  valid_until: When;
  status?: { type: "active" } | { type: "disabled" } | null;
}

export interface StorefrontDeleteCompanyGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontResendCompanyInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontFindCompanyAssignableAccessParams {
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

export interface CompanyGrantFindParams {
  space_id: string;
  index: string;
  company_id?: string;
  identity_id?: string;
  access_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontCompanyGrantFindParams extends CompanyGrantFindParams {
  company_id: string;
}
