import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Automation,
  AutomationAudienceFields,
  AutomationFindParams,
  AutomationPreview,
  AutomationRun,
  AutomationRunFindParams,
  AutomationStarter,
  AutomationUnsubscribeResponse,
  CancelAutomationRunParams,
  CreateAutomationParams,
  DeleteAutomationParams,
  FindAutomationStartersParams,
  GetAutomationAudienceFieldsParams,
  GetAutomationByKeyParams,
  GetAutomationParams,
  GetAutomationRunParams,
  PreviewAutomationParams,
  SendAutomationParams,
  SendBookingReminderParams,
  TestAutomationParams,
  UnsubscribeAutomationParams,
  UpdateAutomationParams,
} from "../types/automation";
import type { HttpClient } from "../types/httpClient";
import type { Message } from "../types/notification";
import type { OrderBookingItemReminder } from "../types/order";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "automations";

export const createAutomationApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const automationPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

  return {
    find(params: AutomationFindParams, options?: RequestOptions): Promise<PaginatedResponse<Automation>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Automation>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    findRuns(params: AutomationRunFindParams, options?: RequestOptions): Promise<PaginatedResponse<AutomationRun>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<AutomationRun>>(
        spacePath(space_id, `${collection}/runs/query`),
        body,
        options,
      );
    },

    findStarters(params: FindAutomationStartersParams, options?: RequestOptions): Promise<AutomationStarter[]> {
      return apiConfig.httpClient.get<AutomationStarter[]>(spacePath(params.space_id, `${collection}/starters`), options);
    },

    fields(params: GetAutomationAudienceFieldsParams, options?: RequestOptions): Promise<AutomationAudienceFields> {
      return apiConfig.httpClient.get<AutomationAudienceFields>(
        spacePath(params.space_id, `${collection}/fields`),
        options,
      );
    },

    get(params: GetAutomationParams, options?: RequestOptions): Promise<Automation> {
      return apiConfig.httpClient.get<Automation>(automationPath(params.space_id, params.id), options);
    },

    getByKey(params: GetAutomationByKeyParams, options?: RequestOptions): Promise<Automation> {
      return apiConfig.httpClient.get<Automation>(
        spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
        options,
      );
    },

    getRun(params: GetAutomationRunParams, options?: RequestOptions): Promise<AutomationRun> {
      return apiConfig.httpClient.get<AutomationRun>(
        spacePath(params.space_id, `${collection}/runs/${segment(params.run_id)}`),
        options,
      );
    },

    cancelRun(params: CancelAutomationRunParams, options?: RequestOptions): Promise<AutomationRun> {
      return apiConfig.httpClient.post<AutomationRun>(
        spacePath(params.space_id, `${collection}/runs/${segment(params.run_id)}/cancel`),
        undefined,
        options,
      );
    },

    create(params: CreateAutomationParams, options?: RequestOptions): Promise<Automation> {
      requireId(params.id, "automation");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Automation>(spacePath(space_id, collection), body, options);
    },

    update(params: UpdateAutomationParams, options?: RequestOptions): Promise<Automation> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<Automation>(automationPath(space_id, id), body, options);
    },

    delete(params: DeleteAutomationParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(automationPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    preview(params: PreviewAutomationParams, options?: RequestOptions): Promise<AutomationPreview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<AutomationPreview>(`${automationPath(space_id, id)}/preview`, body, options);
    },

    test(params: TestAutomationParams, options?: RequestOptions): Promise<Message> {
      requireId(params.id, "test message");
      const { space_id, automation_id, ...body } = params;
      return apiConfig.httpClient.post<Message>(`${automationPath(space_id, automation_id)}/test`, body, options);
    },

    send(params: SendAutomationParams, options?: RequestOptions): Promise<AutomationRun> {
      return apiConfig.httpClient.post<AutomationRun>(`${automationPath(params.space_id, params.id)}/send`, undefined, options);
    },

    sendBookingReminder(params: SendBookingReminderParams, options?: RequestOptions): Promise<OrderBookingItemReminder> {
      return apiConfig.httpClient.post<OrderBookingItemReminder>(
        spacePath(
          params.space_id,
          `orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reminder`,
        ),
        { automation_trigger_id: params.automation_trigger_id },
        options,
      );
    },

    unsubscribe(params: UnsubscribeAutomationParams, options?: RequestOptions): Promise<AutomationUnsubscribeResponse> {
      return publicHttpClient.post<AutomationUnsubscribeResponse>(
        "/v1/automations/unsubscribe",
        new URLSearchParams({ "List-Unsubscribe": "One-Click" }),
        {
          ...options,
          headers: { ...options?.headers, "Content-Type": "application/x-www-form-urlencoded" },
          params: { token: params.token },
        },
      );
    },
  };
};
