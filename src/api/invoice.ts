import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AttachOutsideInvoiceParams,
  ConfirmInvoiceCountersParams,
  CreateOutsideCreditNoteParams,
  DeleteOutsideCreditNoteParams,
  DetachOutsideInvoiceParams,
  FindInvoiceCountersParams,
  FindOrderInvoicesParams,
  FindUnissuedOrderInvoicesParams,
  UnissuedOrderInvoice,
  GetOrderInvoiceParams,
  OrderInvoice,
  OrderInvoiceFindParams,
  InvoiceCounter,
  IssueOrderInvoiceParams,
  ReissuedOrderInvoice,
  ReissueOrderInvoiceParams,
} from "../types/invoice";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "order-invoices";

export const createOrderInvoiceApi = (apiConfig: ApiConfig) => {
  const invoicePath = (spaceId: string, orderInvoiceId: string) => spaceRecordPath(spaceId, collection, orderInvoiceId);

  return {
    find(
      params: FindOrderInvoicesParams | OrderInvoiceFindParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<OrderInvoice>> {
      if ("index" in params) {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<OrderInvoice>>(
          `${spacePath(space_id, collection)}/query`,
          body,
          options,
        );
      }
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<OrderInvoice>>(spacePath(space_id, `${collection}/by-filter`), {
        ...options,
        params: query,
      });
    },

    findUnissued(params: FindUnissuedOrderInvoicesParams, options?: RequestOptions): Promise<PaginatedResponse<UnissuedOrderInvoice>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<UnissuedOrderInvoice>>(`${spacePath(space_id, collection)}/unissued`, {
        ...options,
        params: query,
      });
    },

    get(params: GetOrderInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      const path = params.order_id
        ? `${spaceRecordPath(params.space_id, "orders", params.order_id)}/invoices/${segment(params.order_invoice_id)}`
        : invoicePath(params.space_id, params.order_invoice_id);
      return apiConfig.httpClient.get<OrderInvoice>(path, options);
    },

    issue(params: IssueOrderInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      return apiConfig.httpClient.post<OrderInvoice>(
        spacePath(params.space_id, collection),
        { order_id: params.order_id, party: params.party, memo: params.memo },
        options,
      );
    },

    reissue(params: ReissueOrderInvoiceParams, options?: RequestOptions): Promise<ReissuedOrderInvoice> {
      requireId(params.reversal_id, "reversal");
      requireId(params.new_invoice_id, "invoice");
      return apiConfig.httpClient.post<ReissuedOrderInvoice>(
        `${invoicePath(params.space_id, params.order_invoice_id)}/reissue`,
        {
          expected_updated_at: params.expected_updated_at,
          reversal_id: params.reversal_id,
          new_invoice_id: params.new_invoice_id,
          reason: params.reason,
          party: params.party,
          memo: params.memo,
          void_order_credit_ids: params.void_order_credit_ids,
        },
        options,
      );
    },

    attachOutside(params: AttachOutsideInvoiceParams, options?: RequestOptions): Promise<OrderInvoice> {
      return apiConfig.httpClient.post<OrderInvoice>(
        `${spacePath(params.space_id, collection)}/outside`,
        {
          order_id: params.order_id,
          expected_updated_at: params.expected_updated_at,
          number: params.number,
          issued_on: params.issued_on,
          document: params.document,
        },
        options,
      );
    },

    detachOutside(params: DetachOutsideInvoiceParams, options?: RequestOptions): Promise<OrderInvoice | null> {
      return apiConfig.httpClient.post<OrderInvoice | null>(
        `${invoicePath(params.space_id, params.order_invoice_id)}/detach`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    createOutsideCreditNote(params: CreateOutsideCreditNoteParams, options?: RequestOptions): Promise<OrderInvoice> {
      requireId(params.id, "credit note");
      return apiConfig.httpClient.post<OrderInvoice>(
        `${invoicePath(params.space_id, params.order_invoice_id)}/credit-notes`,
        {
          id: params.id,
          order_credit_id: params.order_credit_id,
          number: params.number,
          issued_on: params.issued_on,
          document: params.document,
        },
        options,
      );
    },

    deleteOutsideCreditNote(params: DeleteOutsideCreditNoteParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(invoicePath(params.space_id, params.order_invoice_id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};

export const createInvoiceCountersApi = (apiConfig: ApiConfig) => ({
  find(params: FindInvoiceCountersParams, options?: RequestOptions): Promise<PaginatedResponse<InvoiceCounter>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<InvoiceCounter>>(spacePath(space_id, "invoice-counters"), {
      ...options,
      params: query,
    });
  },

  confirm(params: ConfirmInvoiceCountersParams, options?: RequestOptions): Promise<InvoiceCounter> {
    return apiConfig.httpClient.post<InvoiceCounter>(
      `${spacePath(params.space_id, "invoice-counters")}/confirm`,
      { target: params.target, expected_updated_at: params.expected_updated_at, next_number: params.next_number },
      options,
    );
  },
});
