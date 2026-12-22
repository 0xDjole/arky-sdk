import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AllocatePaymentRefundParams,
  CancelPaymentParams,
  CancelPaymentRefundParams,
  CreatePaymentRefundParams,
  DismissIncomingPaymentParams,
  ExhaustedPayment,
  FindIncomingPaymentsParams,
  GetPaymentParams,
  Payment,
  PaymentFindParams,
  PaymentRefundReceiptInput,
  RecordMadePaymentRefundParams,
  RecordPaymentRefundReceiptParams,
  RecordPaymentsParams,
  RecordedPayments,
  ResolvePaymentChargeParams,
  ResolvePaymentHoldParams,
  ResolvePaymentRefundParams,
  RetryIncomingPaymentParams,
  VoidPaymentParams,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "payments";

const paymentPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

const refundPath = (spaceId: string, paymentId: string, refundId: string) =>
  `${paymentPath(spaceId, paymentId)}/refunds/${segment(refundId)}`;

const refundReceiptBody = (receipt: PaymentRefundReceiptInput): PaymentRefundReceiptInput =>
  receipt.type === "sent"
    ? { type: receipt.type, reference: receipt.reference, method: receipt.method }
    : { type: receipt.type, reference: receipt.reference };

export const createPaymentApi = (apiConfig: ApiConfig) => ({
  find(params: PaymentFindParams, options?: RequestOptions): Promise<PaginatedResponse<Payment>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Payment>>(
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  findIncoming(params: FindIncomingPaymentsParams, options?: RequestOptions): Promise<PaginatedResponse<ExhaustedPayment>> {
    const { space_id, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ExhaustedPayment>>(spacePath(space_id, "incoming-payments"), {
      ...options,
      params: { cursor },
    });
  },

  retryIncoming(params: RetryIncomingPaymentParams, options?: RequestOptions): Promise<{ success: boolean }> {
    const { space_id, cursor, job_id, payment_option_id, expected_budget_started_at } = params;
    return apiConfig.httpClient.post<{ success: boolean }>(
      spacePath(space_id, "incoming-payments/retry"),
      { cursor, job_id, payment_option_id, expected_budget_started_at },
      options,
    );
  },

  dismissIncoming(params: DismissIncomingPaymentParams, options?: RequestOptions): Promise<{ success: boolean }> {
    const { space_id, cursor, job_id, payment_option_id, expected_budget_started_at } = params;
    return apiConfig.httpClient.post<{ success: boolean }>(
      spacePath(space_id, "incoming-payments/dismiss"),
      { cursor, job_id, payment_option_id, expected_budget_started_at },
      options,
    );
  },

  get(params: GetPaymentParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.get<Payment>(paymentPath(params.space_id, params.id), options);
  },

  record(params: RecordPaymentsParams, options?: RequestOptions): Promise<RecordedPayments> {
    for (const payment of params.payments) requireId(payment.id, "payment");
    return apiConfig.httpClient.post<RecordedPayments>(
      `${spaceRecordPath(params.space_id, "orders", params.order_id)}/payments`,
      {
        fiscal_device_id: params.fiscal_device_id,
        payments: params.payments.map((payment) => ({
          id: payment.id,
          payment_option_id: payment.payment_option_id,
          money: payment.money,
          method: payment.method,
          reference: payment.reference,
        })),
        ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
        ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
      },
      options,
    );
  },

  void(params: VoidPaymentParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${paymentPath(params.space_id, params.payment_id)}/void`,
      { expected_updated_at: params.expected_updated_at, reason: params.reason },
      options,
    );
  },

  cancel(params: CancelPaymentParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${paymentPath(params.space_id, params.payment_id)}/cancel`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  resolveCharge(params: ResolvePaymentChargeParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${paymentPath(params.space_id, params.payment_id)}/resolve-charge`,
      { expected_updated_at: params.expected_updated_at, outcome: params.outcome },
      options,
    );
  },

  resolveHold(params: ResolvePaymentHoldParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(`${paymentPath(params.space_id, params.payment_id)}/resolve-hold`, {
      expected_updated_at: params.expected_updated_at,
      hold_id: params.hold_id,
      note: params.note,
    }, options);
  },
});

export const createPaymentRefundApi = (apiConfig: ApiConfig) => ({
  create(params: CreatePaymentRefundParams, options?: RequestOptions): Promise<Payment> {
    requireId(params.id, "refund");
    return apiConfig.httpClient.post<Payment>(`${paymentPath(params.space_id, params.payment_id)}/refunds`, {
      id: params.id,
      money: params.money,
      reason: params.reason,
      application: params.application,
      notify_buyer: params.notify_buyer,
      ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
      ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
    }, options);
  },

  recordMade(params: RecordMadePaymentRefundParams, options?: RequestOptions): Promise<Payment> {
    requireId(params.id, "refund");
    return apiConfig.httpClient.post<Payment>(`${paymentPath(params.space_id, params.payment_id)}/refunds/made`, {
      id: params.id,
      money: params.money,
      reason: params.reason,
      application: params.application,
      notify_buyer: params.notify_buyer,
      transaction_id: params.transaction_id,
      ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
      ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
    }, options);
  },

  recordReceipt(params: RecordPaymentRefundReceiptParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${refundPath(params.space_id, params.payment_id, params.refund_id)}/receipts`,
      {
        expected_updated_at: params.expected_updated_at,
        receipt: refundReceiptBody(params.receipt),
      },
      options,
    );
  },

  cancel(params: CancelPaymentRefundParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${refundPath(params.space_id, params.payment_id, params.refund_id)}/cancel`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  resolve(params: ResolvePaymentRefundParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${refundPath(params.space_id, params.payment_id, params.refund_id)}/resolve`,
      { expected_updated_at: params.expected_updated_at, outcome: params.outcome },
      options,
    );
  },

  allocate(params: AllocatePaymentRefundParams, options?: RequestOptions): Promise<Payment> {
    return apiConfig.httpClient.post<Payment>(
      `${refundPath(params.space_id, params.payment_id, params.refund_id)}/allocations`,
      {
        expected_updated_at: params.expected_updated_at,
        application: params.application,
        ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
        ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
      },
      options,
    );
  },
});
