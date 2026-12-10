import type { EpochMilliseconds } from "./time";
import type {
  CommerceParty,
  EmailContact,
  OptionalAddress,
  PurchaseOrder,
  SortDirection,
  When,
} from "./common";
import { ArkyError } from "./apiError";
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
import type { ShippingRateCondition } from "./shipping";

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

export type SubscriptionRenewal =
  | { type: "never"; status: SubscriptionNeverStatus; sessions_used: SubscriptionSessions[] }
  | {
      type: "every";
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      status: SubscriptionEveryStatus;
      sessions_used: SubscriptionPeriodSessions[];
    };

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

export type SubscriptionTermsState =
  | { type: "current"; current: SubscriptionTerms }
  | { type: "pending_switch"; current: SubscriptionTerms; next: SubscriptionTerms };

export interface Subscription {
  id: string;
  tenant_id: string;
  role_group_id: string;
  role_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  renewal: SubscriptionRenewal;
  terms: SubscriptionTermsState;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type SubscriptionStatusName =
  | "awaiting_activation"
  | "active"
  | "blocked"
  | "paused"
  | "cancelled";

export type ClientSubscription = Subscription;

export type SubscriptionStart =
  | { type: "asap" }
  | { type: "at"; start_at: EpochMilliseconds }
  | { type: "after_current"; switching_role_grant_id: string };

export type ClientSubscriptionStart = SubscriptionStart;

export type SubscriptionOccurrence =
  | { type: "never" }
  | {
      type: "every";
      occurrence_index: number;
      starts_at: EpochMilliseconds;
      ends_at: EpochMilliseconds;
    };

export interface SubscriptionProductChoice {
  entitlement_id: string;
  variant_id: string;
}

export interface SubscriptionCard {
  id: string;
  provider: string;
  last4: string | null;
  brand: string | null;
  exp_month: number | null;
  exp_year: number | null;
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

export interface RoleGrantHistory {
  id: string;
  role_grant_id: string;
  type: "terms_assigned" | "terms_switched" | "terms_changed" | "paused" | "resumed" | "blocked" | "cancelled";
  terms_id: string | null;
  reason: string | null;
  at: EpochMilliseconds;
}

export interface SubscriptionDeliveryOption {
  shipping_method_id: string;
  shipping_method_key: string;
  shipping_method_fields: Field[];
  rate_id: string;
  amount: number | null;
  conditions: ShippingRateCondition[];
}

export interface FindSubscriptionsParams {
  tenant_id: string;
  role_group_id?: string;
  role_id?: string;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  status?: SubscriptionStatusName;
  renewal_type?: "never" | "every";
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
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
  target?: SubscriptionTarget;
  effective_at?: EpochMilliseconds;
  timezone?: string;
}

export interface CancelSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason?: string;
}

export interface ScheduleSubscriptionEndParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason?: string;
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
  payment_method: SubscriptionPaymentMethod;
}

export interface SwitchSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_id: string;
  price: PriceRef;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
}

export interface RevokeSubscriptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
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
  role_group_id?: string;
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

export interface ClientScheduleSubscriptionEndParams extends ScheduleSubscriptionEndParams {}

export interface ClientPauseSubscriptionParams extends PauseSubscriptionParams {}

export interface ClientSubscriptionActionParams extends SubscriptionActionParams {}

export interface ClientSkipNextSubscriptionRenewalParams extends SkipNextSubscriptionRenewalParams {}

export interface ClientSelectSubscriptionPaymentMethodParams extends SelectSubscriptionPaymentMethodParams {}

export interface ClientSwitchSubscriptionParams extends SwitchSubscriptionParams {}

export interface ClientFindSubscriptionHistoryParams extends FindSubscriptionHistoryParams {}

export interface ClientGetSubscriptionDeliveryOptionsParams {
  tenant_id: string;
  id: string;
  delivery_id: string;
}

export interface SubscriptionSwitchReview {
  current_terms: SubscriptionTerms;
  next_terms: SubscriptionTerms;
  immediate_charge: number | null;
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
