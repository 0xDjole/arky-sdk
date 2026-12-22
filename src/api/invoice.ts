import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AttachOutsideInvoiceParams,
  ConfirmInvoiceNumbersParams,
  CreateOutsideCreditNoteParams,
  DeleteOutsideCreditNoteParams,
  DetachOutsideInvoiceParams,
  FindInvoiceNumbersParams,
  FindInvoicesParams,
  FindUnissuedInvoicesParams,
  UnissuedOrderInvoice,
  GetInvoiceParams,
  OrderInvoice,
  InvoiceNumbers,
  IssueInvoiceParams,
  ReissuedInvoice,
  ReissueInvoiceParams,
} from "../types/invoice";
import { requireId } from "../utils/ids";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "invoices";

export const createInvoiceApi = (apiConfig: ApiConfig) => {
  const invoicePath = (spaceId: string, invoiceId: string) => spaceRecordPath(spaceId, collection, invoiceId);

  return {
    find(params: FindInvoicesParams, options?: RequestOptions): Promise<PaginatedResponse<OrderInvoice>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<OrderInvoice>>(spacePath(space_id, collection), {
        ...options,
        params: query,
      });
    },

    findUnissued(params: FindUnissuedInvoicesParams, options?: RequestOptions): Promise<PaginatedResponse<UnissuedOrderInvoice>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<UnissuedOrderInvoice>>(`${spacePath(space_id, collection)}/unissued`, {
        ...options,
        params: query,
      });
    },

    get(params: GetInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      const path = params.order_id
        ? `${spaceRecordPath(params.space_id, "orders", params.order_id)}/${collection}/${segment(params.invoice_id)}`
        : invoicePath(params.space_id, params.invoice_id);
      return apiConfig.httpClient.get<OrderInvoice>(path, options);
    },

    issue(params: IssueInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      return apiConfig.httpClient.post<OrderInvoice>(
        spacePath(params.space_id, collection),
        { order_id: params.order_id, buyer: params.buyer, memo: params.memo },
        options,
      );
    },

    reissue(params: ReissueInvoiceParams, options?: RequestOptions): Promise<ReissuedInvoice> {
      requireId(params.reversal_id, "reversal");
      requireId(params.new_invoice_id, "invoice");
      return apiConfig.httpClient.post<ReissuedInvoice>(
        `${invoicePath(params.space_id, params.invoice_id)}/reissue`,
        {
          expected_updated_at: params.expected_updated_at,
          reversal_id: params.reversal_id,
          new_invoice_id: params.new_invoice_id,
          reason: params.reason,
          buyer: params.buyer,
          memo: params.memo,
          void_order_credit_ids: params.void_order_credit_ids,
        },
        options,
      );
    },

    attachOutside(params: AttachOutsideInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      return apiConfig.httpClient.post<OrderInvoice>(
        `${spacePath(params.space_id, collection)}/outside`,
        { order_id: params.order_id, number: params.number, document: params.document },
        options,
      );
    },

    detachOutside(params: DetachOutsideInvoiceParams, options?: RequestOptions): Promise<OrderInvoice | null> {
      return apiConfig.httpClient.post<OrderInvoice | null>(
        `${invoicePath(params.space_id, params.invoice_id)}/detach`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    createOutsideCreditNote(params: CreateOutsideCreditNoteParams, options?: RequestOptions): Promise<OrderInvoice> {
      requireId(params.id, "credit note");
      return apiConfig.httpClient.post<OrderInvoice>(
        `${invoicePath(params.space_id, params.invoice_id)}/credit-notes`,
        { id: params.id, order_credit_id: params.order_credit_id, number: params.number, document: params.document },
        options,
      );
    },

    deleteOutsideCreditNote(params: DeleteOutsideCreditNoteParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(invoicePath(params.space_id, params.invoice_id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};

export const createInvoiceNumbersApi = (apiConfig: ApiConfig) => ({
  find(params: FindInvoiceNumbersParams, options?: RequestOptions): Promise<PaginatedResponse<InvoiceNumbers>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<InvoiceNumbers>>(spacePath(space_id, "invoice-counters"), {
      ...options,
      params: query,
    });
  },

  confirm(params: ConfirmInvoiceNumbersParams, options?: RequestOptions): Promise<InvoiceNumbers> {
    return apiConfig.httpClient.post<InvoiceNumbers>(
      `${spaceRecordPath(params.space_id, "invoice-counters", params.count_id)}/confirm`,
      { expected_updated_at: params.expected_updated_at, next_number: params.next_number },
      options,
    );
  },
});
