import { isOrderToken } from "../utils/orderToken";
import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { TransportOptions } from "../types/httpClient";
import type {
  AddCartLineParams,
  Cart,
  CartFindParams,
  CartQuote,
  CheckoutAcceptance,
  CheckoutCartOnAccountParams,
  CheckoutCartParams,
  ClearCartParams,
  CreateCartOfferParams,
  CreateCartParams,
  CreatedCart,
  GetCartOrderParams,
  GetCartParams,
  QuoteCartFutureDeliveriesParams,
  QuoteCartOfferParams,
  QuoteCartParams,
  QuotePurchaseParams,
  RemoveCartLineParams,
  SelectCartShippingMethodParams,
  SendCartOfferParams,
  SetCartDiscountParams,
  SetCartFutureDeliveriesParams,
  StorefrontFindOpenCartsParams,
  StorefrontOpenCarts,
  SubscriptionDeliveryOffers,
  UpdateCartParams,
  WithdrawCartOfferParams,
} from "../types/cart";
import type {
  CartConfirmation,
  CartLinkAcceptance,
  CartLinkPreview,
  CartReview,
  StorefrontAcceptCartLinkParams,
  StorefrontPrecheckCartParams,
  StorefrontPreviewCartLinkParams,
  StorefrontProveCartCodeParams,
  IssueCartCodeParams,
  ProveCartCodeParams,
  ReviewCartParams,
} from "../types/checkoutPolicy";
import type { PaginatedResponse } from "../types/common";
import type { Order } from "../types/order";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { stripUndefinedQuery } from "../utils/queryParams";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "carts";

export const createCartApi = (apiConfig: ApiConfig) => {
  const cartPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);
  const action = <T>(spaceId: string, id: string, path: string, body: object, options?: TransportOptions<T>) =>
    apiConfig.httpClient.post<T>(`${cartPath(spaceId, id)}/${path}`, body, options);

  return {
    find(params: CartFindParams, options?: RequestOptions): Promise<PaginatedResponse<Cart>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Cart>>(spacePath(space_id, `${collection}/query`), body, options);
    },

    get(params: GetCartParams, options?: TransportOptions<Cart>): Promise<Cart> {
      return apiConfig.httpClient.get<Cart>(cartPath(params.space_id, params.id), options);
    },

    findOpen(params: StorefrontFindOpenCartsParams, options?: TransportOptions<StorefrontOpenCarts>): Promise<StorefrontOpenCarts> {
      return apiConfig.httpClient.get<StorefrontOpenCarts>(spacePath(params.space_id, `${collection}/open`), {
        ...options,
        params: stripUndefinedQuery({
          ...(options?.params ?? {}),
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          ...(params.market_id !== undefined ? { market_id: requireId(params.market_id, "market") } : {}),
          ...(params.language !== undefined ? { language: params.language } : {}),
        }),
      });
    },

    getOrder(params: GetCartOrderParams, options?: RequestOptions): Promise<Order | null> {
      requireId(params.id, "cart");
      return apiConfig.httpClient.get<Order | null>(`${cartPath(params.space_id, params.id)}/order`, options);
    },

    create(params: CreateCartParams, options?: TransportOptions<CreatedCart>): Promise<CreatedCart> {
      requireId(params.id, "cart");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<CreatedCart>(spacePath(space_id, collection), body, options);
    },

    update(params: UpdateCartParams, options?: TransportOptions<Cart>): Promise<Cart> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<Cart>(cartPath(space_id, id), body, options);
    },

    addLine(params: AddCartLineParams, options?: TransportOptions<Cart>): Promise<Cart> {
      requireId(params.line.id, "cart line");
      return action<Cart>(
        params.space_id,
        params.id,
        "lines",
        { expected_updated_at: params.expected_updated_at, line: params.line },
        options,
      );
    },

    removeLine(params: RemoveCartLineParams, options?: TransportOptions<Cart>): Promise<Cart> {
      return action<Cart>(
        params.space_id,
        params.id,
        "lines/remove",
        { expected_updated_at: params.expected_updated_at, cart_line_id: params.cart_line_id },
        options,
      );
    },

    clear(params: ClearCartParams, options?: TransportOptions<Cart>): Promise<Cart> {
      return action<Cart>(params.space_id, params.id, "clear", { expected_updated_at: params.expected_updated_at }, options);
    },

    selectShippingMethod(params: SelectCartShippingMethodParams, options?: TransportOptions<Cart>): Promise<Cart> {
      return action<Cart>(
        params.space_id,
        params.id,
        "shipping-method",
        { expected_updated_at: params.expected_updated_at, shipping_method_id: params.shipping_method_id },
        options,
      );
    },

    setDiscount(params: SetCartDiscountParams, options?: RequestOptions): Promise<Cart> {
      return action<Cart>(
        params.space_id,
        params.id,
        "discount",
        { expected_updated_at: params.expected_updated_at, discounts: params.discounts, lines: params.lines },
        options,
      );
    },

    setFutureDeliveries(params: SetCartFutureDeliveriesParams, options?: TransportOptions<Cart>): Promise<Cart> {
      return apiConfig.httpClient.put<Cart>(
        `${cartPath(params.space_id, params.id)}/future-deliveries`,
        { expected_updated_at: params.expected_updated_at, subscriptions: params.subscriptions },
        options,
      );
    },

    quoteFutureDeliveries(
      params: Omit<QuoteCartFutureDeliveriesParams, "language"> & { language?: string },
      options?: TransportOptions<SubscriptionDeliveryOffers[]>,
    ): Promise<SubscriptionDeliveryOffers[]> {
      return action<SubscriptionDeliveryOffers[]>(
        params.space_id,
        params.id,
        "future-delivery-quote",
        {
          ...(params.language !== undefined ? { language: params.language } : {}),
          subscriptions: params.subscriptions,
        },
        options,
      );
    },

    quote(
      params: Omit<QuoteCartParams, "language"> & { language?: string },
      options?: TransportOptions<CartQuote>,
    ): Promise<CartQuote> {
      return action<CartQuote>(
        params.space_id,
        params.id,
        "quote",
        stripUndefinedQuery({
          ...(params.language !== undefined ? { language: params.language } : {}),
          ...(params.contact_email !== undefined ? { contact_email: params.contact_email } : {}),
          ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
        }),
        options,
      );
    },

    quotePurchase(params: QuotePurchaseParams, options?: RequestOptions): Promise<CartQuote> {
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<CartQuote>(spacePath(space_id, "orders/quote"), body, options);
    },

    offer: {
      create(params: CreateCartOfferParams, options?: RequestOptions): Promise<Cart> {
        const { space_id, id, ...body } = params;
        return action<Cart>(space_id, id, "offer", body, options);
      },

      quote(params: QuoteCartOfferParams, options?: RequestOptions): Promise<CartQuote> {
        return action<CartQuote>(
          params.space_id,
          params.id,
          "offer/quote",
          { expected_updated_at: params.expected_updated_at, language: params.language },
          options,
        );
      },

      send(params: SendCartOfferParams, options?: RequestOptions): Promise<Cart> {
        const { space_id, id, ...body } = params;
        return action<Cart>(space_id, id, "offer/send", body, options);
      },

      withdraw(params: WithdrawCartOfferParams, options?: RequestOptions): Promise<Cart> {
        return action<Cart>(
          params.space_id,
          params.id,
          "offer/withdraw",
          { expected_updated_at: params.expected_updated_at },
          options,
        );
      },
    },

    checkout(params: CheckoutCartParams, options?: RequestOptions): Promise<CheckoutAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<CheckoutAcceptance>(spacePath(space_id, `${collection}/accept`), body, options);
    },

    checkoutOnAccount(params: CheckoutCartOnAccountParams, options?: RequestOptions): Promise<CheckoutAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<CheckoutAcceptance>(
        spacePath(space_id, `${collection}/accept-on-account`),
        body,
        options,
      );
    },

    precheck(params: Pick<StorefrontPrecheckCartParams, "space_id" | "id" | "phone" | "email">, options?: TransportOptions<CartConfirmation>): Promise<CartConfirmation> {
      return action<CartConfirmation>(
        params.space_id,
        params.id,
        "confirmation/precheck",
        { phone: params.phone, email: params.email },
        options,
      );
    },

    review(params: ReviewCartParams, options?: TransportOptions<CartReview>): Promise<CartReview> {
      return action<CartReview>(
        params.space_id,
        params.id,
        "confirmation/review",
        {
          expected_updated_at: params.expected_updated_at,
          presentation_digest: params.presentation_digest,
          language: params.language,
          phone: params.phone,
          email: params.email,
        },
        options,
      );
    },

    issueCode(params: IssueCartCodeParams, options?: TransportOptions<CartConfirmation>): Promise<CartConfirmation> {
      requireId(params.confirmation_id, "cart confirmation");
      return action<CartConfirmation>(
        params.space_id,
        params.id,
        "confirmation/challenges",
        {
          confirmation_id: params.confirmation_id,
          method: params.method,
          language: params.language,
          ...(params.continuation !== undefined ? { continuation: params.continuation } : {}),
        },
        options,
      );
    },

    proveCode(
      params: ProveCartCodeParams | StorefrontProveCartCodeParams,
      options?: TransportOptions<CartConfirmation>,
    ): Promise<CartConfirmation> {
      requireId(params.confirmation_id, "cart confirmation");
      return action<CartConfirmation>(
        params.space_id,
        params.id,
        "confirmation/code",
        {
          confirmation_id: params.confirmation_id,
          ...(params.challenge_id !== undefined ? { challenge_id: params.challenge_id } : {}),
          code: params.code,
          continuation: params.continuation,
        },
        options,
      );
    },

    previewLink(params: StorefrontPreviewCartLinkParams, options?: TransportOptions<CartLinkPreview>): Promise<CartLinkPreview> {
      return apiConfig.httpClient.get<CartLinkPreview>(
        spacePath(params.space_id, `${collection}/links/${segment(params.token)}`),
        {
          ...options,
          params: stripUndefinedQuery({
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            market_id: params.market_id,
            language: params.language,
          }),
        },
      );
    },

    acceptLink(params: StorefrontAcceptCartLinkParams, options?: TransportOptions<CartLinkAcceptance>): Promise<CartLinkAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      const { space_id, token } = params;
      return apiConfig.httpClient.post<CartLinkAcceptance>(
        spacePath(space_id, `${collection}/links/${segment(token)}/accept`),
        {
          continuation: params.continuation,
          order_id: params.order_id,
          order_token: params.order_token,
          expected_updated_at: params.expected_updated_at,
          presentation_digest: params.presentation_digest,
          language: params.language,
          purchase_order: params.purchase_order,
          payment: params.payment,
        },
        {
          ...options,
          params: stripUndefinedQuery({
            ...(options?.params ?? {}),
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            market_id: params.market_id,
            language: params.language,
          }),
        },
      );
    },
  };
};
