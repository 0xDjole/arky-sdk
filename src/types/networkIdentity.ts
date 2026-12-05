import type { TimeRange } from "./common";
import type { StorefrontOrderBookingLineStatus } from "./order";
import type { TokenSet } from "./httpClient";
import type { ChallengeChannel } from "./session";

export interface NetworkIdentitySignedIn {
  id: string;
  identity_id: string;
}

export interface NetworkIdentityCredentials {
  getTokens(): TokenSet | null;
  refresh(expected: TokenSet | null): Promise<void>;
}

export interface NetworkIdentityStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface NetworkIdentityConfig {
  apiUrl: string;
  networkId: string;
  sessionStorage?: NetworkIdentityStorage;
}

export type NetworkIdentityLogoutResult =
  | { type: "ended"; session_id: string }
  | { type: "unconfirmed"; session_id: string }
  | { type: "local_only" };

export interface RequestNetworkSignInCodeParams {
  session_id: string;
  channel: ChallengeChannel;
}

export interface VerifyNetworkSignInCodeParams {
  session_id: string;
  code: string;
}

export interface VerifyNetworkRecoveryParams {
  session_id: string;
  code: string;
}

export interface EnterNetworkSignInPinParams {
  session_id: string;
  pin: string;
}

export interface NetworkIdentityBooking {
  tenant_id: string;
  order_id: string;
  order_booking_line_item_id: string;
  interval: TimeRange;
  status: StorefrontOrderBookingLineStatus;
}

export interface FindNetworkIdentityBookingsParams {
  limit?: number;
  cursor?: string | null;
}
