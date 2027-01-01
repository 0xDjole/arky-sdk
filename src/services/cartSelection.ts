import type { RequestOptions } from "../types/httpClient";
import type {
  CartParty,
  StorefrontCart,
  StorefrontCreateCartParams,
  StorefrontCreatedCart,
  StorefrontCurrentCartParams,
  StorefrontReorderParams,
  StorefrontReorderedCart,
} from "../types/cart";
import type { CartSelectionContext, CartSelectionTransport, SelectedCart } from "../types/cartSelection";
import { CartError } from "../types/cartSelection";
import { refusePerCallMarket } from "../utils/cartInputs";
import { isCanonicalId, requireId } from "../utils/ids";
import { withCartMutation, type CartCheckoutViewer } from "./cartCheckout";

type SelectionStorage = NonNullable<CartSelectionContext["storage"]>;

interface FollowedCart {
  cart: StorefrontCart | null;
  chain: string[];
}

const closedStatuses = ["converted", "merged", "superseded", "expired"];
const maxMergedHops = 4;

export function cartPartyKey(party: CartParty | undefined): string {
  if (!party || party.type === "identity") return "identity";
  if (party.type === "company_location") return `company_location:${party.company_location_id}`;
  return `${party.type}:${party.company_id}`;
}

export function cartScopeKey(scope: StorefrontCurrentCartParams, market: string | null): string {
  return `${cartPartyKey(scope.party)}|${market ?? ""}`;
}

function sameParty(cart: StorefrontCart, party: CartParty | undefined): boolean {
  if (!party) return true;
  if (party.type === "company_location_selection" && cart.party.type === "company_location") return true;
  return cartPartyKey(cart.party) === cartPartyKey(party);
}

function parsedStoredValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function readSelection(value: string | null): SelectedCart | null {
  if (value === null) return null;
  const parsed = parsedStoredValue(value);
  if (
    parsed !== null &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    "version" in parsed &&
    parsed.version === 3 &&
    "id" in parsed &&
    isCanonicalId(parsed.id)
  ) {
    return { version: 3, id: parsed.id };
  }
  return null;
}

function readSignIn(value: string | null): string | null {
  if (value === null) return null;
  const parsed = parsedStoredValue(value);
  if (
    parsed !== null &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    "version" in parsed &&
    parsed.version === 1 &&
    "from_identity_id" in parsed &&
    isCanonicalId(parsed.from_identity_id)
  ) {
    return parsed.from_identity_id;
  }
  return null;
}

function isGone(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return false;
  return error.statusCode === 403 || error.statusCode === 404;
}

export function createCartSelection(
  context: CartSelectionContext,
  checkoutScopes: () => readonly string[],
  transport: CartSelectionTransport,
  checkoutViewer?: () => CartCheckoutViewer,
) {
  function requireStorage(): SelectionStorage {
    if (!context.storage) {
      throw new CartError("storage", "Selecting a cart requires working session storage");
    }
    return context.storage;
  }

  function requireIdentityId(): string {
    const identityId = context.identityId();
    if (!identityId) {
      throw new CartError("no_session", "Selecting a cart requires a user session");
    }
    return identityId;
  }

  function selectionKey(identityId: string, params: StorefrontCurrentCartParams): string {
    return [
      "arky:selected-cart:v3",
      context.namespace,
      encodeURIComponent(identityId),
      encodeURIComponent(context.market() ?? ""),
      encodeURIComponent(cartPartyKey(params.party)),
    ].join(":");
  }

  function signInKey(identityId: string): string {
    return ["arky:cart-sign-in:v1", context.namespace, encodeURIComponent(identityId)].join(":");
  }

  function tokenKey(cartId: string): string {
    return ["arky:cart-token:v1", context.tokenNamespace ?? context.namespace, encodeURIComponent(cartId)].join(":");
  }

  function token(cartId: string): string | null {
    if (!context.storage) return null;
    try {
      const value = context.storage.getItem(tokenKey(cartId));
      return value && value.length > 0 ? value : null;
    } catch {
      context.storageRefused();
      return null;
    }
  }

  function otherCart(cart: StorefrontCart, identityId: string | null, params: StorefrontCurrentCartParams): CartError | null {
    if (!cart || typeof cart.id !== "string" || cart.identity_id !== identityId || !sameParty(cart, params.party)) {
      return new CartError("other_cart", "The cart does not belong to this user and party");
    }
    return null;
  }

  function assertCart(cart: StorefrontCart, identityId: string | null, params: StorefrontCurrentCartParams): void {
    const refusal = otherCart(cart, identityId, params);
    if (refusal) throw refusal;
  }

  function assertMarket(cart: StorefrontCart, marketId: string | null): void {
    if (marketId && cart.market_id !== marketId) {
      throw new CartError("other_cart", "The cart is in a different market");
    }
  }

  function usable(cart: StorefrontCart, identityId: string, params: StorefrontCurrentCartParams, marketId: string | null): boolean {
    return (
      cart.identity_id === identityId &&
      sameParty(cart, params.party) &&
      (marketId === null || cart.market_id === marketId) &&
      !closedStatuses.includes(cart.status.type)
    );
  }

  function select(storage: SelectionStorage, key: string, cartId: string): boolean {
    try {
      storage.setItem(key, JSON.stringify({ version: 3, id: cartId }));
      return true;
    } catch {
      context.storageRefused();
      return false;
    }
  }

  function release(storage: SelectionStorage, key: string | null, cartIds: string[]): void {
    try {
      if (key !== null) storage.removeItem(key);
      for (const id of cartIds) storage.removeItem(tokenKey(id));
    } catch {
      context.storageRefused();
    }
  }

  function releaseSignIn(storage: SelectionStorage, identityId: string, params: StorefrontCurrentCartParams): void {
    try {
      const signedInFrom = readSignIn(storage.getItem(signInKey(identityId)));
      if (!signedInFrom || signedInFrom === identityId) return;
      const guestKey = selectionKey(signedInFrom, params);
      const guest = readSelection(storage.getItem(guestKey));
      release(storage, guestKey, guest ? [guest.id] : []);
    } catch {
      context.storageRefused();
    }
  }

  function signedInFrom(identityId: string): string | null {
    if (!context.storage) return null;
    let value: string | null;
    try {
      value = context.storage.getItem(signInKey(identityId));
    } catch {
      context.storageRefused();
      return null;
    }
    const from = readSignIn(value);
    return from !== null && from !== identityId ? from : null;
  }

  async function read(id: string, options?: RequestOptions): Promise<StorefrontCart | null> {
    let cart: StorefrontCart;
    try {
      cart = await transport.get({ id, token: token(id) }, options);
    } catch (error) {
      if (isGone(error)) return null;
      throw error;
    }
    if (!cart || cart.id !== id) {
      throw new CartError("answer_mismatch", "The cart read returned a different cart");
    }
    return cart;
  }

  async function follow(start: StorefrontCart, options?: RequestOptions): Promise<FollowedCart> {
    const chain = [start.id];
    let cart: StorefrontCart | null = start;
    for (let hop = 0; hop < maxMergedHops && cart; hop += 1) {
      const status = cart.status;
      if (status.type !== "merged") return { cart, chain };
      if (!isCanonicalId(status.target_cart_id) || chain.includes(status.target_cart_id)) {
        return { cart: null, chain };
      }
      chain.push(status.target_cart_id);
      cart = await read(status.target_cart_id, options);
    }
    return { cart: cart && cart.status.type !== "merged" ? cart : null, chain };
  }

  async function followSignIn(
    storage: SelectionStorage,
    identityId: string,
    params: StorefrontCurrentCartParams,
    key: string,
    options?: RequestOptions,
  ): Promise<StorefrontCart | null> {
    const signedInFrom = readSignIn(storage.getItem(signInKey(identityId)));
    if (!signedInFrom || signedInFrom === identityId) return null;
    const guestKey = selectionKey(signedInFrom, params);
    const guest = readSelection(storage.getItem(guestKey));
    if (!guest) return null;
    const start = await read(guest.id, options);
    const followed: FollowedCart = start ? await follow(start, options) : { cart: null, chain: [guest.id] };
    const cart = followed.cart;
    if (cart && usable(cart, identityId, params, await context.marketId())) {
      const cartId = cart.id;
      if (select(storage, key, cartId)) {
        release(
          storage,
          guestKey,
          followed.chain.filter((id) => id !== cartId),
        );
      }
      return cart;
    }
    release(storage, guestKey, followed.chain);
    return null;
  }

  async function findOpenCart(
    storage: SelectionStorage,
    identityId: string,
    params: StorefrontCurrentCartParams,
    key: string,
    options?: RequestOptions,
  ): Promise<StorefrontCart | null> {
    if (!transport.findOpen || !(context.canFindOpen?.() ?? false)) return null;
    const marketId = await context.marketId();
    const open = await transport.findOpen(options);
    const picked = (open?.carts ?? []).find((cart) => usable(cart, identityId, params, marketId)) ?? null;
    if (!picked) return null;
    select(storage, key, picked.id);
    return picked;
  }

  async function current(params: StorefrontCurrentCartParams, options?: RequestOptions): Promise<StorefrontCart | null> {
    const storage = requireStorage();
    const identityId = requireIdentityId();
    const key = selectionKey(identityId, params);
    const signedIn = await followSignIn(storage, identityId, params, key, options);
    if (signedIn) return signedIn;
    const selection = readSelection(storage.getItem(key));
    if (!selection) return findOpenCart(storage, identityId, params, key, options);
    const start = await read(selection.id, options);
    if (!start) {
      release(storage, key, [selection.id]);
      return findOpenCart(storage, identityId, params, key, options);
    }
    const refusal = otherCart(start, identityId, params);
    if (refusal) {
      release(storage, key, [selection.id]);
      throw refusal;
    }
    const followed = await follow(start, options);
    const cart = followed.cart;
    if (cart && usable(cart, identityId, params, await context.marketId())) {
      const cartId = cart.id;
      if (cartId !== selection.id && select(storage, key, cartId)) {
        release(
          storage,
          null,
          followed.chain.filter((id) => id !== cartId),
        );
      }
      return cart;
    }
    release(storage, key, followed.chain);
    return findOpenCart(storage, identityId, params, key, options);
  }

  function keep(
    storage: SelectionStorage,
    key: string,
    identityId: string,
    params: StorefrontCurrentCartParams,
    created: StorefrontCreatedCart,
  ): void {
    try {
      if (created.type === "created") storage.setItem(tokenKey(created.cart.id), created.recovery_token);
      storage.setItem(key, JSON.stringify({ version: 3, id: created.cart.id }));
    } catch {
      throw new CartError(
        "storage",
        "The cart was created but its selection could not be saved; retry with the same cart id",
      );
    }
    releaseSignIn(storage, identityId, params);
  }

  async function create(
    params: Omit<StorefrontCreateCartParams, "space_id" | "sales_channel_id">,
    options?: RequestOptions,
  ): Promise<StorefrontCreatedCart> {
    requireId(params.id, "cart");
    refusePerCallMarket(options);
    const storage = requireStorage();
    const identityId = requireIdentityId();
    const selected = { party: params.party };
    const key = selectionKey(identityId, selected);
    return withCartMutation(
      checkoutScopes(),
      { type: "new_cart", slot: cartScopeKey(selected, context.market()) },
      async () => {
        const marketId = params.market_id;
        const created = await transport.create(params, options);
        if (!created || !created.cart || created.cart.id !== params.id) {
          throw new CartError("answer_mismatch", "Cart creation returned a different cart");
        }
        assertCart(created.cart, identityId, selected);
        assertMarket(created.cart, marketId);
        keep(storage, key, identityId, selected, created);
        return created;
      },
      checkoutViewer?.(),
    );
  }

  async function reorder(
    params: Omit<StorefrontReorderParams, "space_id" | "sales_channel_id">,
    options?: RequestOptions,
  ): Promise<StorefrontReorderedCart> {
    requireId(params.id, "cart");
    refusePerCallMarket(options);
    const storage = requireStorage();
    const identityId = requireIdentityId();
    const selected = { party: params.party };
    const key = selectionKey(identityId, selected);
    return withCartMutation(
      checkoutScopes(),
      { type: "new_cart", slot: cartScopeKey(selected, context.market()) },
      async () => {
        const marketId = params.market_id;
        const reordered = await transport.reorder(params, options);
        const created = reordered?.cart;
        if (!created || !created.cart || created.cart.id !== params.id) {
          throw new CartError("answer_mismatch", "The reorder returned a different cart");
        }
        assertCart(created.cart, identityId, selected);
        assertMarket(created.cart, marketId);
        keep(storage, key, identityId, selected, created);
        return reordered;
      },
      checkoutViewer?.(),
    );
  }

  function forget(params: StorefrontCurrentCartParams): void {
    const storage = context.storage;
    if (!storage) return;
    const identityId = requireIdentityId();
    const key = selectionKey(identityId, params);
    try {
      const selection = readSelection(storage.getItem(key));
      release(storage, key, selection ? [selection.id] : []);
    } catch {
      context.storageRefused();
    }
    releaseSignIn(storage, identityId, params);
  }

  function signedIn(fromIdentityId: string | null, toIdentityId: string): void {
    const storage = context.storage;
    if (
      !storage ||
      !isCanonicalId(fromIdentityId) ||
      !isCanonicalId(toIdentityId) ||
      fromIdentityId === toIdentityId
    ) {
      return;
    }
    try {
      storage.setItem(signInKey(toIdentityId), JSON.stringify({ version: 1, from_identity_id: fromIdentityId }));
    } catch {
      context.storageRefused();
    }
  }

  return { current, create, reorder, forget, token, signedIn, signedInFrom };
}
