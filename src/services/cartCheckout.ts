import { isOrderToken, retainOrderToken } from "../utils/orderToken";
import { reportHookFailure } from "./createHttpClient";
import { oneContext } from "./sessionLock";
import type { RequestOptions, RequestSuccessContext } from "../types/httpClient";
import type { PurchaseOrder } from "../types/common";
import type { CheckoutSavePaymentMethod, StorefrontCartQuote, StorefrontCheckoutAcceptance } from "../types/cart";
import type { CartConfirmationProof } from "../types/checkoutPolicy";
import type { CartCheckoutRequest, CartCheckoutSubmission, CartCheckoutTransport } from "../types/cartCheckout";
import { CartPresentationChangedError } from "../types/cartCheckout";
import { isCanonicalId } from "../utils/ids";
import { isE164Number } from "../utils/phone";
import { isRecord } from "../utils/record";
import {
  clearDurableRequest,
  DurableRequestError,
  durableRequestKeys,
  durableRequestPayload,
  getOrCreateDurableRequest,
  readDurableRequest,
  refusalClearsKeptRequest,
  withDurableRequestLock,
  type DurableRequest,
} from "../utils/durableRequest";

const label = "Cart checkout";

function slotKey(scope: string, slot: string | null): string {
  const shared = `arky:cart-checkout:v7:${encodeURIComponent(scope)}`;
  return slot === null ? shared : `${shared}:${encodeURIComponent(slot)}`;
}

export type CartMutationTarget =
  | { type: "cart"; cart_id: string }
  | { type: "new_cart"; slot: string };

export interface CartCheckoutViewer {
  identityId: string | null;
  knownIdentityIds: readonly string[];
}

function scopeLockKey(scope: string): string {
  return slotKey(scope, null);
}

export function availableLocalStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function skipDurableCheckout(): boolean {
  return oneContext() && availableLocalStorage() === null;
}

function ownerKey(key: string): string {
  return `arky:cart-checkout-owner:v1:${key.slice("arky:cart-checkout:v7:".length)}`;
}

function writeCheckoutOwner(key: string, identityId: string | null | undefined): void {
  if (!identityId) return;
  let storage: Storage | undefined;
  try {
    storage = globalThis.localStorage;
  } catch {
    throw new DurableRequestError("storage", `Cannot safely start ${label} because its durable request state cannot be saved`);
  }
  if (!storage) return;
  try {
    storage.setItem(ownerKey(key), identityId);
  } catch {
    throw new DurableRequestError("storage", `Cannot safely start ${label} because its durable request state cannot be saved`);
  }
}

function clearCheckoutOwner(key: string): void {
  const storage = availableLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(ownerKey(key));
  } catch {
  }
}

function isOwnedByViewer(key: string, viewer?: CartCheckoutViewer): boolean {
  if (!viewer) return true;
  let storage: Storage | undefined;
  try {
    storage = globalThis.localStorage;
  } catch {
    throw new DurableRequestError("storage", `Cannot safely start ${label} because its durable request state cannot be read`);
  }
  if (!storage) return true;
  let owner: string | null;
  try {
    owner = storage.getItem(ownerKey(key));
  } catch {
    throw new DurableRequestError("storage", `Cannot safely start ${label} because its durable request state cannot be read`);
  }
  if (owner === null) return true;
  return viewer.knownIdentityIds.includes(owner);
}

interface KeptCheckout {
  key: string;
  request: CartCheckoutRequest;
}

function text(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maximum && value === value.trim();
}

function contactEmail(value: unknown): CartCheckoutRequest["contact_email"] | undefined {
  if (value === null) return null;
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 2 ||
    !text(value.email, 254) ||
    new TextEncoder().encode(value.email).length > 254 ||
    !text(value.language, 35)
  ) {
    return undefined;
  }
  return { email: value.email, language: value.language };
}

export function isCheckoutContactPhone(value: unknown): value is CartCheckoutRequest["contact_phone"] {
  return value === undefined || value === null || isE164Number(value);
}

export function isCheckoutContactName(value: unknown): value is CartCheckoutRequest["contact_name"] {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  if (value.type === "none") return Object.keys(value).length === 1;
  return value.type === "name" && Object.keys(value).length === 3 &&
    text(value.first_name, 1024) && text(value.last_name, 1024) &&
    new TextEncoder().encode(value.first_name).length <= 1024 && new TextEncoder().encode(value.last_name).length <= 1024;
}

function cardTerms(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && new TextEncoder().encode(value).length <= 40_000;
}

function savePaymentMethod(value: unknown): CheckoutSavePaymentMethod | null {
  if (!isRecord(value)) return null;
  if (value.type === "dont_save" && Object.keys(value).length === 1) return { type: "dont_save" };
  if (value.type === "save" && Object.keys(value).length === 2 && cardTerms(value.terms)) {
    return { type: "save", terms: value.terms };
  }
  return null;
}

function checkoutPayment(value: unknown): CartCheckoutRequest["payment"] | null {
  if (!isRecord(value)) return null;
  if (value.type === "free" && Object.keys(value).length === 1) return { type: "free" };
  if (value.type === "on_account" && Object.keys(value).length === 2 && isCanonicalId(value.payment_option_id)) {
    return { type: "on_account", payment_option_id: value.payment_option_id };
  }
  const save = isRecord(value) ? savePaymentMethod(value.save_payment_method) : null;
  if (
    value.type === "payment_option" &&
    Object.keys(value).length === 4 &&
    isCanonicalId(value.payment_option_id) &&
    (value.return_url === null || text(value.return_url, 2048)) &&
    save !== null
  ) {
    return {
      type: "payment_option",
      payment_option_id: value.payment_option_id,
      return_url: value.return_url as string | null,
      save_payment_method: save,
    };
  }
  return null;
}

function checkoutConfirmation(value: unknown): CartConfirmationProof | null | undefined | false {
  if (value === undefined || value === null) return value;
  if (!isRecord(value) || !isCanonicalId(value.confirmation_id)) return false;
  const keys = Object.keys(value);
  if (keys.some((key) => key !== "confirmation_id" && key !== "code" && key !== "continuation" && key !== "challenge_id")) {
    return false;
  }
  if (!("code" in value) || !("continuation" in value)) return false;
  if (value.code !== null && !text(value.code, 64)) return false;
  if (value.continuation !== null && !text(value.continuation, 4096)) return false;
  if (value.challenge_id !== undefined && value.challenge_id !== null && !isCanonicalId(value.challenge_id)) return false;
  return {
    confirmation_id: value.confirmation_id,
    ...(value.challenge_id !== undefined ? { challenge_id: value.challenge_id as string | null } : {}),
    code: value.code as string | null,
    continuation: value.continuation as string | null,
  };
}

function checkoutPurchaseOrder(value: unknown): PurchaseOrder | null {
  if (value === undefined) return { type: "none" };
  if (!isRecord(value)) return null;
  if (value.type === "none" && Object.keys(value).length === 1) return { type: "none" };
  if (value.type === "number" && Object.keys(value).length === 2 && text(value.number, 1024)) {
    return { type: "number", number: value.number };
  }
  return null;
}

export function cartCheckoutRequest(input: unknown): CartCheckoutRequest {
  if (isRecord(input) && !isOrderToken(input.order_token)) {
    throw new TypeError("order_token must be arky_ot_ and 32 random bytes in canonical base64url");
  }
  const payment = isRecord(input) ? checkoutPayment(input.payment) : null;
  const confirmation = isRecord(input) ? checkoutConfirmation(input.confirmation) : false;
  const contact = isRecord(input) ? contactEmail(input.contact_email) : undefined;
  const name = isRecord(input) ? input.contact_name : undefined;
  const phone = isRecord(input) ? input.contact_phone : undefined;
  const purchaseOrder = isRecord(input) ? checkoutPurchaseOrder(input.purchase_order) : null;
  if (
    !isRecord(input) ||
    !isCanonicalId(input.order_id) ||
    !isOrderToken(input.order_token) ||
    !isCanonicalId(input.cart_id) ||
    typeof input.expected_updated_at !== "number" ||
    !Number.isSafeInteger(input.expected_updated_at) ||
    !text(input.presentation_digest, 256) ||
    !text(input.language, 35) ||
    contact === undefined ||
    !isCheckoutContactPhone(phone) ||
    !isCheckoutContactName(name) ||
    purchaseOrder === null ||
    "contact_first_name" in input ||
    "contact_last_name" in input ||
    !payment ||
    confirmation === false
  ) {
    throw new TypeError(
      "Cart checkout needs the app's order id, the cart id, the cart's updated_at, the reviewed presentation, the page's language, the contact email and language or null, an E.164 contact phone or none, a contact name that is none or complete, a purchase order or none, how the order is paid, and the cart confirmation proof or none",
    );
  }
  return {
    order_token: input.order_token as string,
    order_id: input.order_id as string,
    cart_id: input.cart_id as string,
    expected_updated_at: input.expected_updated_at as CartCheckoutRequest["expected_updated_at"],
    presentation_digest: input.presentation_digest as string,
    language: input.language,
    contact_email: contact,
    ...(phone !== undefined ? { contact_phone: phone } : {}),
    contact_name: name ?? { type: "none" },
    purchase_order: purchaseOrder,
    payment,
    ...(confirmation !== undefined ? { confirmation } : {}),
  };
}

function keptCheckout(pending: DurableRequest): CartCheckoutRequest {
  try {
    return cartCheckoutRequest(durableRequestPayload(pending));
  } catch {
    throw new DurableRequestError("storage", "The kept cart checkout can't be read; nothing was sent");
  }
}

function keptCheckouts(scopes: readonly string[], viewer?: CartCheckoutViewer): KeptCheckout[] {
  return scopes.flatMap((scope) => {
    const shared = slotKey(scope, null);
    return [shared, ...durableRequestKeys(`${shared}:`, label)].flatMap((key) => {
      const kept = readDurableRequest(key, label);
      if (!kept || !isOwnedByViewer(key, viewer)) return [];
      return [{ key, request: keptCheckout(kept) }];
    });
  });
}

function inSlot(scopes: readonly string[], key: string, slot: string | null): boolean {
  return scopes.some((scope) => key === slotKey(scope, slot));
}

function isCartQuote(value: unknown): value is StorefrontCartQuote {
  return (
    isRecord(value) &&
    typeof value.presentation_digest === "string" &&
    value.presentation_digest.length > 0 &&
    Array.isArray(value.lines) &&
    Array.isArray(value.deliveries)
  );
}

export function cartCheckoutPresentationChanged(error: unknown): unknown {
  if (
    !isRecord(error) ||
    error.statusCode !== 409 ||
    error.code !== "COMMERCE.PRESENTATION_CHANGED" ||
    !isRecord(error.response) ||
    !isCartQuote(error.response.quote)
  ) {
    return error;
  }
  return new CartPresentationChangedError(error.response.quote, {
    response: error.response,
    method: typeof error.method === "string" ? error.method : undefined,
    url: typeof error.url === "string" ? error.url : undefined,
  });
}

export function finishCartCheckoutSubmission(
  submission: CartCheckoutSubmission,
  options?: RequestOptions,
): StorefrontCheckoutAcceptance {
  if (options?.onSuccess && submission.success) {
    const context = submission.success;
    Promise.resolve()
      .then(() => options.onSuccess?.(context))
      .catch(reportHookFailure);
  }
  return submission.result;
}

async function submit(
  request: CartCheckoutRequest,
  transport: CartCheckoutTransport<CartCheckoutRequest>,
  options?: RequestOptions,
  onDefiniteRefusal?: () => void,
): Promise<CartCheckoutSubmission> {
  let result: StorefrontCheckoutAcceptance;
  let success: RequestSuccessContext | undefined;
  try {
    result = await transport.post(request, {
      ...options,
      onSuccess: (context) => {
        success = context;
      },
    });
  } catch (error) {
    if (refusalClearsKeptRequest(error)) onDefiniteRefusal?.();
    throw cartCheckoutPresentationChanged(error);
  }
  if (isRecord(result) && result.type === "already_subscribed") {
    if (!isCanonicalId(result.grant_id)) {
      throw new DurableRequestError("answer_mismatch", "Cart checkout did not name the subscription the buyer already holds");
    }
    return { result, success };
  }
  if (
    !isRecord(result) ||
    result.type !== "placed" ||
    result.order_id !== request.order_id ||
    typeof result.number !== "string" ||
    !isRecord(result.payment_action) ||
    (result.payment_id !== null && !isCanonicalId(result.payment_id)) ||
    result.cart_id !== request.cart_id
  ) {
    throw new DurableRequestError("answer_mismatch", "Cart checkout did not return the order it was asked to place");
  }
  return { result, success };
}

export async function withCartMutation<T>(
  scopes: readonly string[],
  target: CartMutationTarget,
  operation: () => Promise<T>,
  viewer?: CartCheckoutViewer,
): Promise<T> {
  if (skipDurableCheckout()) return operation();
  return withDurableRequestLock(scopeLockKey(scopes[0]), label, async () => {
    const blocked = keptCheckouts(scopes, viewer).some(
      (kept) =>
        inSlot(scopes, kept.key, null) ||
        (target.type === "cart" && kept.request.cart_id === target.cart_id) ||
        (target.type === "new_cart" && inSlot(scopes, kept.key, target.slot)),
    );
    if (blocked) {
      throw new DurableRequestError(
        "pending",
        "Recover the unfinished cart checkout before changing the cart or starting another purchase",
      );
    }
    return operation();
  });
}

export async function checkoutCart(
  input: CartCheckoutRequest,
  transport: CartCheckoutTransport<CartCheckoutRequest>,
  options?: RequestOptions,
): Promise<StorefrontCheckoutAcceptance> {
  const request = cartCheckoutRequest(input);
  return finishCartCheckoutSubmission(await submit(request, transport, options), options);
}

export async function retainCartCheckout(
  scopes: readonly string[],
  tokenScope: string,
  slot: string | null,
  input: CartCheckoutRequest,
  viewer?: CartCheckoutViewer,
): Promise<CartCheckoutRequest> {
  const request = cartCheckoutRequest(input);
  const key = slotKey(scopes[0], slot);
  await withDurableRequestLock(scopeLockKey(scopes[0]), label, async () => {
    const elsewhere = keptCheckouts(scopes, viewer).some(
      (kept) =>
        kept.key !== key &&
        (inSlot(scopes, kept.key, null) || inSlot(scopes, kept.key, slot) || kept.request.cart_id === request.cart_id),
    );
    if (elsewhere) throw new DurableRequestError("pending", "Recover the unfinished cart checkout before starting another one");
    const existing = readDurableRequest(key, label);
    if (existing && !isOwnedByViewer(key, viewer)) {
      clearDurableRequest(existing, label);
      clearCheckoutOwner(key);
    }
    getOrCreateDurableRequest(key, request, label);
    writeCheckoutOwner(key, viewer?.identityId);
    retainOrderToken(tokenScope, request.order_id, request.order_token);
  });
  return request;
}

export interface CartCheckoutIds {
  appId(label: string): string;
  appOrderToken(): string;
}

export type CartCheckoutDraft = Omit<CartCheckoutRequest, "order_id" | "order_token">;

function sameCheckout(pending: CartCheckoutRequest, draft: CartCheckoutDraft): boolean {
  const asked = cartCheckoutRequest({ ...draft, order_id: pending.order_id, order_token: pending.order_token });
  return JSON.stringify(asked) === JSON.stringify(pending);
}

export async function checkoutCartWithAppIds(
  scopes: readonly string[],
  tokenScope: string,
  slot: string | null,
  draft: CartCheckoutDraft,
  ids: CartCheckoutIds,
  transport: CartCheckoutTransport<CartCheckoutRequest>,
  options?: RequestOptions,
  viewer?: CartCheckoutViewer,
): Promise<StorefrontCheckoutAcceptance> {
  const pending = await pendingCartCheckout(scopes, slot, viewer);
  if (pending && !sameCheckout(pending, draft)) {
    throw new DurableRequestError("pending", "Recover the unfinished cart checkout before starting another one");
  }
  if (!pending) {
    await retainCartCheckout(scopes, tokenScope, slot, { ...draft, order_id: ids.appId("order"), order_token: ids.appOrderToken() }, viewer);
  }
  const result = await recoverCartCheckout(scopes, slot, transport, options, viewer);
  if (!result) throw new DurableRequestError("settled_elsewhere", "The kept cart checkout was settled elsewhere; read the order");
  return result;
}

export async function pendingCartCheckout(
  scopes: readonly string[],
  slot: string | null,
  viewer?: CartCheckoutViewer,
): Promise<CartCheckoutRequest | null> {
  if (skipDurableCheckout()) return null;
  for (const scope of scopes) {
    const key = slotKey(scope, slot);
    const pending = await withDurableRequestLock(scopeLockKey(scope), label, async () => {
      const kept = readDurableRequest(key, label);
      return kept && isOwnedByViewer(key, viewer) ? keptCheckout(kept) : null;
    });
    if (pending) return pending;
  }
  return null;
}

export async function recoverCartCheckout(
  scopes: readonly string[],
  slot: string | null,
  transport: CartCheckoutTransport<CartCheckoutRequest>,
  options?: RequestOptions,
  viewer?: CartCheckoutViewer,
): Promise<StorefrontCheckoutAcceptance | null> {
  if (skipDurableCheckout()) return null;
  for (const scope of scopes) {
    const key = slotKey(scope, slot);
    const recovered = await withDurableRequestLock(scopeLockKey(scope), label, async () => {
      const pending = readDurableRequest(key, label);
      if (!pending || !isOwnedByViewer(key, viewer)) return null;
      const request = keptCheckout(pending);
      const submitted = await submit(request, transport, options, () => {
        clearDurableRequest(pending, label);
        clearCheckoutOwner(key);
      });
      clearDurableRequest(pending, label);
      clearCheckoutOwner(key);
      return finishCartCheckoutSubmission(submitted, options);
    });
    if (recovered) return recovered;
  }
  return null;
}
