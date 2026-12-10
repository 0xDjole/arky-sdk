import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type { ClientOrder, Order } from "../types/order";
import type {
  AssignSubscriptionParams,
  CancelSubscriptionParams,
  ClientCancelSubscriptionParams,
  ClientFindSubscriptionHistoryParams,
  ClientFindSubscriptionsParams,
  ClientGetSubscriptionDeliveryOptionsParams,
  ClientGetSubscriptionParams,
  ClientPauseSubscriptionParams,
  ClientScheduleSubscriptionEndParams,
  ClientSelectSubscriptionPaymentMethodParams,
  ClientSkipNextSubscriptionRenewalParams,
  ClientSubscription,
  ClientSubscriptionActionParams,
  ClientSwitchSubscriptionParams,
  FindClientSubscriptionsParams,
  FindSubscriptionHistoryParams,
  FindSubscriptionsParams,
  GetClientSubscriptionParams,
  GetSubscriptionParams,
  PauseSubscriptionParams,
  RevokeSubscriptionParams,
  RoleGrantHistory,
  ScheduleSubscriptionEndParams,
  SelectSubscriptionPaymentMethodParams,
  SkipNextSubscriptionRenewalParams,
  Subscription,
  SubscriptionActionParams,
  SubscriptionDeliveryOption,
  SubscriptionSwitchReview,
  SwitchSubscriptionParams,
} from "../types/subscription";
import { requireId } from "../utils/ids";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "subscriptions";

export const createSubscriptionApi = (apiConfig: ApiConfig) => {
  const pathFor = (tenantId: string, id: string) => tenantRecordPath(tenantId, collection, id);

  return {
    find(params: FindSubscriptionsParams, options?: RequestOptions): Promise<PaginatedResponse<Subscription>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Subscription>>(tenantPath(tenant_id, collection), {
        ...options,
        params: query,
      });
    },

    get(params: GetSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      return apiConfig.httpClient.get<Subscription>(pathFor(params.tenant_id, params.id), options);
    },

    assign(params: AssignSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      requireId(params.id, "subscription");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(tenantPath(tenant_id, collection), body, options);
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

    reviewSwitch(params: SwitchSubscriptionParams, options?: RequestOptions): Promise<SubscriptionSwitchReview> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<SubscriptionSwitchReview>(`${pathFor(tenant_id, id)}/switch/review`, body, options);
    },

    switch(params: SwitchSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/switch`, body, options);
    },

    revoke(params: RevokeSubscriptionParams, options?: RequestOptions): Promise<Subscription> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<Subscription>(`${pathFor(tenant_id, id)}/revoke`, body, options);
    },

    findHistory(
      params: FindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<RoleGrantHistory>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<RoleGrantHistory>>(`${pathFor(tenant_id, id)}/history`, {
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
    ): Promise<PaginatedResponse<ClientSubscription>> {
      const { tenant_id, ...query } = params;
      await ensureSession(tenant_id);
      return httpClient.get<PaginatedResponse<ClientSubscription>>(clientTenantPath(tenant_id, collection), {
        ...options,
        params: query,
      });
    },

    async get(params: GetClientSubscriptionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      return httpClient.get<ClientSubscription>(pathFor(params.tenant_id, params.id), options);
    },

    async cancel(params: ClientCancelSubscriptionParams, options?: RequestOptions): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/cancel`, body, options);
    },

    async scheduleEnd(
      params: ClientScheduleSubscriptionEndParams,
      options?: RequestOptions,
    ): Promise<ClientSubscription> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.post<ClientSubscription>(`${pathFor(tenant_id, id)}/schedule-end`, body, options);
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
      params: ClientSwitchSubscriptionParams,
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

    async findHistory(
      params: ClientFindSubscriptionHistoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<RoleGrantHistory>> {
      await ensureSession(params.tenant_id);
      const { tenant_id, id, ...query } = params;
      return httpClient.get<PaginatedResponse<RoleGrantHistory>>(`${pathFor(tenant_id, id)}/history`, {
        ...options,
        params: query,
      });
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
    ): Promise<SubscriptionDeliveryOption[]> {
      await ensureSession(params.tenant_id);
      return httpClient.get<SubscriptionDeliveryOption[]>(
        `${pathFor(params.tenant_id, params.id)}/switch-delivery-options/${segment(params.delivery_id)}`,
        options,
      );
    },
  };
}
