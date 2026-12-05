import type { EpochMilliseconds } from "./time";
import type { Currency, TimeRange } from "./common";
import type { CheckoutPaymentAction } from "./payment";
import type { CheckoutPaymentChoice } from "./cart";
import type { CheckoutMode } from "./permission";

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
  | { type: "pending" }
  | { type: "reviewing"; mode: CheckoutMode }
  | { type: "consumed"; mode: CheckoutMode; order_id: string; at: EpochMilliseconds }
  | { type: "superseded"; at: EpochMilliseconds };

export interface CartConfirmation {
  id: string;
  cart_id: string;
  status: CartConfirmationStatus;
  confirmed: boolean;
  phone: string | null;
  email: string | null;
  failed_attempts: number;
  attempts_left: number;
  expires_at: EpochMilliseconds;
  challenges: CheckoutChallenge[];
  continuation: string | null;
}

export type CartReview = { type: "direct"; mode: CheckoutMode } | ({ type: "reviewing" } & CartConfirmation);

export type CheckoutSignIn = { type: "none" } | { type: "pending_pin"; session_id: string };

export interface CartLinkPreviewLine {
  service_key: string;
  interval: TimeRange;
}

export interface CartLinkPreview {
  tenant_key: string;
  lines: CartLinkPreviewLine[];
  total: number;
  currency: Currency;
  mode: CheckoutMode;
  expires_at: EpochMilliseconds;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
}

export type CartLinkAcceptance =
  | {
      type: "placed";
      order_id: string;
      number: string;
      payment_action: CheckoutPaymentAction;
      sign_in: CheckoutSignIn;
    }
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

export type CheckoutRefusalCode =
  | "CHECKOUT.NOT_ALLOWED"
  | "CHECKOUT.HOLDER_PUBLIC_ONLY"
  | "CHECKOUT.HOLDER_INACTIVE"
  | "CART.CONFIRMATION_DESTINATION_NOT_OWN";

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
  order_id: string;
  order_token: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  payment: CheckoutPaymentChoice;
}

