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
  ClientAnswerOrderBookingItemParams,
  ClientCancelOrderBookingItemParams,
  ClientDisputeOrderIdentityParams,
  ClientDownloadOrderAssetParams,
  ClientFindOrdersPaymentsParams,
  ClientRescheduleOrderBookingItemParams,
  CorrectOrderDeliveryAddressParams,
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
  ResendOrderReceiptParams,
  ResizeOrderBookingItemParams,
  ResumeOrderPaymentParams,
  RevokeOrderAccessParams,
  StepOrderBookingItemParams,
  TakeOffOrderBookingSupplementParams,
  UpdateOrderBookingItemParams,
  UpdateOrderParams,
  VisitStep,
} from "../types/order";
import type { DigitalDownload } from "../types/product";
import type {
  CreateOrderCreditParams,
  FindOrderCreditsParams,
  GetOrderCreditParams,
  OrderCredit,
  VoidOrderCreditParams,
} from "../types/orderCredit";
import type { CheckoutPaymentAction, OrderCheckoutPayment, OrderPayments, Payment } from "../types/payment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "orders";

export const createOrderApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const orderPath = (spaceId: string, orderId: string) => spaceRecordPath(spaceId, collection, orderId);
  const bookingItemRoot = (spaceId: string, orderId: string, orderBookingItemId: string) =>
    `${orderPath(spaceId, orderId)}/booking-items/${segment(orderBookingItemId)}`;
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
        spacePath(space_id, `${collection}/booking-items/query`),
        body,
        options,
      );
    },

    get(params: GetOrderParams, options?: RequestOptions): Promise<OrderDetail> {
      return apiConfig.httpClient.get<OrderDetail>(orderPath(params.space_id, params.id), options);
    },

    update(params: UpdateOrderParams, options?: RequestOptions): Promise<Order> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.patch<Order>(orderPath(space_id, id), body, options);
    },

    correctDeliveryAddress(params: CorrectOrderDeliveryAddressParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.patch<Order>(
        `${orderPath(params.space_id, params.order_id)}/deliveries/${segment(params.delivery_id)}/address`,
        { expected_updated_at: params.expected_updated_at, address: params.address },
        options,
      );
    },

    findBookingReminders(params: FindOrderBookingRemindersParams, options?: RequestOptions): Promise<OrderBookingItemReminder[]> {
      return apiConfig.httpClient.get<OrderBookingItemReminder[]>(
        `${orderPath(params.space_id, params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reminders`,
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

    downloadAsset(params: ClientDownloadOrderAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
      return apiConfig.httpClient.get<DigitalDownload>(
        `${orderPath(params.space_id, params.order_id)}/digital-lines/${segment(params.line_id)}/assets/${segment(params.media_id)}/download`,
        options,
      );
    },

    revokeAccess(params: RevokeOrderAccessParams, options?: RequestOptions): Promise<Order> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<Order>(`${orderPath(space_id, id)}/access/revoke`, body, options);
    },

    async resendReceipt(params: ResendOrderReceiptParams, options?: RequestOptions): Promise<Message> {
      requireId(params.id, "receipt");
      return apiConfig.httpClient.post<Message>(
        `${orderPath(params.space_id, params.order_id)}/resend-receipt`,
        { id: params.id, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    async cancel(params: CancelOrderParams, options?: RequestOptions): Promise<Order> {
      if (typeof params.notify_user !== "boolean") throw new TypeError("Cancellation requires an explicit user email choice");
      return apiConfig.httpClient.post<Order>(
        `${orderPath(params.space_id, params.order_id)}/cancel`,
        {
          expected_updated_at: params.expected_updated_at,
          notify_user: params.notify_user,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    async cancelProductItem(params: CancelOrderProductItemParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      if (typeof params.notify_user !== "boolean") throw new TypeError("Cancellation requires an explicit user email choice");
      return apiConfig.httpClient.post<Order>(
        `${orderPath(params.space_id, params.order_id)}/product-items/${segment(params.line_id)}/cancel`,
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          notify_user: params.notify_user,
          units: params.units,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    async cancelBookingItem(
      params: CancelOrderBookingItemParams | ClientCancelOrderBookingItemParams,
      options?: RequestOptions,
    ): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      const staff = "notify_user" in params ? params : undefined;
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "cancel"),
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          ...(staff
            ? {
                notify_user: staff.notify_user,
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
      params: RescheduleOrderBookingItemParams | ClientRescheduleOrderBookingItemParams,
      options?: RequestOptions,
    ): Promise<Order> {
      const notifyUser = "notify_user" in params ? params.notify_user : undefined;
      const allowOverbook = "allow_overbook" in params ? params.allow_overbook : undefined;
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "reschedule"),
        {
          expected_updated_at: params.expected_updated_at,
          starts_at: params.starts_at,
          ...(notifyUser !== undefined ? { notify_user: notifyUser } : {}),
          ...(allowOverbook !== undefined ? { allow_overbook: allowOverbook } : {}),
        },
        options,
      );
    },

    async cancelBookingSeries(params: CancelOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      if (typeof params.notify_user !== "boolean") throw new TypeError("Cancellation requires an explicit user email choice");
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "series/cancel"),
        {
          order_credit_id: params.order_credit_id,
          expected_updated_at: params.expected_updated_at,
          notify_user: params.notify_user,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
          fiscal_device_id: params.fiscal_device_id,
        },
        options,
      );
    },

    rescheduleBookingSeries(params: RescheduleOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "series/reschedule"),
        {
          expected_updated_at: params.expected_updated_at,
          starts_at: params.starts_at,
          notify_user: params.notify_user,
          allow_overbook: params.allow_overbook,
        },
        options,
      );
    },

    resizeBookingItem(params: ResizeOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, "resize"),
        { expected_updated_at: params.expected_updated_at, ends_at: params.ends_at },
        options,
      );
    },

    async updateBookingItem(params: UpdateOrderBookingItemParams, options?: RequestOptions): Promise<Order> {
      if (typeof params.notify_user !== "boolean") throw new TypeError("A booking change requires an explicit user email choice");
      return apiConfig.httpClient.patch<Order>(
        bookingItemRoot(params.space_id, params.order_id, params.order_booking_item_id),
        {
          expected_updated_at: params.expected_updated_at,
          update: params.update,
          notify_user: params.notify_user,
          allow_overbook: params.allow_overbook,
        },
        options,
      );
    },

    async takeOffBookingSupplement(params: TakeOffOrderBookingSupplementParams, options?: RequestOptions): Promise<Order> {
      requireId(params.order_credit_id, "credit");
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, `supplements/${segment(params.line_id)}/take-off`),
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
      const verbs: Record<VisitStep, string> = {
        upcoming: "upcoming",
        waiting: "waiting",
        in_progress: "in-progress",
        attended: "attend",
        no_show: "no-show",
      };
      const body =
        params.step === "attended" || params.step === "no_show"
          ? {
              expected_updated_at: params.expected_updated_at,
              fiscal_device_id: params.fiscal_device_id,
              ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
              ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
            }
          : { expected_updated_at: params.expected_updated_at };
      return apiConfig.httpClient.post<Order>(
        bookingItemPath(params.space_id, params.order_id, params.order_booking_item_id, verbs[params.step]),
        body,
        options,
      );
    },

    answerBookingItem(
      params: AnswerOrderBookingItemParams | ClientAnswerOrderBookingItemParams,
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

    async disputeIdentity(params: ClientDisputeOrderIdentityParams, options?: RequestOptions): Promise<void> {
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

    findOrdersPayments(params: ClientFindOrdersPaymentsParams, options?: RequestOptions): Promise<OrderPayments[]> {
      return apiConfig.httpClient.get<OrderPayments[]>(spacePath(params.space_id, "order-payments"), {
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
        return apiConfig.httpClient.get<PaginatedResponse<OrderCredit>>(spacePath(space_id, "order-credits"), { ...options, params: query });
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
