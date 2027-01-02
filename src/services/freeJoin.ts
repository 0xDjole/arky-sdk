import type { RequestOptions } from "../types/httpClient";
import type { EmailContact } from "../types/common";
import type {
  StorefrontCart,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  StorefrontCreateCartParams,
  StorefrontCreatedCart,
  StorefrontAddCartLineParams,
  SubscriptionMinimum,
} from "../types/cart";
import type { CartCheckoutRequest } from "../types/cartCheckout";
import type { StorefrontAccessOffering, GetStorefrontAccessOfferingParams } from "../types/accessOffering";
import {
  SubscriptionJoinError,
  type JoinFreeSubscriptionParams,
  type JoinFreeSubscriptionResult,
} from "../types/subscription";
import type { Order } from "../types/order";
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

export type FreeJoinParamsWithoutScope<T> = T extends unknown ? Omit<T, "space_id" | "sales_channel_id"> : never;

export interface FreeJoinDeps {
  verifiedContact(): EmailContact | null;
  confirmedEmail(email: string): EmailContact | null;
  pendingKey(flow: string, target: string): string;
  appId(label: string): string;
  appOrderToken(): string;
  retainToken(orderId: string, token: string): void;
  marketId(): Promise<string>;
  getAccessOffering(
    params: FreeJoinParamsWithoutScope<GetStorefrontAccessOfferingParams>,
    options?: RequestOptions,
  ): Promise<StorefrontAccessOffering>;
  createCart(
    params: FreeJoinParamsWithoutScope<StorefrontCreateCartParams> & { market_id: string },
    options?: RequestOptions,
  ): Promise<StorefrontCreatedCart>;
  addLine(params: Omit<StorefrontAddCartLineParams, "space_id">, options?: RequestOptions): Promise<StorefrontCart>;
  quote(params: { id: string; language: string }, options?: RequestOptions): Promise<StorefrontCartQuote>;
  accept(request: CartCheckoutRequest, options?: RequestOptions): Promise<StorefrontCheckoutAcceptance>;
  getOrder(id: string, orderToken: string, options?: RequestOptions): Promise<Order>;
}

interface FreeJoinRequest {
  cart_id: string;
  line_id: string;
  order_id: string;
  order_token: string;
  market_id: string;
  access_offering_id: string;
  access_plan_id: string;
  price_id: string;
  access_id: string;
  minimum_amount?: number;
}

const label = "free subscription sign-up";

function chosenMinimum(amount: number | undefined): SubscriptionMinimum {
  return amount === undefined ? { type: "from_plan" } : { type: "negotiated", amount };
}

function sameMinimum(a: SubscriptionMinimum, b: SubscriptionMinimum): boolean {
  return a.type === "negotiated" ? b.type === "negotiated" && a.amount === b.amount : a.type === b.type;
}

function savedJoin(request: DurableRequest): FreeJoinRequest {
  const value = durableRequestPayload(request);
  const fields = isRecord(value) ? value : null;
  if (
    !fields ||
    Object.keys(fields).length !== (fields.minimum_amount === undefined ? 9 : 10) ||
    (fields.minimum_amount !== undefined && (typeof fields.minimum_amount !== "number" || !Number.isSafeInteger(fields.minimum_amount) || fields.minimum_amount <= 0)) ||
    !isCanonicalId(fields.cart_id) ||
    !isCanonicalId(fields.line_id) ||
    !isCanonicalId(fields.order_id) ||
    !isOrderToken(fields.order_token) ||
    !isCanonicalId(fields.market_id) ||
    !isCanonicalId(fields.access_offering_id) ||
    !isCanonicalId(fields.access_plan_id) ||
    !isCanonicalId(fields.price_id) ||
    !isCanonicalId(fields.access_id)
  ) {
    throw new DurableRequestError("storage", `The saved ${label} can't be read; nothing was sent`);
  }
  return {
    cart_id: fields.cart_id,
    line_id: fields.line_id,
    order_id: fields.order_id,
    order_token: fields.order_token,
    market_id: fields.market_id,
    access_offering_id: fields.access_offering_id,
    access_plan_id: fields.access_plan_id,
    price_id: fields.price_id,
    access_id: fields.access_id,
    ...(fields.minimum_amount !== undefined ? { minimum_amount: fields.minimum_amount } : {}),
  };
}

function freeChoice(
  group: StorefrontAccessOffering,
  accessId: string,
  planId: string | undefined,
  marketId: string,
  priceListId: string | undefined,
): Pick<FreeJoinRequest, "access_plan_id" | "price_id"> {
  const choices = group.plans
    .filter(
      (candidate) =>
        candidate.access_id === accessId &&
        (planId === undefined || candidate.id === planId) &&
        candidate.type.type === "one_time",
    )
    .flatMap((candidate) =>
      candidate.prices
        .filter(
          (price) =>
            price.level.type === "buy" &&
            price.amount === 0 &&
            price.market_id === marketId &&
            (priceListId === undefined || price.price_list_id === priceListId),
        )
        .map((price) => ({ access_plan_id: candidate.id, price_id: price.id })),
    );
  if (choices.length !== 1) {
    throw new SubscriptionJoinError("not_free", "Choose one available free one-time plan and price list");
  }
  return {
    access_plan_id: requireId(choices[0].access_plan_id, "access plan"),
    price_id: requireId(choices[0].price_id, "price"),
  };
}

async function place(
  deps: FreeJoinDeps,
  request: FreeJoinRequest,
  recheck: (() => Promise<void>) | null,
  contact: EmailContact,
  options?: RequestOptions,
): Promise<JoinFreeSubscriptionResult> {
  const created = await deps.createCart(
    { id: request.cart_id, party: { type: "identity" }, market_id: request.market_id, place_of_sale: { type: "none" } },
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
  if (recheck) await recheck();
  if (!cart.lines.some((line) => line.id === request.line_id)) {
    cart = await deps.addLine(
      {
        id: cart.id,
        expected_updated_at: cart.updated_at,
        line: {
          id: request.line_id,
          record_ids: [],
          type: {
            type: "subscription",
            price_id: request.price_id,
            access_plan_id: request.access_plan_id,
            target: { type: "self_party" },
            quantity: 1,
            minimum: chosenMinimum(request.minimum_amount),
            choices: [],
            start: { type: "on_acceptance" },
            deliveries: [],
          },
        },
      },
      options,
    );
  }
  const line = cart.lines[0];
  if (
    cart.id !== request.cart_id || cart.lines.length !== 1 ||
    line?.id !== request.line_id || line.type.type !== "subscription" ||
    line.type.price_id !== request.price_id ||
    line.type.access_offering_id !== request.access_offering_id || line.type.access_id !== request.access_id ||
    line.type.access_plan_id !== request.access_plan_id ||
    !sameMinimum(line.type.minimum, chosenMinimum(request.minimum_amount)) ||
    line.type.target.type !== "self_party" || line.type.start.type !== "on_acceptance" || line.type.quantity !== 1
  ) {
    throw new DurableRequestError("answer_mismatch", "The sign-up cart does not hold the selected plan and price");
  }
  const quote = await deps.quote({ id: cart.id, language: contact.language }, options);
  const quoted = quote.lines[0];
  if (
    quote.cart_id !== cart.id || !quote.ready || quote.totals.total !== 0 || quote.lines.length !== 1 ||
    quoted?.type !== "subscription" || quoted.line_id !== request.line_id ||
    quoted.access_plan_id !== request.access_plan_id || quoted.access_id !== request.access_id ||
    quoted.access_offering_id !== request.access_offering_id || quoted.occurrence.type !== "start"
  ) {
    throw new SubscriptionJoinError("not_free", "The sign-up isn't free right now; nothing was ordered");
  }
  const acceptance = await deps.accept(
    {
      order_token: request.order_token,
      order_id: request.order_id,
      cart_id: cart.id,
      expected_updated_at: cart.updated_at,
      presentation_digest: quote.presentation_digest,
      language: contact.language,
      contact_email: { email: contact.email, language: contact.language },
      contact_name: { type: "none" },
      purchase_order: { type: "none" },
      payment: { type: "free" },
    },
    options,
  );
  if (acceptance.type === "already_subscribed") {
    return { type: "already_subscribed", grant_id: acceptance.grant_id };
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
  const offeringId = requireId(params.access_offering_id, "access offering");
  const accessId = requireId(params.access_id, "access");
  const marketId = await deps.marketId();
  const planId = params.access_plan_id === undefined ? undefined : requireId(params.access_plan_id, "access plan");
  async function selectPlan(wanted: string | undefined) {
    const group = await deps.getAccessOffering({ id: offeringId }, options);
    if (group.id !== offeringId || group.status.type !== "active") {
      throw new SubscriptionJoinError("not_free", "This offering isn't a free sign-up in this shop");
    }
    const choice = freeChoice(group, accessId, wanted, marketId, params.price_list_id);
    const range = group.plans
      .find((plan) => plan.id === choice.access_plan_id)
      ?.rules.flatMap(({ type }) =>
        type.type === "purchase_minimum" && type.amount.type === "negotiated" ? [type.amount] : [],
      )[0];
    if (range !== undefined) {
      const amount = params.minimum_amount;
      if (amount === undefined || !Number.isSafeInteger(amount) || amount < range.min || amount > range.max)
        throw new TypeError("Choose an agreed purchase minimum within the plan's range");
    } else if (params.minimum_amount !== undefined) {
      throw new TypeError("This plan does not accept a negotiated purchase minimum");
    }
    return choice;
  }
  const key = deps.pendingKey("free-subscription", JSON.stringify([offeringId, accessId, marketId, planId, params.price_list_id, params.minimum_amount]));
  return withDurableRequestLock(key, label, async () => {
    const saved = readDurableRequest(key, label);
    const savedRequest = saved ? savedJoin(saved) : null;
    let kept: { durable: DurableRequest; request: FreeJoinRequest } | null = null;
    if (
      saved &&
      savedRequest &&
      savedRequest.access_offering_id === offeringId &&
      savedRequest.access_id === accessId &&
      (planId === undefined || savedRequest.access_plan_id === planId) &&
      savedRequest.minimum_amount === params.minimum_amount &&
      savedRequest.market_id === marketId
    ) {
      kept = { durable: saved, request: savedRequest };
    } else if (saved) clearDurableRequest(saved, label);
    if (!kept) {
      const request: FreeJoinRequest = {
        ...await selectPlan(planId),
        cart_id: deps.appId("cart"),
        line_id: deps.appId("cart line"),
        order_id: deps.appId("order"),
        order_token: deps.appOrderToken(),
        market_id: marketId,
        access_offering_id: offeringId,
        access_id: accessId,
        ...(params.minimum_amount !== undefined ? { minimum_amount: params.minimum_amount } : {}),
      };
      kept = { durable: getOrCreateDurableRequest(key, request, label), request };
      deps.retainToken(request.order_id, request.order_token);
    }
    const { durable, request } = kept;
    let result: JoinFreeSubscriptionResult;
    try {
      const recheck = saved && durable === saved ? async () => {
        const available = await selectPlan(request.access_plan_id);
        if (available.price_id !== request.price_id) {
          throw new SubscriptionJoinError("not_free", "The price of the saved sign-up is no longer offered");
        }
      } : null;
      result = await place(deps, request, recheck, contact, options);
    } catch (error) {
      if (refusalClearsKeptRequest(error) || error instanceof SubscriptionJoinError) clearDurableRequest(durable, label);
      throw error;
    }
    clearDurableRequest(durable, label);
    return result;
  });
}
