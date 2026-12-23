import type { ApiConfig } from "../services/clientTypes";
import type { AdminRequestOptions, RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ArchiveFiscalDeviceParams,
  CreateFiscalDeviceParams,
  CreateFiscalDeviceTokenParams,
  FindFiscalDeviceTokensParams,
  FiscalDevice,
  FiscalDeviceAgentDevice,
  FiscalDeviceFindParams,
  FiscalDeviceHeartbeat,
  FiscalDeviceHeartbeatParams,
  FiscalDeviceToken,
  GetFiscalDeviceByKeyParams,
  GetFiscalDeviceParams,
  IssuedFiscalDeviceToken,
  ReleaseFiscalDeviceParams,
  RenameFiscalDeviceParams,
  RevokeFiscalDeviceTokenParams,
} from "../types/fiscalDevice";
import type {
  ClaimFiscalReceiptParams,
  FiscalAgentClaim,
  FiscalReceipt,
  ReportFiscalReceiptParams,
} from "../types/fiscalReceipt";
import { createHttpClient } from "../services/createHttpClient";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { requireSpaceId } from "../utils/spaceTarget";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "fiscal-devices";

export const createFiscalDeviceApi = (apiConfig: ApiConfig) => {
  const devicePath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);
  const tokensPath = (spaceId: string, fiscalDeviceId: string) => `${devicePath(spaceId, fiscalDeviceId)}/tokens`;

  return {
    find(params: FiscalDeviceFindParams, options?: RequestOptions): Promise<PaginatedResponse<FiscalDevice>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<FiscalDevice>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetFiscalDeviceParams, options?: RequestOptions): Promise<FiscalDevice> {
      return apiConfig.httpClient.get<FiscalDevice>(devicePath(params.space_id, params.id), options);
    },

    getByKey(params: GetFiscalDeviceByKeyParams, options?: RequestOptions): Promise<FiscalDevice> {
      return apiConfig.httpClient.get<FiscalDevice>(
        `${spacePath(params.space_id, collection)}/by-key/${segment(params.key)}`,
        options,
      );
    },

    create(params: CreateFiscalDeviceParams, options?: RequestOptions): Promise<FiscalDevice> {
      requireId(params.id, "fiscal device");
      return apiConfig.httpClient.post<FiscalDevice>(
        spacePath(params.space_id, collection),
        { id: params.id, location_id: params.location_id, key: params.key, type: params.type },
        options,
      );
    },

    rename(params: RenameFiscalDeviceParams, options?: RequestOptions): Promise<FiscalDevice> {
      return apiConfig.httpClient.put<FiscalDevice>(
        devicePath(params.space_id, params.id),
        { expected_updated_at: params.expected_updated_at, key: params.key },
        options,
      );
    },

    archive(params: ArchiveFiscalDeviceParams, options?: RequestOptions): Promise<FiscalDevice> {
      return apiConfig.httpClient.post<FiscalDevice>(
        `${devicePath(params.space_id, params.id)}/archive`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    release(params: ReleaseFiscalDeviceParams, options?: RequestOptions): Promise<FiscalDevice> {
      return apiConfig.httpClient.post<FiscalDevice>(
        `${devicePath(params.space_id, params.id)}/release`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    token: {
      find(params: FindFiscalDeviceTokensParams, options?: RequestOptions): Promise<FiscalDeviceToken[]> {
        return apiConfig.httpClient.get<FiscalDeviceToken[]>(tokensPath(params.space_id, params.fiscal_device_id), options);
      },

      create(params: CreateFiscalDeviceTokenParams, options?: RequestOptions): Promise<IssuedFiscalDeviceToken> {
        requireId(params.id, "fiscal device token");
        return apiConfig.httpClient.post<IssuedFiscalDeviceToken>(
          tokensPath(params.space_id, params.fiscal_device_id),
          { id: params.id, name: params.name },
          options,
        );
      },

      revoke(params: RevokeFiscalDeviceTokenParams, options?: RequestOptions): Promise<FiscalDeviceToken> {
        return apiConfig.httpClient.post<FiscalDeviceToken>(
          `${tokensPath(params.space_id, params.fiscal_device_id)}/${segment(params.id)}/revoke`,
          undefined,
          options,
        );
      },
    },
  };
};

const FISCAL_DEVICE_TOKEN_PREFIX = "arky_fd_";

export interface FiscalDeviceAgentConfig {
  apiUrl: string;
  spaceId: string;
  token: string;
  redirect?: RequestRedirect;
}

export const createFiscalDeviceAgent = (config: FiscalDeviceAgentConfig) => {
  const spaceId = requireSpaceId(config.spaceId);
  if (
    typeof config.token !== "string" ||
    !config.token.startsWith(FISCAL_DEVICE_TOKEN_PREFIX) ||
    config.token.trim() !== config.token
  ) {
    throw new TypeError("A fiscal device agent needs the device token the owner created for this PC");
  }
  const token = config.token;
  const httpClient = createHttpClient({
    baseUrl: config.apiUrl.replace(/\/+$/, ""),
    authStorage: { getTokens: () => ({ access_token: token }) },
    onUnauthorized: () => false,
    redirect: config.redirect,
  });
  const agentPath = (path: string) => spacePath(spaceId, `fiscal-device/${path}`);

  return {
    getDevice(options?: AdminRequestOptions): Promise<FiscalDeviceAgentDevice> {
      return httpClient.get<FiscalDeviceAgentDevice>(spacePath(spaceId, "fiscal-device"), options);
    },

    heartbeat(params: FiscalDeviceHeartbeatParams, options?: AdminRequestOptions): Promise<FiscalDeviceHeartbeat> {
      return httpClient.post<FiscalDeviceHeartbeat>(agentPath("heartbeat"), { readiness: params.readiness }, options);
    },

    claim(params: ClaimFiscalReceiptParams, options?: AdminRequestOptions): Promise<FiscalAgentClaim> {
      return httpClient.post<FiscalAgentClaim>(
        agentPath(`receipts/${segment(params.fiscal_receipt_id)}/claim`),
        {},
        options,
      );
    },

    report(params: ReportFiscalReceiptParams, options?: AdminRequestOptions): Promise<FiscalReceipt> {
      return httpClient.post<FiscalReceipt>(
        agentPath(`receipts/${segment(params.fiscal_receipt_id)}/outcome`),
        params.outcome,
        options,
      );
    },
  };
};

export type FiscalDeviceAgent = ReturnType<typeof createFiscalDeviceAgent>;
