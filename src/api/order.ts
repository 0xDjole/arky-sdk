import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { FindUserOrderFulfillmentsParams, UserOrderFulfillment } from "../types/fulfillment";
import type { Message } from "../types/notification";
import type {
  AnswerBookingByLinkParams,
  AnswerOrderBookingItemParams,
  BookingAnswerResult,
  CancelOrderBookingItemParams,
  CancelOrderParams,
  CancelOrderProductItemParams,
  CheckoutOrderPaymentParams,
  StorefrontAnswerOrderBookingItemParams,
  StorefrontCancelOrderBookingItemParams,
  StorefrontDisputeOrderIdentityParams,
  StorefrontDownloadOrderFileParams,
  StorefrontFindOrdersPaymentsParams,
  CorrectOrderDeliveryAddressParams,
  ExtendOrderPaymentDeadlineParams,
  FindOrderBookingRemindersParams,
  FindOrderFinancialSummariesParams,
  FindOrderPaymentsParams,
  FindOrderProductsParams,
  GetOrderFinancialSummaryParams,
  GetOrderParams,
  GetOrderPaymentParams,
  Order,
  OrderBookingItemReminder,
  OrderBookingItemRow,
  OrderBookingItemsFindParams,
  OrderDetail,
  OrderFinancialSummary,
  OrderFinancialSummaryOfOrder,
  OrderFindParams,
  OrderProduct,
  RescheduleOrderBookingItemParams,
  RescheduleOrderBookingSeriesParams,
  ResendOrderCopyParams,
  ResumeOrderPaymentParams,
  RevokeOrderFilesParams,
  StepOrderBookingItemParams,
  TakeOffOrderBookingAddonParams,
  UpdateOrderBookingItemParams,
  UpdateOrderParams,
} from "../types/order";
import type { DigitalDownload } from "../types/product";
import type {
  CreateOrderCreditParams,
  FindOrderCreditsParams,
  GetOrderCreditParams,
  OrderCredit,
  RefundOrderParams,
  VoidOrderCreditParams,
} from "../types/orderCredit";
import type { CheckoutPaymentAction, OrderCheckoutPayment, Payment, PaymentsByOrder } from "../types/payment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "orders";

export const createOrderApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const orderPath = (spaceId: string, orderId: string) => spaceRecordPath(spaceId, collection, orderId);
  const bookingItemRoot = (spaceId: string, orderId: string, orderBookingItemId: string) =>
    `${orderPath(spaceId, orderId)}/booking-lines/${segment(orderBookingItemId)}`;
  const bookingItemPath = (spaceId: string, orderId: string, orderBookingItemId: string, verb: string) =>
    `${bookingItemRoot(spaceId, orderId, orderBookingItemId)}/${verb}`;
  const creditsPath = (spaceId: string, orderId: string) => `${orderPath(spaceId, orderId)}/credits`;

  return {
    find(params: OrderFindParams, options?: RequestOptions): Promise<PaginatedResponse<Order>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Order>>(spacePath(space_id, `${collection}/query`), body, options);
    },

    findBookingItems(
      params: OrderBookingItemsFindParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<OrderBookingItemRow>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<OrderBookingItemRow>>(
        spacePath(space_id, `${collection}/booking-lines/query`),
        body,
        options,
      );
    },

    get(params: GetOrderParams, options?: RequestOptions): Promise<OrderDetail> {
      return apiConfig.httpClient.get<OrderDetail>(orderPath(params.space_id, params.id), options);
    },

    update(params: UpdateOrderParams, options?: RequestOptions): Promise<Order> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<Order>(orderPath(space_id, id), body, options);
    },

    extendPaymentDeadline(params: ExtendOrderPaymentDeadlineParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.put<Order>(
        `${orderPath(params.space_id, params.order_id)}/payment-deadline`,
        {
          expires_at: params.expires_at,
          expected_updated_at: params.expected_updated_at,
        },
        options,
      );
    },

    correctDeliveryAddress(params: CorrectOrderDeliveryAddressParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.put<Order>(
        `${orderPath(params.space_id, params.order_id)}/deliveries/${segment(params.delivery_id)}/address`,
        { expected_updated_at: params.expected_updated_at, address: params.address },
        options,
      );
    },

    findBookingReminders(params: FindOrderBookingRemindersParams, options?: RequestOptions): Promise<OrderBookingItemReminder[]> {
      return apiConfig.httpClient.get<OrderBookingItemReminder[]>(
        `${orderPath(params.space_id, params.order_id)}/booking-lines/${segment(params.order_booking_item_id)}/reminders`,
        options,
      );
    },

    findProducts(params: FindOrderProductsParams, options?: RequestOptions): Promise<OrderProduct[]> {
      return apiConfig.httpClient.get<OrderProduct[]>(`${orderPath(params.space_id, params.order_id)}/products`, {
        ...options,
        params: { ids: params.ids },
      });
    },

    findFulfillments(
      params: FindUserOrderFulfillmentsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<UserOrderFulfillment>> {
      return apiConfig.httpClient.get<PaginatedResponse<UserOrderFulfillment>>(
        `${orderPath(params.space_id, params.order_id)}/fulfillments`,
        { ...options, params: { limit: params.limit, cursor: params.cursor } },
      );
    },

    downloadFile(params: StorefrontDownloadOrderFileParams, options?: RequestOptions): Promise<DigitalDownload> {
      return apiConfig.httpClient.get<DigitalDownload>(
        `${orderPath(params.space_id, params.order_id)}/digital-lines/${segment(params.line_id)}/files/${segment(params.media_id)}/download`,
        options,
      );
    },

    revokeFiles(params: RevokeOrderFilesParams, options?: RequestOptions): Promise<Order> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<Order>(`${orderPath(space_id, id)}/files/revoke`, body, options);
    },

    async resendCopy(params: ResendOrderCopyParams, options?: RequestOptions): Promise<Message> {
      requireId(params.id, "copy");
      return apiConfig.httpClient.post<Message>(
        `${orderPath(params.space_id, params.order_id)}/resend-copy`,
        { id: params.id, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    async cancel(params: CancelOrderParams, options?: RequestOptions): Promise<Order> {
      if (typeof params.notify_party !== "boolean") throw new TypeError("Cancellation requires an explicit notify_party choice");
      return apiConfig.httpClient.post<Order>(
        `${orderPath(params.space_id, params.order_id)}/cancel`,
        {
          expected_updated_at: params.expected_updated_at,
          notify_party: params.notify_party,
          end_subscriptions: params.end_subscriptions,
          settlement: params.settlement,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    async refund(params: RefundOrderParams, options?: RequestOptions): Promise<OrderCredit> {
      requireId(params.credit_id, "credit");
      requireId(params.refund_id, "refund");
      if (typeof params.notify_party !== "boolean") throw new TypeError("A refund requires an explicit notify_party choice");
      const { space_id, order_id, ...body } = params;
      return apiConfig.httpClient.post<OrderCredit>(`${orderPath(space_id, order_id)}/refund`, body, options);
    },

    async cancelProductItem(params: CancelOrderProductItemParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      if (typeof params.notify_party !== "boolean") throw new TypeError("Cancellation requires an explicit notify_party choice");
      return apiConfig.httpClient.post<Order>(
        `${orderPath(params.space_id, params.order_id)}/product-lines/${segment(params.line_id)}/cancel`,
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          notify_party: params.notify_party,
          units: params.units,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    async cancelBookingItem(
      params: CancelOrderBookingItemParams | StorefrontCancelOrderBookingItemParams,
      options?: RequestOptions,
    ): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      const staff = "notify_party" in params ? params : undefined;
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "cancel"),
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          ...(staff
            ? {
                notify_party: staff.notify_party,
                settlement: staff.settlement,
                ...(staff.cashier_name !== undefined ? { cashier_name: staff.cashier_name } : {}),
                ...(staff.cashier_tax_id !== undefined ? { cashier_tax_id: staff.cashier_tax_id } : {}),
                ...(staff.fiscal_device_id !== undefined ? { fiscal_device_id: staff.fiscal_device_id } : {}),
              }
            : {}),
        },
        options,
      );
    },

    rescheduleBookingItem(
      params: RescheduleOrderBookingItemParams,
      options?: RequestOptions,
    ): Promise<Order> {
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "reschedule"),
        {
          expected_updated_at: params.expected_updated_at,
          starts_at: params.starts_at,
        },
        options,
      );
    },

    async cancelBookingSeries(params: CancelOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      if (typeof params.notify_party !== "boolean") throw new TypeError("Cancellation requires an explicit notify_party choice");
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "series/cancel"),
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          notify_party: params.notify_party,
          settlement: params.settlement,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    rescheduleBookingSeries(params: RescheduleOrderBookingSeriesParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "series/reschedule"),
        {
          expected_updated_at: params.expected_updated_at,
          update: params.update,
          notify_party: params.notify_party,
          allow_overbook: params.allow_overbook,
        },
        options,
      );
    },

    async updateBookingItem(params: UpdateOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      if (typeof params.notify_party !== "boolean") throw new TypeError("A booking change requires an explicit notify_party choice");
      return apiConfig.httpClient.put<Order>(
        bookingItemRoot(params.space_id, params.order_id, params.order_booking_item_id),
        {
          expected_updated_at: params.expected_updated_at,
          update: params.update,
          notify_party: params.notify_party,
          allow_overbook: params.allow_overbook,
        },
        options,
      );
    },

    async takeOffBookingAddon(params: TakeOffOrderBookingAddonParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, `addons/${segment(params.line_id)}/take-off`),
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    stepBookingItem(params: StepOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      const body =
        params.step === "attended" || params.step === "no_show"
          ? {
              step: params.step,
              expected_updated_at: params.expected_updated_at,
              fiscal_device_id: params.fiscal_device_id,
              ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
              ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
            }
          : { step: params.step, expected_updated_at: params.expected_updated_at };
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "step"),
        body,
        options,
      );
    },

    answerBookingItem(
      params: AnswerOrderBookingItemParams | StorefrontAnswerOrderBookingItemParams,
      options?: RequestOptions,
    ): Promise<Order> {
      const body =
        "expected_updated_at" in params
          ? { expected_updated_at: params.expected_updated_at, answer: params.answer }
          : { starts_at: params.starts_at, answer: params.answer };
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "response"),
        body,
        options,
      );
    },

    answerBookingByLink(params: AnswerBookingByLinkParams, options?: RequestOptions): Promise<BookingAnswerResult> {
      return publicHttpClient.post<BookingAnswerResult>(
        spacePath(params.space_id, "orders/booking-response"),
        { token: params.token, answer: params.answer },
        options,
      );
    },

    async disputeIdentity(params: StorefrontDisputeOrderIdentityParams, options?: RequestOptions): Promise<void> {
      return apiConfig.httpClient.post<void>(
        `${orderPath(params.space_id, requireId(params.order_id, "order"))}/dispute-identity`,
        undefined,
        options,
      );
    },

    getFinancialSummary(params: GetOrderFinancialSummaryParams, options?: RequestOptions): Promise<OrderFinancialSummary> {
      return apiConfig.httpClient.get<OrderFinancialSummary>(`${orderPath(params.space_id, params.id)}/financial-summary`, options);
    },

    findFinancialSummaries(
      params: FindOrderFinancialSummariesParams,
      options?: RequestOptions,
    ): Promise<OrderFinancialSummaryOfOrder[]> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<OrderFinancialSummaryOfOrder[]>(spacePath(space_id, `${collection}/financial-summaries`), {
        ...options,
        params: query,
      });
    },

    findPayments(params: FindOrderPaymentsParams, options?: RequestOptions): Promise<Payment[]> {
      return apiConfig.httpClient.get<Payment[]>(`${orderPath(params.space_id, params.order_id)}/payments`, options);
    },

    findOrdersPayments(params: StorefrontFindOrdersPaymentsParams, options?: RequestOptions): Promise<PaymentsByOrder[]> {
      return apiConfig.httpClient.get<PaymentsByOrder[]>(spacePath(params.space_id, "order-payments"), {
        ...options,
        params: { order_ids: params.order_ids },
      });
    },

    getPayment(params: GetOrderPaymentParams, options?: RequestOptions): Promise<Payment> {
      return apiConfig.httpClient.get<Payment>(
        `${orderPath(params.space_id, params.order_id)}/payments/${segment(params.payment_id)}`,
        options,
      );
    },

    resumePayment(params: ResumeOrderPaymentParams, options?: RequestOptions): Promise<CheckoutPaymentAction> {
      return apiConfig.httpClient.post<CheckoutPaymentAction>(
        `${orderPath(params.space_id, params.order_id)}/payment-action`,
        params.return_url !== undefined ? { return_url: params.return_url } : undefined,
        options,
      );
    },

    checkoutPayment(params: CheckoutOrderPaymentParams, options?: RequestOptions): Promise<OrderCheckoutPayment> {
      if (params.id !== undefined) requireId(params.id, "payment");
      return apiConfig.httpClient.post<OrderCheckoutPayment>(
        `${orderPath(params.space_id, params.order_id)}/payments/checkout`,
        {
          ...(params.id !== undefined ? { id: params.id } : {}),
          payment_option_id: params.payment_option_id,
          ...(params.return_url !== undefined ? { return_url: params.return_url } : {}),
        },
        options,
      );
    },

    credit: {
      find(params: FindOrderCreditsParams, options?: RequestOptions): Promise<PaginatedResponse<OrderCredit>> {
        const { space_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<OrderCredit>>(spacePath(space_id, "order-credits/by-filter"), { ...options, params: query });
      },

      get(params: GetOrderCreditParams, options?: RequestOptions): Promise<OrderCredit> {
        return apiConfig.httpClient.get<OrderCredit>(
          `${creditsPath(params.space_id, params.order_id)}/${segment(params.order_credit_id)}`,
          options,
        );
      },

      async create(params: CreateOrderCreditParams, options?: RequestOptions): Promise<OrderCredit> {
        requireId(params.id, "credit");
        const { space_id, order_id, ...body } = params;
        return apiConfig.httpClient.post<OrderCredit>(creditsPath(space_id, order_id), body, options);
      },

      void(params: VoidOrderCreditParams, options?: RequestOptions): Promise<OrderCredit> {
        return apiConfig.httpClient.post<OrderCredit>(
          `${creditsPath(params.space_id, params.order_id)}/${segment(params.order_credit_id)}/void`,
          { expected_updated_at: params.expected_updated_at, reason: params.reason },
          options,
        );
      },
    },
  };
};
