import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CopyFiscalReceiptParams,
  CorrectFiscalReceiptParams,
  DeliverFiscalReceiptParams,
  FiscalReceiptDetail,
  FiscalReceiptFindParams,
  GetFiscalReceiptParams,
  IssueFiscalReceiptsParams,
  SettleFiscalReceiptParams,
} from "../types/fiscalReceipt";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "fiscal-receipts";

export const createFiscalReceiptApi = (apiConfig: ApiConfig) => {
  const receiptPath = (tenantId: string, fiscalReceiptId: string) =>
    tenantRecordPath(tenantId, collection, fiscalReceiptId);

  return {
    find(params: FiscalReceiptFindParams, options?: RequestOptions): Promise<PaginatedResponse<FiscalReceiptDetail>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<FiscalReceiptDetail>>(
        tenantPath(space_id, `${collection}/query`),
        body,
        options,
      );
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
        { id: params.id, reason: params.reason, then: params.then, cashier_name: params.cashier_name },
        options,
      );
    },

    settle(params: SettleFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      return apiConfig.httpClient.post<FiscalReceiptDetail>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/settle`,
        { outcome: params.outcome },
        options,
      );
    },

    deliver(params: DeliverFiscalReceiptParams, options?: RequestOptions): Promise<FiscalReceiptDetail> {
      return apiConfig.httpClient.post<FiscalReceiptDetail>(
        `${receiptPath(params.space_id, params.fiscal_receipt_id)}/deliver`,
        {},
        options,
      );
    },

    issue(params: IssueFiscalReceiptsParams, options?: RequestOptions): Promise<FiscalReceiptDetail[]> {
      return apiConfig.httpClient.post<FiscalReceiptDetail[]>(
        `${tenantRecordPath(params.space_id, "orders", params.order_id)}/${collection}/issue`,
        { fiscal_device_id: params.fiscal_device_id, cashier_name: params.cashier_name },
        options,
      );
    },
  };
};
