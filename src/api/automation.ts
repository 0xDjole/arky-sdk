import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Automation,
  AutomationFields,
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
  FunctionRunResult,
  GetAutomationByKeyParams,
  GetAutomationFieldsParams,
  GetAutomationParams,
  GetAutomationRunParams,
  PreviewAutomationParams,
  RunAutomationParams,
  RunAutomationResult,
  SendBookingReminderParams,
  TestAutomationFunctionParams,
  TestAutomationNodeParams,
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

  function test(params: TestAutomationNodeParams, options?: RequestOptions): Promise<Message>;
  function test(params: TestAutomationFunctionParams, options?: RequestOptions): Promise<FunctionRunResult>;
  function test(params: TestAutomationParams, options?: RequestOptions): Promise<Message | FunctionRunResult> {
    if ("node_key" in params || ("id" in params && params.id !== undefined)) {
      requireId((params as { id?: string }).id, "test message");
    }
    const { space_id, automation_id, ...body } = params;
    return apiConfig.httpClient.post<Message | FunctionRunResult>(
      `${automationPath(space_id, automation_id)}/test`,
      body,
      options,
    );
  }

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

    fields(params: GetAutomationFieldsParams, options?: RequestOptions): Promise<AutomationFields> {
      return apiConfig.httpClient.get<AutomationFields>(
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

    test,

    run(params: RunAutomationParams, options?: RequestOptions): Promise<RunAutomationResult> {
      if (params.id !== undefined) requireId(params.id, "automation run");
      const { space_id, automation_id, ...body } = params;
      return apiConfig.httpClient.post<RunAutomationResult>(
        `${automationPath(space_id, automation_id)}/run`,
        body,
        options,
      );
    },

    sendBookingReminder(params: SendBookingReminderParams, options?: RequestOptions): Promise<OrderBookingItemReminder> {
      return apiConfig.httpClient.post<OrderBookingItemReminder>(
        spacePath(
          params.space_id,
          `orders/${segment(params.order_id)}/booking-lines/${segment(params.order_booking_line_id)}/reminder`,
        ),
        { automation_node_id: params.automation_node_id },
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
