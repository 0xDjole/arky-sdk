import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateSimulatorPlannedOutcomeParams,
  FindSimulatedCallConversationsParams,
  FindSimulatedEmailsParams,
  FindSimulatedSmsParams,
  FindSimulatorPlannedOutcomesParams,
  FinishSimulatedCallConversationParams,
  GetSimulatedCallParams,
  RemoveSimulatorPlannedOutcomeParams,
  SetSimulatedCallStatusParams,
  SimulateCallTurnParams,
  SimulatedCall,
  SimulatedCallConversation,
  SimulatedCallTurn,
  SimulatedEmail,
  SimulatedSms,
  SimulatorPaymentControlParams,
  SimulatorPlannedOutcome,
  SimulatorPlannedOutcomeRemoval,
  StartSimulatedCallParams,
} from "../types/simulator";
import { requireId } from "../utils/ids";
import { segment, spacePath, spaceRecordPath } from "./paths";

const plannedOutcomes = "simulator/planned-outcomes";
const callConversations = "simulator/calls/conversations";

export const createSpaceSimulatorApi = (apiConfig: ApiConfig) => {
  const paymentControl = (params: SimulatorPaymentControlParams, verb: string, options?: RequestOptions) =>
    apiConfig.httpClient.post<void>(
      spacePath(params.space_id, `simulator/payments/${segment(params.payment_id)}/${verb}`),
      undefined,
      options,
    );

  return {
    payments: {
      pay(params: SimulatorPaymentControlParams, options?: RequestOptions): Promise<void> {
        return paymentControl(params, "pay", options);
      },

      decline(params: SimulatorPaymentControlParams, options?: RequestOptions): Promise<void> {
        return paymentControl(params, "decline", options);
      },

      expire(params: SimulatorPaymentControlParams, options?: RequestOptions): Promise<void> {
        return paymentControl(params, "expire", options);
      },
    },

    emails: {
      find(params: FindSimulatedEmailsParams, options?: RequestOptions): Promise<PaginatedResponse<SimulatedEmail>> {
        const { space_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<SimulatedEmail>>(spacePath(space_id, "simulator/emails"), {
          ...options,
          params: query,
        });
      },
    },

    sms: {
      find(params: FindSimulatedSmsParams, options?: RequestOptions): Promise<PaginatedResponse<SimulatedSms>> {
        const { space_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<SimulatedSms>>(spacePath(space_id, "simulator/sms"), {
          ...options,
          params: query,
        });
      },
    },

    calls: {
      start(params: StartSimulatedCallParams, options?: RequestOptions): Promise<SimulatedCall> {
        return apiConfig.httpClient.post<SimulatedCall>(
          spacePath(params.space_id, "simulator/calls"),
          { to: params.to, ...(params.from !== undefined ? { from: params.from } : {}) },
          options,
        );
      },

      get(params: GetSimulatedCallParams, options?: RequestOptions): Promise<SimulatedCall> {
        return apiConfig.httpClient.get<SimulatedCall>(
          spacePath(params.space_id, `simulator/calls/${segment(params.call_sid)}`),
          options,
        );
      },

      setStatus(params: SetSimulatedCallStatusParams, options?: RequestOptions): Promise<SimulatedCall> {
        return apiConfig.httpClient.post<SimulatedCall>(
          spacePath(params.space_id, `simulator/calls/${segment(params.call_sid)}/status`),
          {
            status: params.status,
            ...(params.duration_seconds !== undefined ? { duration_seconds: params.duration_seconds } : {}),
          },
          options,
        );
      },

      findConversations(
        params: FindSimulatedCallConversationsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<SimulatedCallConversation>> {
        const { space_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<SimulatedCallConversation>>(spacePath(space_id, callConversations), {
          ...options,
          params: query,
        });
      },

      simulateTurn(params: SimulateCallTurnParams, options?: RequestOptions): Promise<SimulatedCallTurn> {
        return apiConfig.httpClient.post<SimulatedCallTurn>(
          spacePath(params.space_id, `${callConversations}/${segment(params.conversation_id)}/turn`),
          {
            message: params.message,
            ...(params.abort_after_chunks !== undefined ? { abort_after_chunks: params.abort_after_chunks } : {}),
          },
          options,
        );
      },

      finishConversation(
        params: FinishSimulatedCallConversationParams,
        options?: RequestOptions,
      ): Promise<SimulatedCallConversation> {
        return apiConfig.httpClient.post<SimulatedCallConversation>(
          spacePath(params.space_id, `${callConversations}/${segment(params.conversation_id)}/finish`),
          { transcript: params.transcript },
          options,
        );
      },
    },

    plannedOutcomes: {
      create(params: CreateSimulatorPlannedOutcomeParams, options?: RequestOptions): Promise<SimulatorPlannedOutcome> {
        requireId(params.id, "planned outcome");
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<SimulatorPlannedOutcome>(spacePath(space_id, plannedOutcomes), body, options);
      },

      find(params: FindSimulatorPlannedOutcomesParams, options?: RequestOptions): Promise<PaginatedResponse<SimulatorPlannedOutcome>> {
        const { space_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<SimulatorPlannedOutcome>>(spacePath(space_id, plannedOutcomes), {
          ...options,
          params: query,
        });
      },

      remove(params: RemoveSimulatorPlannedOutcomeParams, options?: RequestOptions): Promise<SimulatorPlannedOutcomeRemoval> {
        return apiConfig.httpClient.delete<SimulatorPlannedOutcomeRemoval>(
          spaceRecordPath(params.space_id, plannedOutcomes, params.id),
          options,
        );
      },
    },
  };
};
