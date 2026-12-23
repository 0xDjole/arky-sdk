import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CopyFiscalReceiptParams,
  CorrectFiscalReceiptParams,
  DeliverFiscalReceiptParams,
  FindFiscalReceiptsByOrderParams,
  FiscalReceiptDetail,
  FiscalReceiptFindParams,
  GetFiscalReceiptParams,
  IssueFiscalReceiptsParams,
  SettleFiscalReceiptParams,
} from "../types/fiscalReceipt";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "fiscal-receipts";

export const createFiscalReceiptApi = (apiConfig: ApiConfig) => {
  const receiptPath = (spaceId: string, fiscalReceiptId: string) =>
    spaceRecordPath(spaceId, collection, fiscalReceiptId);

  return {
    find(params: FiscalReceiptFindParams, options?: RequestOptions): Promise<PaginatedResponse<FiscalReceiptDetail>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<FiscalReceiptDetail>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    findByOrder(
      params: FindFiscalReceiptsByOrderParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<FiscalReceiptDetail>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<FiscalReceiptDetail>>(spacePath(space_id, collection), {
        ...options,
        params: query,
      });
    },

    get(params: GetFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      return apiConfig.httpClient.get<FiscalReceiptDetail>(receiptPath(params.space_id, params.fiscal_receipt_id), options);
    },

    copy(params: CopyFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      requireId(params.id, "fiscal receipt");
      return apiConfig.httpClient.post<FiscalReceiptDetail>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/copy`,
        { id: params.id, cashier_name: params.cashier_name },
        options,
      );
    },

    correct(params: CorrectFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail[]> {
      requireId(params.id, "fiscal receipt");
      return apiConfig.httpClient.post<FiscalReceiptDetail[]>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/correction`,
        {
          id: params.id,
          reason: params.reason,
          then: params.then,
          cashier_name: params.cashier_name,
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
        },
        options,
      );
    },

    settle(params: SettleFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      return apiConfig.httpClient.post<FiscalReceiptDetail>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/settle`,
        { expected_updated_at: params.expected_updated_at, outcome: params.outcome },
        options,
      );
    },

    deliver(params: DeliverFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      return apiConfig.httpClient.post<FiscalReceiptDetail>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/deliver`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    issue(params: IssueFiscalReceiptsParams, options?: RequestOptions): Promise<FiscalReceiptDetail[]> {
      return apiConfig.httpClient.post<FiscalReceiptDetail[]>(
        `${spaceRecordPath(params.space_id, "orders", params.order_id)}/${collection}/issue`,
        {
          fiscal_device_id: params.fiscal_device_id,
          cashier_name: params.cashier_name,
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
        },
        options,
      );
    },
  };
};
