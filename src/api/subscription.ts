import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type { ClientOrder, Order } from "../types/order";
import type {
  AssignSubscriptionParams,
  CancelSubscriptionParams,
  ChangeSubscriptionTermsParams,
  ClientCancelSubscriptionParams,
  ClientChangeSubscriptionTermsParams,
  ClientFindSubscriptionHistoryParams,
  ClientFindSubscriptionsParams,
  ClientGetSubscriptionDeliveryOptionsParams,
  ClientGetSubscriptionParams,
  ClientGetSubscriptionTermsParams,
  ClientPauseSubscriptionParams,
  ClientReviewSwitchSubscriptionParams,
  ClientSelectSubscriptionPaymentMethodParams,
  ClientSkipNextSubscriptionRenewalParams,
  ClientSubscription,
  ClientSubscriptionActionParams,
  ClientSubscriptionDetail,
  ClientSwitchSubscriptionParams,
  ClientWithdrawSubscriptionTermsParams,
  FindClientSubscriptionsParams,
  FindSubscriptionHistoryParams,
  FindSubscriptionsParams,
  GetClientSubscriptionParams,
  GetSubscriptionParams,
  PauseSubscriptionParams,
  ReviewSubscriptionCancellationParams,
  ReviewSwitchSubscriptionParams,
  RevokeSubscriptionParams,
  AccessGrantHistory,
  ScheduleSubscriptionEndParams,
  SelectSubscriptionPaymentMethodParams,
  SkipNextSubscriptionRenewalParams,
  Subscription,
  SubscriptionActionParams,
  SubscriptionCancellationReview,
  SubscriptionDeliveryOptions,
  SubscriptionDetail,
  SubscriptionListItem,
  SubscriptionSwitchReview,
  SubscriptionTermsChange,
  SubscriptionTermsDetail,
  SwitchSubscriptionParams,
  WithdrawSubscriptionTermsParams,
} from "../types/subscription";
import { requireId } from "../utils/ids";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "subscriptions";

export const createSubscriptionApi = (apiConfig: ApiConfig) => {
  const pathFor = (tenantId: string, id: string) => tenantRecordPath(tenantId, collection, id);

  return {
    find(params: FindSubscriptionsParams, options?: RequestOptions): Promise<PaginatedResponse<SubscriptionListItem>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<SubscriptionListItem>>(tenantPath(tenant_id, collection), {
        ...options,
        params: query,
      });
    },

    get(params: GetSubscriptionParams, options?: RequestOptions): Promise<SubscriptionDetail> {
      return apiConfig.httpClient.get<SubscriptionDetail>(pathFor(params.tenant_id, params.id), options);
    },

    assign(params: AssignSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      requireId(params.id, "subscription");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(tenantPath(tenant_id, `${collection}/assign`), body, options);
    },

    reviewCancellation(
      params: ReviewSubscriptionCancellationParams,
      options?: RequestOptions,
    ): Promise<SubscriptionCancellationReview> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionCancellationReview>(`${pathFor(tenant_id, id)}/cancel/review`, body, options);
    },

    cancel(params: CancelSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/cancel`, body, options);
    },

    scheduleEnd(params: ScheduleSubscriptionEndParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/schedule-end`, body, options);
    },

    pause(params: PauseSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/pause`, body, options);
    },

    resume(params: SubscriptionActionParams, options?: RequestOptions): Promise<Subscription> {
      return apiConfig.httpClient.post<Subscription>(
        `${pathFor(params.tenant_id, params.id)}/resume`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    skipNext(params: SkipNextSubscriptionRenewalParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/skip-next`, body, options);
    },

    selectPaymentMethod(
      params: SelectSubscriptionPaymentMethodParams,
      options?: RequestOptions,
    ): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/payment-method`, body, options);
    },

    reviewSwitch(params: ReviewSwitchSubscriptionParams, options?: RequestOptions): Promise<SubscriptionSwitchReview> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionSwitchReview>(`${pathFor(tenant_id, id)}/switch/review`, body, options);
    },

    switch(params: SwitchSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/switch`, body, options);
    },

    reviewTerms(params: ChangeSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/review-terms`, body, options);
    },

    changeTerms(params: ChangeSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/change-terms`, body, options);
    },

    withdrawTerms(params: WithdrawSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsChange> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/withdraw-terms`, body, options);
    },

    revoke(params: RevokeSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/revoke`, body, options);
    },

    findHistory(
      params: FindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<AccessGrantHistory>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<AccessGrantHistory>>(`${pathFor(tenant_id, id)}/history`, {
        ...options,
        params: query,
      });
    },

    findOrders(params: FindSubscriptionHistoryParams, options?: RequestOptions): Promise<PaginatedResponse<Order>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Order>>(`${pathFor(tenant_id, id)}/orders`, {
        ...options,
        params: query,
      });
    },
  };
};

export function createClientSubscriptionApi(
  httpClient: HttpClient,
  ensureSession: (tenantId: string) => Promise<void>,
) {
  const pathFor = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, collection, id);

  return {
    async find(
      params: FindClientSubscriptionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientSubscriptionDetail>> {
      const { tenant_id, ...query } = params;
      await ensureSession(tenant_id);
      return httpClient.get<PaginatedResponse<ClientSubscriptionDetail>>(clientTenantPath(tenant_id, collection), {
        ...options,
        params: query,
      });
    },

    async get(params: GetClientSubscriptionParams, options?: RequestOptions): Promise<ClientSubscriptionDetail> {
      await ensureSession(params.tenant_id);
      return httpClient.get<ClientSubscriptionDetail>(pathFor(params.tenant_id, params.id), options);
    },

    async cancel(params: ClientCancelSubscriptionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, expected_updated_at, horizon } = params;
      return httpClient.post<ClientSubscription>(
        `${pathFor(tenant_id, id)}/cancel`,
        { expected_updated_at, horizon },
        options,
      );
    },

    async pause(params: ClientPauseSubscriptionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/pause`, body, options);
    },

    async resume(params: ClientSubscriptionActionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      return httpClient.post<ClientSubscription>(
        `${pathFor(params.tenant_id, params.id)}/resume`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    async skipNext(
      params: ClientSkipNextSubscriptionRenewalParams,
      options?: RequestOptions,
    ): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/skip-next`, body, options);
    },

    async selectPaymentMethod(
      params: ClientSelectSubscriptionPaymentMethodParams,
      options?: RequestOptions,
    ): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/payment-method`, body, options);
    },

    async reviewSwitch(
      params: ClientReviewSwitchSubscriptionParams,
      options?: RequestOptions,
    ): Promise<SubscriptionSwitchReview> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<SubscriptionSwitchReview>(`${pathFor(tenant_id, id)}/switch/review`, body, options);
    },

    async switch(params: ClientSwitchSubscriptionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/switch`, body, options);
    },

    async reviewTerms(
      params: ClientChangeSubscriptionTermsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionTermsChange> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/review-terms`, body, options);
    },

    async changeTerms(
      params: ClientChangeSubscriptionTermsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionTermsChange> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/change-terms`, body, options);
    },

    async withdrawTerms(
      params: ClientWithdrawSubscriptionTermsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionTermsChange> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<SubscriptionTermsChange>(`${pathFor(tenant_id, id)}/withdraw-terms`, body, options);
    },

    async findHistory(
      params: ClientFindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<AccessGrantHistory>> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...query } = params;
      return httpClient.get<PaginatedResponse<AccessGrantHistory>>(`${pathFor(tenant_id, id)}/history`, {
        ...options,
        params: query,
      });
    },

    async getTerms(params: ClientGetSubscriptionTermsParams, options?: RequestOptions): Promise<SubscriptionTermsDetail> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, terms_id } = params;
      return httpClient.get<SubscriptionTermsDetail>(`${pathFor(tenant_id, id)}/terms/${segment(terms_id)}`, options);
    },

    async findOrders(
      params: ClientFindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientOrder>> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...query } = params;
      return httpClient.get<PaginatedResponse<ClientOrder>>(`${pathFor(tenant_id, id)}/orders`, {
        ...options,
        params: query,
      });
    },

    async getSwitchDeliveryOptions(
      params: ClientGetSubscriptionDeliveryOptionsParams,
      options?: RequestOptions,
    ): Promise<SubscriptionDeliveryOptions> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, delivery_id, ...body } = params;
      return httpClient.post<SubscriptionDeliveryOptions>(
        `${pathFor(tenant_id, id)}/switch-delivery-options/${segment(delivery_id)}`,
        body,
        options,
      );
    },
  };
}
