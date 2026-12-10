import type { RequestOptions } from "../types/httpClient";
import { ArkyError } from "../types/apiError";
import type { EmailContact, PaginatedResponse } from "../types/common";
import type {
  ClientCart,
  ClientCartQuote,
  ClientCheckoutAcceptance,
  ClientCreateCartParams,
  ClientCreatedCart,
  ClientAddCartSubscriptionParams,
} from "../types/cart";
import type { CartCheckoutRequest } from "../types/cartCheckout";
import type { ClientPrice, FindClientPricesParams, PriceRef } from "../types/price";
import type { ClientRoleGroup, GetClientRoleGroupParams } from "../types/roleGroup";
import {
  SubscriptionJoinError,
  type JoinFreeSubscriptionParams,
  type JoinFreeSubscriptionResult,
} from "../types/subscription";
import type { ClientOrder } from "../types/order";
import {
  clearDurableRequest,
  DurableRequestError,
  durableRequestPayload,
  getOrCreateDurableRequest,
  readDurableRequest,
  refusalClearsKeptRequest,
  withDurableRequestLock,
  type DurableRequest,
} from "../utils/durableRequest";
import { isCanonicalId, requireId } from "../utils/ids";
import { isOrderToken } from "../utils/orderToken";
import { isRecord } from "../utils/record";

export type FreeJoinParamsWithoutScope<T> = T extends unknown ? Omit<T, "tenant_id" | "sales_channel_id"> : never;

export interface FreeJoinDeps {
  verifiedContact(): EmailContact | null;
  confirmedEmail(email: string): EmailContact | null;
  pendingKey(flow: string, target: string): string;
  appId(label: string): string;
  appOrderToken(): string;
  retainToken(orderId: string, token: string): void;
  marketId(): Promise<string>;
  getRoleGroup(
    params: FreeJoinParamsWithoutScope<GetClientRoleGroupParams>,
    options?: RequestOptions,
  ): Promise<ClientRoleGroup>;
  findPrices(
    params: Omit<FreeJoinParamsWithoutScope<FindClientPricesParams>, "market_id"> & { market_id?: string },
    options?: RequestOptions,
  ): Promise<PaginatedResponse<ClientPrice>>;
  createCart(
    params: FreeJoinParamsWithoutScope<ClientCreateCartParams> & { market_id: string },
    options?: RequestOptions,
  ): Promise<ClientCreatedCart>;
  addSubscriptionLine(
    params: Omit<ClientAddCartSubscriptionParams, "tenant_id">,
    options?: RequestOptions,
  ): Promise<ClientCart>;
  quote(params: { id: string; language?: string }, options?: RequestOptions): Promise<ClientCartQuote>;
  accept(request: CartCheckoutRequest, options?: RequestOptions): Promise<ClientCheckoutAcceptance>;
  getOrder(id: string, orderToken: string, options?: RequestOptions): Promise<ClientOrder>;
}

interface FreeJoinRequest {
  cart_id: string;
  line_item_id: string;
  order_id: string;
  order_token: string;
  market_id: string;
  role_group_id: string;
  role_id: string;
}

const label = "free subscription sign-up";

function savedJoin(request: DurableRequest): FreeJoinRequest {
  const value = durableRequestPayload(request);
  const fields = isRecord(value) ? value : null;
  if (
    !fields ||
    Object.keys(fields).length !== 7 ||
    !isCanonicalId(fields.cart_id) ||
    !isCanonicalId(fields.line_item_id) ||
    !isCanonicalId(fields.order_id) ||
    !isOrderToken(fields.order_token) ||
    !isCanonicalId(fields.market_id) ||
    !isCanonicalId(fields.role_group_id) ||
    !isCanonicalId(fields.role_id)
  ) {
    throw new DurableRequestError("storage", `The saved ${label} can't be read; nothing was sent`);
  }
  return {
    cart_id: fields.cart_id,
    line_item_id: fields.line_item_id,
    order_id: fields.order_id,
    order_token: fields.order_token,
    market_id: fields.market_id,
    role_group_id: fields.role_group_id,
    role_id: fields.role_id,
  };
}

async function rolePrice(
  deps: FreeJoinDeps,
  roleGroupId: string,
  roleId: string,
  tier: string | undefined,
  options?: RequestOptions,
): Promise<ClientPrice> {
  let cursor: string | null = null;
  do {
    const page: PaginatedResponse<ClientPrice> = await deps.findPrices(
      {
        target_type: "role",
        role_group_id: roleGroupId,
        role_id: roleId,
        ...(tier !== undefined ? { tier } : {}),
        include_price: true,
        ...(cursor === null ? {} : { cursor }),
      },
      options,
    );
    const choice = page.items.find(
      (item) =>
        item.target.type === "role" &&
        item.target.role_group_id === roleGroupId &&
        item.target.role_id === roleId &&
        item.target.billing.type === "never" &&
        item.unit_price.amount === 0,
    );
    if (choice) return choice;
    if (page.cursor !== null && page.cursor === cursor) {
      throw new ArkyError("answer_mismatch", "The subscription's price page didn't advance");
    }
    cursor = page.cursor;
  } while (cursor !== null);
  throw new SubscriptionJoinError("not_free", "This role has no free one-time price in this shop");
}

async function place(
  deps: FreeJoinDeps,
  request: FreeJoinRequest,
  price: PriceRef,
  contact: EmailContact,
  options?: RequestOptions,
): Promise<JoinFreeSubscriptionResult> {
  const created = await deps.createCart(
    { id: request.cart_id, buyer: { type: "identity" }, market_id: request.market_id },
    options,
  );
  let cart = created.cart;
  if (!cart || cart.id !== request.cart_id) {
    throw new DurableRequestError("answer_mismatch", "The sign-up cart answer names another cart");
  }
  if (cart.status.type === "converted") {
    const order = await deps.getOrder(request.order_id, request.order_token, options);
    if (order.id !== request.order_id || !("cart_id" in order.source) || order.source.cart_id !== request.cart_id) {
      throw new SubscriptionJoinError("sign_up_expired", "The saved sign-up was used for another order; join again");
    }
    return { type: "joined", order_id: order.id };
  }
  if (cart.status.type !== "active" && cart.status.type !== "abandoned") {
    throw new SubscriptionJoinError("sign_up_expired", "The saved sign-up expired; join again");
  }
  if (!cart.line_items.some((line) => line.id === request.line_item_id)) {
    cart = await deps.addSubscriptionLine(
      {
        id: cart.id,
        expected_updated_at: cart.updated_at,
        subscription: {
          id: request.line_item_id,
          role_group_id: request.role_group_id,
          role_id: request.role_id,
          target: { type: "self_subject" },
          quantity: 1,
          choices: [],
          start: { type: "asap" },
          price,
        },
      },
      options,
    );
  }
  const quote = await deps.quote({ id: cart.id, language: contact.language }, options);
  if (quote.cart_id !== cart.id || !quote.ready || quote.totals.total !== 0 || quote.lines.length !== 1) {
    throw new SubscriptionJoinError("not_free", "The sign-up isn't free right now; nothing was ordered");
  }
  const acceptance = await deps.accept(
    {
      order_token: request.order_token,
      order_id: request.order_id,
      cart_id: cart.id,
      expected_updated_at: cart.updated_at,
      presentation_digest: quote.presentation_digest,
      contact_email: { email: contact.email, language: contact.language },
      payment: { type: "free" },
    },
    options,
  );
  if (acceptance.type === "already_subscribed") {
    return { type: "already_subscribed", role_grant_id: acceptance.role_grant_id };
  }
  if (acceptance.order_id !== request.order_id) {
    throw new DurableRequestError("answer_mismatch", "The sign-up answer names another order");
  }
  return { type: "joined", order_id: acceptance.order_id };
}

export async function joinFreeSubscription(
  deps: FreeJoinDeps,
  params: JoinFreeSubscriptionParams,
  options?: RequestOptions,
): Promise<JoinFreeSubscriptionResult> {
  const verified = params.email !== undefined ? deps.confirmedEmail(params.email) : deps.verifiedContact();
  if (!verified) {
    throw new SubscriptionJoinError(
      "sign_in_required",
      "Joining a free subscription needs a signed-in user with a verified email",
    );
  }
  const contact: EmailContact = { email: verified.email, language: params.language };
  const roleGroupId = requireId(params.role_group_id, "role group");
  const roleId = requireId(params.role_id, "role");
  const group = await deps.getRoleGroup({ id: roleGroupId }, options);
  if (group.type.type !== "subscription" || group.type.renewal.type !== "one_time_only") {
    throw new SubscriptionJoinError("not_free", "This role group isn't a free sign-up in this shop");
  }
  const role = group.roles.find((candidate) => candidate.id === roleId);
  if (!role) {
    throw new SubscriptionJoinError("not_free", "This role wasn't found in the subscription role group");
  }
  const choice = await rolePrice(deps, roleGroupId, roleId, params.tier, options);
  const price: PriceRef = { price_id: choice.id };
  const marketId = await deps.marketId();
  const key = deps.pendingKey("free-join", `${roleGroupId}:${roleId}`);
  return withDurableRequestLock(key, label, async () => {
    const saved = readDurableRequest(key, label);
    const savedRequest = saved ? savedJoin(saved) : null;
    let kept: { durable: DurableRequest; request: FreeJoinRequest } | null = null;
    if (
      saved &&
      savedRequest &&
      savedRequest.role_group_id === roleGroupId &&
      savedRequest.role_id === roleId &&
      savedRequest.market_id === marketId
    ) {
      kept = { durable: saved, request: savedRequest };
    } else if (saved) clearDurableRequest(saved, label);
    if (!kept) {
      const request: FreeJoinRequest = {
        cart_id: deps.appId("cart"),
        line_item_id: deps.appId("cart line"),
        order_id: deps.appId("order"),
        order_token: deps.appOrderToken(),
        market_id: marketId,
        role_group_id: roleGroupId,
        role_id: roleId,
      };
      kept = { durable: getOrCreateDurableRequest(key, request, label), request };
      deps.retainToken(request.order_id, request.order_token);
    }
    const { durable, request } = kept;
    let result: JoinFreeSubscriptionResult;
    try {
      result = await place(deps, request, price, contact, options);
    } catch (error) {
      if (refusalClearsKeptRequest(error) || error instanceof SubscriptionJoinError) clearDurableRequest(durable, label);
      throw error;
    }
    clearDurableRequest(durable, label);
    return result;
  });
}
