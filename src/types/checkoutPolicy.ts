import type { EpochMilliseconds } from "./time";
import type { Currency, TimeRange } from "./common";
import type { CheckoutPaymentAction } from "./payment";
import type { CheckoutPaymentChoice } from "./cart";

export type CheckoutProof =
  | { type: "verified" }
  | { type: "fresh" }
  | { type: "code" }
  | { type: "link" }
  | { type: "link_then_code" };

export type CheckoutRequirement =
  | { type: "deny" }
  | { type: "allow" }
  | { type: "phone"; proof: CheckoutProof }
  | { type: "email"; proof: CheckoutProof }
  | { type: "either"; phone: CheckoutProof; email: CheckoutProof }
  | { type: "both"; phone: CheckoutProof; email: CheckoutProof }
  | { type: "both_verified_and_either"; phone: CheckoutProof; email: CheckoutProof };

export type CheckoutRule =
  | { type: "guest_neither"; requirement: CheckoutRequirement }
  | { type: "guest_email"; requirement: CheckoutRequirement }
  | { type: "guest_phone"; requirement: CheckoutRequirement }
  | { type: "guest_both"; requirement: CheckoutRequirement }
  | { type: "tenant_user_email"; requirement: CheckoutRequirement }
  | { type: "tenant_user_phone"; requirement: CheckoutRequirement }
  | { type: "tenant_user_both"; requirement: CheckoutRequirement }
  | { type: "network_user_email"; requirement: CheckoutRequirement }
  | { type: "network_user_phone"; requirement: CheckoutRequirement }
  | { type: "network_user_both"; requirement: CheckoutRequirement };

export type CheckoutRuleTypeName = CheckoutRule["type"];

export type CheckoutGuestOwner = { type: "guest" } | { type: "network_phone" };

export type NetworkCheckout =
  | { type: "locked"; rules: CheckoutRule[]; guest_order_owner: CheckoutGuestOwner }
  | { type: "default"; rules: CheckoutRule[]; guest_order_owner: CheckoutGuestOwner };

export type TenantCheckout =
  | { type: "inherit_network" }
  | { type: "custom"; rules: CheckoutRule[]; guest_order_owner: CheckoutGuestOwner };

export type CheckoutPolicyOwner =
  | { type: "network_locked"; network_id: string }
  | { type: "network_default"; network_id: string }
  | { type: "tenant"; tenant_id: string };

export type TenantCheckoutOverride = { type: "none" } | { type: "active" } | { type: "dormant" };

export interface TenantCheckoutSettings {
  tenant_id: string;
  owner: CheckoutPolicyOwner;
  rules: CheckoutRule[];
  guest_order_owner: CheckoutGuestOwner;
  checkout: TenantCheckout;
  tenant_override: TenantCheckoutOverride;
  updated_at: EpochMilliseconds;
}

export interface GetTenantCheckoutParams {
  tenant_id: string;
}

export interface ReplaceTenantCheckoutParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  checkout: TenantCheckout;
}

export interface ReplaceNetworkCheckoutParams {
  network_id: string;
  expected_updated_at: EpochMilliseconds;
  checkout: NetworkCheckout;
}

export type CheckoutBuyerCase =
  | { type: "guest_neither" }
  | { type: "guest_email" }
  | { type: "guest_phone" }
  | { type: "guest_both" }
  | { type: "tenant_user_email" }
  | { type: "tenant_user_phone" }
  | { type: "tenant_user_both" }
  | { type: "network_user_email" }
  | { type: "network_user_phone" }
  | { type: "network_user_both" };

export type CheckoutRequirementStatus = { type: "closed" } | { type: "pending" } | { type: "met" };

export type CheckoutChallengeMethod =
  | { type: "phone_code" }
  | { type: "phone_link" }
  | { type: "email_code" }
  | { type: "email_link" };

export type CheckoutChallengePurpose =
  | { type: "guest_precheck" }
  | { type: "review_access" }
  | { type: "checkout" }
  | { type: "checkout_after_link"; link_challenge_id: string };

export type CheckoutChallengeStatus =
  | { type: "pending" }
  | { type: "proved"; at: EpochMilliseconds }
  | { type: "superseded"; at: EpochMilliseconds };

export interface CheckoutChallenge {
  id: string;
  purpose: CheckoutChallengePurpose;
  method: CheckoutChallengeMethod;
  destination: string;
  issued_at: EpochMilliseconds;
  expires_at: EpochMilliseconds;
  status: CheckoutChallengeStatus;
}

export type CartConfirmationStatus =
  | { type: "guest_precheck" }
  | { type: "reviewing"; buyer_case: CheckoutBuyerCase; requirement: CheckoutRequirement }
  | { type: "consumed"; order_id: string; at: EpochMilliseconds }
  | { type: "superseded"; at: EpochMilliseconds };

export interface CartConfirmation {
  id: string;
  cart_id: string;
  status: CartConfirmationStatus;
  requirement_status: CheckoutRequirementStatus;
  guest_order_owner: CheckoutGuestOwner | null;
  phone: string | null;
  email: string | null;
  failed_attempts: number;
  attempts_left: number;
  expires_at: EpochMilliseconds;
  challenges: CheckoutChallenge[];
  continuation: string | null;
}

export type CartReview = { type: "direct"; rule: CheckoutRule } | ({ type: "reviewing" } & CartConfirmation);

export interface CartLinkPreviewLine {
  service_key: string;
  interval: TimeRange;
}

export type CartLinkNextStep = { type: "confirm" } | { type: "request_code" };

export interface CartLinkPreview {
  clinic: string;
  lines: CartLinkPreviewLine[];
  total: number;
  currency: Currency;
  expires_at: EpochMilliseconds;
  guest_order_owner: CheckoutGuestOwner | null;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  next_step: CartLinkNextStep;
}

export type CartLinkAcceptance =
  | { type: "placed"; order_id: string; number: string; payment_action: CheckoutPaymentAction }
  | ({ type: "continue" } & CartConfirmation);

export interface CartConfirmationProof {
  confirmation_id: string;
  code: string | null;
  continuation: string | null;
}

export type CartConfirmationRefusalCode =
  | "CART.CONFIRMATION_CLOSED"
  | "CART.CONFIRMATION_REQUIRED"
  | "CART.CONFIRMATION_CHANGED"
  | "CART.CONFIRMATION_EXPIRED"
  | "CART.CONFIRMATION_LOCKED"
  | "CART.CONFIRMATION_CODE_WRONG"
  | "CART.CONFIRMATION_METHOD_REFUSED"
  | "CART.CONFIRMATION_DESTINATION_MISSING"
  | "CART.CONFIRMATION_SEND_LIMIT"
  | "CART.CONFIRMATION_WORDING_MISSING"
  | "CART.CONFIRMATION_PATIENT_REFUSED"
  | "CART.CONFIRMATION_PUBLIC_ONLY"
  | "CART.CONFIRMATION_SIGN_IN_AGAIN"
  | "CART.CONFIRMATION_LINK_UNAVAILABLE";

export interface ReviewCartParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  phone: string | null;
  email: string | null;
}

export interface IssueCartChallengeParams {
  tenant_id: string;
  id: string;
  confirmation_id: string;
  method: CheckoutChallengeMethod;
  language: string;
  turnstile_token: string | null;
}

export interface StorefrontPrecheckCartParams {
  id: string;
  token?: string | null;
  phone: string | null;
  email: string | null;
}

export interface StorefrontReviewCartParams {
  id: string;
  token?: string | null;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  phone: string | null;
  email: string | null;
}

export interface StorefrontIssueCartChallengeParams {
  id: string;
  token?: string | null;
  confirmation_id: string;
  method: CheckoutChallengeMethod;
  language: string;
  turnstile_token: string | null;
}

export interface StorefrontProveCartCodeParams {
  id: string;
  token?: string | null;
  confirmation_id: string;
  code: string;
  continuation: string | null;
}

export interface StorefrontPreviewCartLinkParams {
  token: string;
  language: string;
}

export interface StorefrontAcceptCartLinkParams {
  token: string;
  continuation: string | null;
  turnstile_token: string | null;
  order_id: string;
  order_token: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  payment: CheckoutPaymentChoice;
}

export interface StorefrontRequestCartLinkCodeParams {
  continuation: string;
  language: string;
  turnstile_token: string | null;
}

export interface StorefrontAcceptCartContinuationParams {
  continuation: string;
  code: string | null;
  order_id: string;
  order_token: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  payment: CheckoutPaymentChoice;
}
