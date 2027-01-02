import type { EpochMilliseconds } from "./time";
import type { Currency, PurchaseOrder, TimeRange } from "./common";
import type { CheckoutPaymentAction, StorefrontPaymentMethodSetupStart } from "./payment";
import type { CheckoutPaymentChoice } from "./cart";
import type { CheckoutMode } from "./permission";
import type { RefusalCodeFor } from "./refusalCodes";

export type CheckoutCodeMethod =
  | { type: "phone_code" }
  | { type: "phone_link" }
  | { type: "email_code" }
  | { type: "email_link" };

export type CheckoutCodePurpose =
  | { type: "precheck" }
  | { type: "review_access" }
  | { type: "checkout" };

export type CheckoutCodeStatus =
  | { type: "pending" }
  | { type: "proved"; at: EpochMilliseconds }
  | { type: "superseded"; at: EpochMilliseconds };

export interface CheckoutCode {
  id: string;
  purpose: CheckoutCodePurpose;
  method: CheckoutCodeMethod;
  destination: string;
  issued_at: EpochMilliseconds;
  expires_at: EpochMilliseconds;
  status: CheckoutCodeStatus;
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
  phone_confirmed: boolean;
  email_confirmed: boolean;
  phone: string | null;
  email: string | null;
  failed_attempts: number;
  attempts_left: number;
  expires_at: EpochMilliseconds;
  challenges: CheckoutCode[];
  continuation: string | null;
}

export type CartReview = { type: "direct"; mode: CheckoutMode } | ({ type: "reviewing" } & CartConfirmation);

export type CheckoutSignIn =
  | { type: "none" }
  | { type: "pending_pin"; session_id: string }
  | { type: "visitor_ended" };

export interface CartLinkPreviewLine {
  booking_offering_id: string;
  booking_service_id: string;
  interval: TimeRange;
}

export interface CartLinkPreview {
  space_key: string;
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
      cart_id: string;
      payment_id: string | null;
      payment_action: CheckoutPaymentAction;
      payment_method_id: string | null;
      payment_method_setup: StorefrontPaymentMethodSetupStart | null;
      sign_in: CheckoutSignIn;
    }
  | ({ type: "continue" } & CartConfirmation);

export interface CartConfirmationProof {
  confirmation_id: string;
  challenge_id?: string | null;
  code: string | null;
  continuation: string | null;
}

export interface IdentityCartConfirmation {
  id: string;
  space_id: string;
  space_key: string;
  cart_id: string;
  phone: string | null;
  email: string | null;
  lines: CartLinkPreviewLine[];
  total: number;
  currency: Currency;
  mode: CheckoutMode;
  expires_at: EpochMilliseconds;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
}

export interface IdentityCartConfirmations {
  items: IdentityCartConfirmation[];
}

export interface FindIdentityCartConfirmationsParams {
  language: string;
}

export interface AcceptIdentityCartConfirmationParams {
  id: string;
  order_id: string;
  order_token: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  purchase_order: PurchaseOrder;
  payment: CheckoutPaymentChoice;
}

export interface DeclineIdentityCartConfirmationParams {
  id: string;
}

export type CartConfirmationRefusalCode =
  | "CART.CONFIRMATION_REQUIRED"
  | "CART.CONFIRMATION_CHANGED"
  | "CART.CONFIRMATION_EXPIRED"
  | "CART.CONFIRMATION_LOCKED"
  | "CART.CONFIRMATION_CODE_WRONG"
  | "CART.CONFIRMATION_METHOD_REFUSED"
  | "CART.CONFIRMATION_DESTINATION_MISSING"
  | "CART.CONFIRMATION_SEND_LIMIT"
  | "CART.CONFIRMATION_WORDING_MISSING"
  | "CART.CONFIRMATION_LINK_UNAVAILABLE"
  | "CART.CONFIRMATION_SIGNED_IN_LINK";

export type CheckoutRefusalCode = RefusalCodeFor<"CHECKOUT"> | "CART.CONFIRMATION_DESTINATION_NOT_OWN";

export interface ReviewCartParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  phone: string | null;
  email: string | null;
}

export interface IssueCartCodeParams {
  space_id: string;
  id: string;
  confirmation_id: string;
  method: CheckoutCodeMethod;
  language: string;
  continuation?: string | null;
}

export interface ProveCartCodeParams {
  space_id: string;
  id: string;
  confirmation_id: string;
  challenge_id?: string | null;
  code: string;
  continuation: string | null;
}

export interface StorefrontPrecheckCartParams {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
  phone: string | null;
  email: string | null;
}

export interface StorefrontReviewCartParams {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  phone: string | null;
  email: string | null;
}

export interface StorefrontIssueCartCodeParams {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
  confirmation_id: string;
  method: CheckoutCodeMethod;
  language: string;
  continuation?: string | null;
}

export interface StorefrontProveCartCodeParams {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
  confirmation_id: string;
  challenge_id?: string | null;
  code: string;
  continuation: string | null;
}

export interface StorefrontPreviewCartLinkParams {
  space_id: string;
  token: string;
  sales_channel_id: string;
  market_id?: string;
  language: string;
}

export interface StorefrontAcceptCartLinkParams {
  space_id: string;
  token: string;
  sales_channel_id: string;
  market_id?: string;
  continuation: string | null;
  order_id: string;
  order_token: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  purchase_order: PurchaseOrder;
  payment: CheckoutPaymentChoice;
}

