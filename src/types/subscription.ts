import type { PlanFeatures } from "./tenant";
import type { EpochMilliseconds } from "./time";
import type {
  CommerceParty,
  Currency,
  Money,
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
import type { UsageWindow, OrderDeliveryDestination } from "./order";
import type { AcceptedPrice, PriceRef, AccessBilling, SubscriptionFeeTax } from "./price";
import type {
  AccessPlanSwitch,
  CancellationSettlement,
  EntitlementDelivery,
  RenewalPolicy,
  MinimumScope,
  GrantUnit,
  ItemReset,
  MeasuredVariant,
  SubscriptionStay,
} from "./accessOffering";

export type SwitchSettlementStatus =
  | { type: "reserved" }
  | { type: "applied"; source_reduction_line_item_id: string }
  | { type: "released" };

export interface SwitchSettlement {
  source_order_id: string;
  source_line_id: string;
  currency: Currency;
  amount_to_apply: number;
  refund_remainder: number;
  status: SwitchSettlementStatus;
}

export type SwitchAdjustmentKind = "prorate_difference" | "waive" | "restart_forfeit" | "restart_apply" | "restart_refund";

export interface SwitchAdjustment {
  kind: SwitchAdjustmentKind;
  settlement: SwitchSettlement | null;
  source_line_id: string;
  from_plan_id: string;
  to_plan_id: string;
  covered_period: { from: EpochMilliseconds; to: EpochMilliseconds };
  effective_at: EpochMilliseconds;
  source_total: number;
  target_total: number;
  charge: number;
  waived: number;
  forfeited: number;
}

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
  | { type: "grant_item_unavailable"; grant_item_id: string }
  | { type: "no_tax_rule"; tax_category_id: string }
  | { type: "document_item_missing"; grant_item_id: string }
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

export interface MinimumDescriptor {
  variants: MeasuredVariant[];
  amount: number;
  unit: GrantUnit;
  scope: MinimumScope;
}

export type UsageSource = { type: "own" } | { type: "continued"; origin_grant_item_id: string };

export type GrantItemType =
  | { type: "get_product"; variant_id: string; quantity: number; delivery: EntitlementDelivery; allocation_weight: number }
  | { type: "rent_product"; variant_id: string; quantity: number; allocation_weight: number; tax_category_id: string }
  | { type: "booking_sessions"; booking_service_ids: string[]; sessions: number; reset: ItemReset; usage: UsageSource }
  | { type: "product_allowance"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset; usage: UsageSource }
  | { type: "purchase_limit"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset; usage: UsageSource }
  | ({ type: "purchase_minimum" } & MinimumDescriptor)
  | { type: "tenant_features"; features: PlanFeatures };

export interface AccessGrantItem {
  id: string;
  space_id: string;
  grant_id: string;
  effective_at?: EpochMilliseconds;
  valid_until?: When;
  type: GrantItemType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface GrantItemUsage {
  grant_item_id: string;
  window: UsageWindow;
  order_subscription_line_item_id: string | null;
  reserved: number;
  used: number;
}

export type SubscriptionRenewal =
  | { type: "never"; access_end: When }
  | {
      type: "every";
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      renewal_end: When;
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
      reset: ItemReset;
    }
  | { type: "product_allowance"; entitlement_id: string; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_limit"; entitlement_id: string; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | ({ type: "purchase_minimum"; entitlement_id: string } & MinimumDescriptor);

export interface SubscriptionDeliveryTerms {
  id: string;
  entitlement_ids: string[];
  destination: OrderDeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  base_fee: number;
}

export interface SubscriptionAssignedTerms {
  plan_id: string;
  assigned_at: EpochMilliseconds;
  by_identity_id: string;
}

export interface SubscriptionPricedTerms {
  plan_id: string;
  renewal: RenewalPolicy;
  fresh_on_switch: boolean;
  restart_commitment: boolean;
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
  access_id: string;
  origin: SubscriptionTermsOrigin;
  billing: AccessBilling;
  stay: SubscriptionStay;
  fee_tax: SubscriptionFeeTax;
  schedule: SubscriptionTermsSchedule;
  features: PlanFeatures | null;
  entitlements: SubscriptionEntitlement[];
}

export type AccessGrantSubscriptionTermsState =
  | { type: "current"; current: SubscriptionTerms }
  | { type: "pending_switch"; current: SubscriptionTerms; next: SubscriptionTerms; pending_card: CardPaymentBinding | null };

export interface SubscriptionTermsEntry {
  terms_id: string;
  offering_id: string;
  terms: SubscriptionTerms;
}

export interface SubscriptionTermsAccessOffering {
  id: string;
  key: string;
  fields: Field[];
}

export interface SubscriptionTermsAccess {
  id: string;
  key: string;
  fields: Field[];
}

export interface SubscriptionTermsDetail extends SubscriptionTermsEntry {
  access_offering: SubscriptionTermsAccessOffering;
  access: SubscriptionTermsAccess;
}

export type SubscriptionTermsState =
  | { type: "current"; current: SubscriptionTermsEntry }
  | { type: "pending_switch"; current: SubscriptionTermsEntry; next: SubscriptionTermsEntry };

export interface Subscription {
  id: string;
  effective_at: EpochMilliseconds;
  valid_until?: When;
  occurrence?: number | null;
  remaining_renewals: number | null;
  switches?: AccessPlanSwitch[];
  items?: AccessGrantItem[];
  usage?: GrantItemUsage[];
  space_id: string;
  offering_id: string;
  access_id: string;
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
  | { type: "switch"; grant_id: string; policy?: AccessPlanSwitch | null }
  | { type: "amend"; grant_id: string; expected_updated_at: EpochMilliseconds; reason: string };

export type StoredSubscriptionStart =
  | Exclude<SubscriptionStart, { type: "switch" }>
  | { type: "switch"; grant_id: string; policy: AccessPlanSwitch | null };

export type ClientSubscriptionStart =
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; grant_id: string; policy: AccessPlanSwitch | null }
  | { type: "amend"; grant_id: string; expected_updated_at: EpochMilliseconds };

export type SubscriptionOccurrence =
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "period"; occurrence_index: number; period: TimeRange };

export interface SubscriptionProductChoice {
  entitlement_id: string;
  variant_id: string;
}


export interface SubscriptionSnapshot {
  fee_tax: SubscriptionFeeTax;
  price: AcceptedPrice;
  unit_price: number;
  id: string;
  plan_id: string;
  renewal: RenewalPolicy;
  offering_id: string;
  access_id: string;
  access_offering_key: string;
  access_key: string;
  fields: Field[];
  billing: AccessBilling;
  stay: SubscriptionStay;
  features: PlanFeatures | null;
  entitlements: SubscriptionEntitlement[];
}

export type ClientSubscriptionEntitlement = {
  [K in SubscriptionEntitlement["type"]]: Omit<Extract<SubscriptionEntitlement, { type: K }>, "allocation_weight">
}[SubscriptionEntitlement["type"]];

export type SubscriptionSelfSnapshot = Omit<
  SubscriptionSnapshot,
  "renewal" | "features" | "price" | "unit_price" | "fee_tax" | "entitlements"
> & { entitlements: ClientSubscriptionEntitlement[] };

export type AccessGrantHistoryType =
  | { type: "replaced"; next_terms_id: string }
  | { type: "withdrawn"; reason: string }
  | { type: "expired"; reason: string };

export interface AccessGrantHistory {
  id: string;
  space_id: string;
  grant_id: string;
  offering_id: string;
  terms_id: string;
  type: AccessGrantHistoryType;
  terms: SubscriptionTerms;
  created_at: EpochMilliseconds;
  access_offering: SubscriptionTermsAccessOffering;
  access: SubscriptionTermsAccess;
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
  space_id: string;
  ids?: string[];
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  offering_id?: string;
  access_id?: string;
  target_tenant_id?: string;
  renewal_type?: "never" | "every";
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetSubscriptionParams {
  space_id: string;
  id: string;
}

export interface AssignSubscriptionParams {
  minimum_amount?: number;
  space_id: string;
  id: string;
  offering_id: string;
  plan_id: string;
  access_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  access_end: When;
  timezone: string;
}

export interface ClientCancelSubscriptionParams extends SubscriptionActionParams {
  horizon: CancelHorizon;
}

export interface ReviewSubscriptionCancellationParams extends ClientCancelSubscriptionParams {
  settlement: CancellationSettlement;
}

export interface SubscriptionCancellationReview {
  effective_at: EpochMilliseconds;
  settlement: CancellationSettlement;
  refund: Money | null;
}

export interface CancelSubscriptionParams extends ClientCancelSubscriptionParams {
  settlement?: CancellationSettlement;
  expected_refund?: Money | null;
}

export interface ScheduleSubscriptionEndParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  end_at: EpochMilliseconds;
  notify_user?: boolean;
}

export interface PauseSubscriptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  resumes: When;
}

export interface SubscriptionActionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SkipNextSubscriptionRenewalParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  occurrence_index: number;
}

export interface SelectSubscriptionPaymentMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  payment_method_id: string;
}

export interface ReviewSwitchSubscriptionParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_id: string;
  price: PriceRef;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
  reason?: string;
}

export interface SwitchSubscriptionParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  target_access_id: string;
  price_id: string;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTerms[];
  reason?: string;
}

export interface RevokeSubscriptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ChangeSubscriptionTermsParams {
  space_id: string;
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
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  cashier_name?: string | null;
}

export interface FindSubscriptionHistoryParams {
  space_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientFindSubscriptionsParams {
  space_id: string;
  index: string;
  company_id?: string;
  company_location_id?: string;
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface SubscriptionFindParams {
  space_id: string;
  index: string;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  offering_id?: string;
  access_id?: string;
  target_tenant_id?: string;
  renewal_type?: "every" | "never";
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface FindClientSubscriptionsParams {
  space_id: string;
  company_id?: string;
  company_location_id?: string;
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetClientSubscriptionParams {
  space_id: string;
  id: string;
}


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
  space_id: string;
  id: string;
  terms_id: string;
}

export interface ClientGetSubscriptionDeliveryOptionsParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  delivery_id: string;
  expected_updated_at: EpochMilliseconds;
  terms_id: string;
  language: string;
  to_access_id: string;
  choices?: SubscriptionProductChoice[];
  price: PriceRef;
  deliveries?: SubscriptionDeliveryTerms[];
}

export interface SubscriptionSwitchReview {
  policy: AccessPlanSwitch | null;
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
  minimum_amount?: number;
  plan_id?: string;
  offering_id: string;
  access_id: string;
  language: string;
  tier?: string;
  email?: string;
}

export type ClientJoinFreeSubscriptionParams = JoinFreeSubscriptionParams & {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
};

export type JoinFreeSubscriptionResult =
  | { type: "joined"; order_id: string }
  | { type: "already_subscribed"; grant_id: string };

export interface RequestNewsletterCodeParams {
  contact: EmailContact;
}

export type ClientRequestNewsletterCodeParams = RequestNewsletterCodeParams & {
  space_id: string;
};

export type RequestNewsletterCodeResult = { type: "code_sent" } | { type: "verified" };

export type JoinNewsletterParams = JoinFreeSubscriptionParams & {
  email: string;
  code?: string;
};

export type ClientJoinNewsletterParams = JoinNewsletterParams & {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
};

export interface VerifiedJoinContact {
  contact: EmailContact;
}
