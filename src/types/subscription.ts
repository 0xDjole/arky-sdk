import type { EpochMilliseconds } from "./time";
import type {
  CommerceParty,
  Currency,
  EmailContact,
  OptionalAddress,
  PostalAddressInput,
  PurchaseOrder,
  TimeRange,
  When,
} from "./common";
import { ArkyError } from "./apiError";
import type { SubscriptionDeliveryRateOffer } from "./cart";
import type { Field } from "./field";
import type { OrderDeliveryDestination } from "./order";
import type { AcceptedPrice, PriceRef, RoleBilling, SubscriptionFeeTax } from "./price";
import type {
  EntitlementDelivery,
  MinimumCounts,
  MinimumScope,
  SessionReset,
  SubscriptionStay,
} from "./roleGroup";

export interface CardPaymentBinding {
  payment_method_id: string;
  accepted_at: EpochMilliseconds;
}

export type SubscriptionPaymentMethod =
  | { type: "none" }
  | { type: "card"; binding: CardPaymentBinding };

export type SubscriptionNeverStatus =
  | { type: "awaiting_activation" }
  | { type: "active"; access_end: When }
  | { type: "cancelled"; ended_at: EpochMilliseconds };

export type SubscriptionBlockCause =
  | { type: "period_missed" }
  | { type: "order_unpaid"; order_id: string }
  | { type: "payment_method_not_ready" }
  | { type: "company_not_active" }
  | { type: "company_location_not_active" }
  | { type: "purchase_order_number_required" }
  | { type: "entitlement_unavailable"; entitlement_id: string }
  | { type: "no_tax_rule"; tax_category_id: string }
  | { type: "document_item_missing"; entitlement_id: string }
  | { type: "fee_document_item_missing" }
  | { type: "delivery_document_item_missing"; shipping_method_id: string }
  | { type: "no_fiscal_label"; tax_category_id: string }
  | { type: "place_of_sale_required" }
  | { type: "renewal_refused"; code: string };

export type SubscriptionPauseCause =
  | { type: "requested"; reason: string; resumes: When }
  | { type: "renewal_unpaid"; order_id: string };

export type SubscriptionEveryStatus =
  | { type: "awaiting_activation" }
  | { type: "active"; renewal_end: When }
  | { type: "blocked"; cause: SubscriptionBlockCause; blocked_at: EpochMilliseconds; renewal_end: When }
  | { type: "paused"; cause: SubscriptionPauseCause; paused_at: EpochMilliseconds; renewal_end: When }
  | { type: "cancelled"; ended_at: EpochMilliseconds };

export interface SubscriptionSessions {
  entitlement_id: string;
  used: number;
}

export interface SubscriptionPeriodSessions {
  order_subscription_line_item_id: string;
  entitlement_id: string;
  used: number;
}

export type RoleGrantSubscriptionRenewal =
  | { type: "never"; status: SubscriptionNeverStatus; sessions_used: SubscriptionSessions[] }
  | {
      type: "every";
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      status: SubscriptionEveryStatus;
      sessions_used: SubscriptionPeriodSessions[];
    };

export type SubscriptionRenewal =
  | { type: "never"; access_end: When; sessions_used: SubscriptionSessions[] }
  | {
      type: "every";
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      renewal_end: When;
      sessions_used: SubscriptionPeriodSessions[];
    };

export type SubscriptionStatus =
  | { type: "awaiting_activation" }
  | { type: "active" }
  | { type: "blocked"; cause: SubscriptionBlockCause; blocked_at: EpochMilliseconds }
  | { type: "paused"; cause: SubscriptionPauseCause; paused_at: EpochMilliseconds }
  | { type: "cancelled"; ended_at: EpochMilliseconds };

export type SubscriptionTarget =
  | { type: "self_subject" }
  | { type: "tenant"; target_tenant_id: string };

export type SubscriptionTermsSchedule =
  | { type: "never"; effective_at: EpochMilliseconds; timezone: string }
  | {
      type: "every";
      effective_from_occurrence: number;
      timezone: string;
      anchor: EpochMilliseconds;
      anchor_occurrence_index: number;
    };

export type SubscriptionEntitlement =
  | {
      type: "get_product";
      entitlement_id: string;
      variant_id: string;
      quantity: number;
      delivery: EntitlementDelivery;
      allocation_weight: number;
    }
  | {
      type: "rent_product";
      entitlement_id: string;
      variant_id: string;
      quantity: number;
      allocation_weight: number;
      tax_category_id: string;
    }
  | {
      type: "booking_sessions";
      entitlement_id: string;
      booking_service_ids: string[];
      sessions: number;
      reset: SessionReset;
    }
  | {
      type: "purchase_minimum";
      entitlement_id: string;
      quantity: number;
      counts: MinimumCounts;
      scope: MinimumScope;
    };

export interface SubscriptionDeliveryTerms {
  id: string;
  entitlement_ids: string[];
  destination: OrderDeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  base_fee: number;
}

export interface SubscriptionAssignedTerms {
  assigned_at: EpochMilliseconds;
  by_identity_id: string;
}

export interface SubscriptionPricedTerms {
  price: AcceptedPrice;
  unit_price: number;
  quantity: number;
  deliveries: SubscriptionDeliveryTerms[];
  billing_address: OptionalAddress;
  purchase_order: PurchaseOrder;
}

export type SubscriptionTermsOrigin =
  | { type: "assigned"; assigned: SubscriptionAssignedTerms }
  | { type: "priced"; priced: SubscriptionPricedTerms };

export interface SubscriptionTerms {
  role_id: string;
  origin: SubscriptionTermsOrigin;
  billing: RoleBilling;
  stay: SubscriptionStay;
  fee_tax: SubscriptionFeeTax;
  schedule: SubscriptionTermsSchedule;
  entitlements: SubscriptionEntitlement[];
}

export type RoleGrantSubscriptionTermsState =
  | { type: "current"; current: SubscriptionTerms }
  | { type: "pending_switch"; current: SubscriptionTerms; next: SubscriptionTerms };

export interface SubscriptionTermsEntry {
  terms_id: string;
  role_group_id: string;
  terms: SubscriptionTerms;
}

export interface SubscriptionTermsRoleGroup {
  id: string;
  key: string;
  fields: Field[];
}

export interface SubscriptionTermsRole {
  id: string;
  key: string;
  fields: Field[];
}

export interface SubscriptionTermsDetail extends SubscriptionTermsEntry {
  role_group: SubscriptionTermsRoleGroup;
  role: SubscriptionTermsRole;
}

export type SubscriptionTermsState =
  | { type: "current"; current: SubscriptionTermsEntry }
  | { type: "pending_switch"; current: SubscriptionTermsEntry; next: SubscriptionTermsEntry };

export interface Subscription {
  id: string;
  tenant_id: string;
  role_group_id: string;
  role_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  renewal: SubscriptionRenewal;
  status: SubscriptionStatus;
  terms: SubscriptionTermsState;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SubscriptionDetail extends Subscription {
  end: When;
}

export interface SubscriptionListItem extends Subscription {
  first_order_id: string | null;
  end: When;
}

export type SubscriptionStatusName =
  | "awaiting_activation"
  | "active"
  | "blocked"
  | "paused"
  | "cancelled";

export type ClientSubscription = Subscription;

export type ClientSubscriptionDetail = SubscriptionDetail;

export type SubscriptionStart =
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; role_grant_id: string }
  | { type: "amend"; role_grant_id: string; expected_updated_at: EpochMilliseconds; reason: string };

export type ClientSubscriptionStart =
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; role_grant_id: string }
  | { type: "amend"; role_grant_id: string; expected_updated_at: EpochMilliseconds };

export type SubscriptionOccurrence =
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "period"; occurrence_index: number; period: TimeRange };

export interface SubscriptionProductChoice {
  entitlement_id: string;
  variant_id: string;
}


export interface SubscriptionSnapshot {
  id: string;
  role_group_id: string;
  role_id: string;
  role_group_key: string;
  role_key: string;
  fields: Field[];
  billing: RoleBilling;
  stay: SubscriptionStay;
  entitlements: SubscriptionEntitlement[];
}

export type SubscriptionSelfSnapshot = SubscriptionSnapshot;

export type RoleGrantHistoryType =
  | { type: "replaced"; next_terms_id: string }
  | { type: "withdrawn"; reason: string }
  | { type: "expired"; reason: string };

export interface RoleGrantHistory {
  id: string;
  tenant_id: string;
  role_grant_id: string;
  role_group_id: string;
  terms_id: string;
  type: RoleGrantHistoryType;
  terms: SubscriptionTerms;
  created_at: EpochMilliseconds;
  role_group: SubscriptionTermsRoleGroup;
  role: SubscriptionTermsRole;
}

export interface SubscriptionDeliveryOptions {
  subscription: ClientSubscription;
  terms_id: string;
  delivery_id: string;
  language: string;
  currency: Currency;
  destination: OrderDeliveryDestination;
  offers: SubscriptionDeliveryRateOffer[];
}

export type CancelHorizon = { type: "immediate" } | { type: "period_end" };

export interface FindSubscriptionsParams {
  tenant_id: string;
  ids?: string[];
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  role_group_id?: string;
  role_id?: string;
  target_tenant_id?: string;
  renewal_type?: "never" | "every";
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetSubscriptionParams {
  tenant_id: string;
  id: string;
}

export interface AssignSubscriptionParams {
  tenant_id: string;
  id: string;
  role_group_id: string;
  role_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  access_end: When;
  timezone: string;
}

export interface CancelSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  horizon: CancelHorizon;
}

export interface ScheduleSubscriptionEndParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  end_at: EpochMilliseconds;
  notify_user?: boolean;
}

export interface PauseSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  resumes: When;
}

export interface SubscriptionActionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SkipNextSubscriptionRenewalParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  occurrence_index: number;
}

export interface SelectSubscriptionPaymentMethodParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  payment_method_id: string;
}

export interface ReviewSwitchSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_id: string;
  price: PriceRef;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
  reason?: string;
}

export interface SwitchSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  target_role_id: string;
  price_id: string;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
  reason?: string;
}

export interface RevokeSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ChangeSubscriptionTermsParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  quantity: number;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
  billing_address: PostalAddressInput | null;
  purchase_order: PurchaseOrder;
  reason: string;
}

export interface WithdrawSubscriptionTermsParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  cashier_name?: string | null;
}

export interface FindSubscriptionHistoryParams {
  tenant_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export type ClientFindSubscriptionsParams = FindClientSubscriptionsParams;

export type ClientGetSubscriptionParams = GetClientSubscriptionParams;

export interface FindClientSubscriptionsParams {
  tenant_id: string;
  company_id?: string;
  company_location_id?: string;
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetClientSubscriptionParams {
  tenant_id: string;
  id: string;
}

export interface ClientCancelSubscriptionParams extends CancelSubscriptionParams {}


export interface ClientPauseSubscriptionParams extends PauseSubscriptionParams {}

export interface ClientSubscriptionActionParams extends SubscriptionActionParams {}

export interface ClientSkipNextSubscriptionRenewalParams extends SkipNextSubscriptionRenewalParams {}

export interface ClientSelectSubscriptionPaymentMethodParams extends SelectSubscriptionPaymentMethodParams {}

export interface ClientReviewSwitchSubscriptionParams extends ReviewSwitchSubscriptionParams {}

export interface ClientSwitchSubscriptionParams extends SwitchSubscriptionParams {}

export interface ClientChangeSubscriptionTermsParams extends ChangeSubscriptionTermsParams {}

export type ClientWithdrawSubscriptionTermsParams = Omit<WithdrawSubscriptionTermsParams, "cashier_name">;

export interface ClientFindSubscriptionHistoryParams extends FindSubscriptionHistoryParams {}

export interface ClientGetSubscriptionTermsParams {
  tenant_id: string;
  id: string;
  terms_id: string;
}

export interface ClientGetSubscriptionDeliveryOptionsParams {
  tenant_id: string;
  id: string;
  delivery_id: string;
  expected_updated_at: EpochMilliseconds;
  terms_id: string;
  language: string;
  to_role_id: string;
  choices?: SubscriptionProductChoice[];
  price: PriceRef;
  deliveries?: SubscriptionDeliveryTerms[];
}

export interface SubscriptionSwitchReview {
  current_terms: SubscriptionTerms;
  next_terms: SubscriptionTerms;
  immediate_charge: number | null;
}

export interface SubscriptionTermsChange {
  subscription: Subscription;
  current_terms_id: string;
  next_terms_id: string | null;
  withdrawn_terms_id: string | null;
  immediate: boolean;
  prorated_charge: number | null;
}

export type SubscriptionJoinErrorCode =
  | "sign_in_required"
  | "email_mismatch"
  | "cannot_join_from_site"
  | "not_free"
  | "sign_up_expired";

const joinErrorBrand = Symbol.for("arky.commerce.SubscriptionJoinError");

export class SubscriptionJoinError extends ArkyError {
  readonly name: string = "SubscriptionJoinError";
  readonly [joinErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && joinErrorBrand in value;
  }

  constructor(
    readonly code: SubscriptionJoinErrorCode,
    message: string,
  ) {
    super(code, message);
  }
}

export interface JoinFreeSubscriptionParams {
  role_group_id: string;
  role_id: string;
  language: string;
  tier?: string;
  email?: string;
}

export type ClientJoinFreeSubscriptionParams = JoinFreeSubscriptionParams & {
  tenant_id: string;
  sales_channel_id: string;
  market_id: string;
};

export type JoinFreeSubscriptionResult =
  | { type: "joined"; order_id: string }
  | { type: "already_subscribed"; role_grant_id: string };

export interface RequestNewsletterCodeParams {
  contact: EmailContact;
}

export type ClientRequestNewsletterCodeParams = RequestNewsletterCodeParams & {
  tenant_id: string;
};

export type RequestNewsletterCodeResult = { type: "code_sent" } | { type: "verified" };

export type JoinNewsletterParams = JoinFreeSubscriptionParams & {
  email: string;
  code?: string;
};

export type ClientJoinNewsletterParams = JoinNewsletterParams & {
  tenant_id: string;
  sales_channel_id: string;
  market_id: string;
};

export interface VerifiedJoinContact {
  contact: EmailContact;
}
