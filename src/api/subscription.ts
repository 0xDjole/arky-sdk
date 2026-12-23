import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { Order } from "../types/order";
import type {
  AccessGrantHistory,
  AssignSubscriptionParams,
  CancelSubscriptionParams,
  ChangeSubscriptionTermsParams,
  FindSubscriptionChangesParams,
  FindSubscriptionHistoryParams,
  GetSubscriptionCalendarParams,
  GetSubscriptionDeliveryOptionsParams,
  GetSubscriptionParams,
  GetSubscriptionSwitchDeliveryOptionsParams,
  GetSubscriptionTermsParams,
  PauseSubscriptionParams,
  ReviewSubscriptionCancellationParams,
  ReviewSwitchSubscriptionParams,
  RevokeSubscriptionParams,
  ScheduleSubscriptionEndParams,
  SelectSubscriptionPaymentMethodParams,
  SkipNextSubscriptionRenewalParams,
  Subscription,
  SubscriptionActionParams,
  SubscriptionCalendar,
  SubscriptionCancellationReview,
  SubscriptionChanges,
  SubscriptionDeliveryOptions,
  SubscriptionDetail,
  SubscriptionFindParams,
  SubscriptionListItem,
  SubscriptionMinimumTransfer,
  SubscriptionSwitchReview,
  SubscriptionTermsChange,
  SubscriptionTermsDetail,
  SwitchSubscriptionParams,
  TransferSubscriptionMinimumParams,
  WithdrawSubscriptionTermsParams,
} from "../types/subscription";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "subscriptions";

export const createSubscriptionApi = (apiConfig: ApiConfig) => {
  const pathFor = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

  return {
    find(params: SubscriptionFindParams, options?: RequestOptions): Promise<PaginatedResponse<SubscriptionListItem>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<SubscriptionListItem>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      return apiConfig.httpClient.get<SubscriptionDetail>(pathFor(params.space_id, params.id), options);
    },

    assign(params: AssignSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      requireId(params.id, "subscription");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(spacePath(space_id, `${collection}/assign`), body, options);
    },

    reviewCancellation(
      params: ReviewSubscriptionCancellationParams,
      options?: RequestOptions,
    ): Promise<SubscriptionCancellationReview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionCancellationReview>(`${pathFor(space_id, id)}/cancel/review`, body, options);
    },

    cancel(params: CancelSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/cancel`, body, options);
    },

    scheduleEnd(params: ScheduleSubscriptionEndParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/schedule-end`, body, options);
    },

    pause(params: PauseSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/pause`, body, options);
    },

    resume(params: SubscriptionActionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      return apiConfig.httpClient.post<SubscriptionDetail>(
        `${pathFor(params.space_id, params.id)}/resume`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    skipNext(params: SkipNextSubscriptionRenewalParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/skip-next`, body, options);
    },

    selectPaymentMethod(
      params: SelectSubscriptionPaymentMethodParams,
      options?: RequestOptions,
    ): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/payment-method`, body, options);
    },

    reviewSwitch(params: ReviewSwitchSubscriptionParams, options?: RequestOptions): Promise<SubscriptionSwitchReview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionSwitchReview>(`${pathFor(space_id, id)}/switch/review`, body, options);
    },

    switch(params: SwitchSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/switch`, body, options);
    },

    reviewTerms(params: ChangeSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(space_id, id)}/review-terms`, body, options);
    },

    changeTerms(params: ChangeSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(space_id, id)}/change-terms`, body, options);
    },

    withdrawTerms(params: WithdrawSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(space_id, id)}/withdraw-terms`, body, options);
    },

    revoke(params: RevokeSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDetail>(`${pathFor(space_id, id)}/revoke`, body, options);
    },

    findHistory(
      params: FindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<AccessGrantHistory>> {
      const { space_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<AccessGrantHistory>>(`${pathFor(space_id, id)}/history`, {
        ...options,
        params: query,
      });
    },

    getTerms(params: GetSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsDetail> {
      const { space_id, id, grant_version_id } = params;
      return apiConfig.httpClient.get<SubscriptionTermsDetail>(`${pathFor(space_id, id)}/terms/${segment(grant_version_id)}`, options);
    },

    findOrders(params: FindSubscriptionHistoryParams, options?: RequestOptions): Promise<PaginatedResponse<Order>> {
      const { space_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Order>>(`${pathFor(space_id, id)}/orders`, {
        ...options,
        params: query,
      });
    },

    transferMinimum(
      params: TransferSubscriptionMinimumParams,
      options?: RequestOptions,
    ): Promise<SubscriptionMinimumTransfer> {
      const { space_id, from_grant_id, to_grant_id, quantity, reason } = params;
      return apiConfig.httpClient.post<SubscriptionMinimumTransfer>(
        spacePath(space_id, `${collection}/transfer-minimum`),
        {
          from_grant_id: requireId(from_grant_id, "subscription"),
          to_grant_id: requireId(to_grant_id, "subscription"),
          quantity,
          reason,
        },
        options,
      );
    },

    getCalendar(params: GetSubscriptionCalendarParams, options?: RequestOptions): Promise<SubscriptionCalendar> {
      return apiConfig.httpClient.get<SubscriptionCalendar>(`${pathFor(params.space_id, params.id)}/calendar`, options);
    },

    findChanges(params: FindSubscriptionChangesParams, options?: RequestOptions): Promise<SubscriptionChanges> {
      return apiConfig.httpClient.get<SubscriptionChanges>(`${pathFor(params.space_id, params.id)}/changes`, options);
    },

    getDeliveryOptions(
      params: GetSubscriptionDeliveryOptionsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionDeliveryOptions> {
      const { space_id, id, delivery_id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDeliveryOptions>(
        `${pathFor(space_id, id)}/delivery-options/${segment(delivery_id)}`,
        body,
        options,
      );
    },

    getSwitchDeliveryOptions(
      params: GetSubscriptionSwitchDeliveryOptionsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionDeliveryOptions> {
      const { space_id, id, delivery_id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionDeliveryOptions>(
        `${pathFor(space_id, id)}/switch-delivery-options/${segment(delivery_id)}`,
        body,
        options,
      );
    },
  };
};
