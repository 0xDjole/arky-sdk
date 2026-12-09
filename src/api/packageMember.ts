import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { Order, ClientOrder } from "../types/order";
import type {
  ClientPackage,
  GetClientPackageByKeyParams,
  GetClientPackageItemsProductChoicesParams,
  GetClientPackageParams,
  GetClientPackageProductChoicesParams,
  PackageItemsProductChoices,
  PackageProductChoices,
} from "../types/package";
import type {
  AssignPackageMemberParams,
  CancelPackageMemberParams,
  ChangePackageMemberMinimumParams,
  ChangePackageMemberTermsParams,
  CreatePackageOfferingParams,
  DeletePackageOfferingParams,
  FindPackageMemberOrdersParams,
  FindPackageMemberPageParams,
  FindPackageMembersCurrentParams,
  FindPackageMembersParams,
  FindPackageOfferingsParams,
  GetPackageMemberMinimumParams,
  GetPackageMemberParams,
  GetPackageMemberTermsParams,
  FindPackageMemberTermsPurchaseOrdersParams,
  GetPackageOfferingByKeyParams,
  GetPackageOfferingParams,
  PackageMember,
  PackageMemberActionParams,
  PackageMemberCalendar,
  PackageMemberCalendarSelf,
  PackageMemberChange,
  PackageMemberChanges,
  PackageMemberChangeSelf,
  PackageMemberCurrent,
  PackageMemberDetail,
  PackageMemberDetailSelf,
  PackageMemberListItem,
  PackageMemberCurrentSelf,
  PackageMemberDeliveryOptions,
  PackageMemberMinimum,
  PackageMemberMinimumTransfer,
  PackageMemberProductChoices,
  PackageMemberHistory,
  PackageMemberHistorySelf,
  PackageMemberTermsDetail,
  PackageMemberTermsDetailSelf,
  PackageMemberSelf,
  PackageMemberSelfListItem,
  PackageOffering,
  PausePackageMemberParams,
  RevokePackageMemberParams,
  SchedulePackageMemberEndParams,
  SelectPackageMemberPaymentMethodParams,
  SkipNextPackageMemberRenewalParams,
  ClientChangePackageMemberTermsParams,
  ClientFindPackageMemberHistoryParams,
  ClientFindPackageMemberOrdersParams,
  ClientFindPackageMembersParams,
  ClientGetPackageMemberDeliveryOptionsParams,
  ClientGetPackageMemberParams,
  ClientGetPackageMemberProductChoicesParams,
  ClientGetPackageMemberSwitchDeliveryOptionsParams,
  ClientGetPackageMemberTermsParams,
  ClientPackageMemberActionParams,
  ClientPackageOffering,
  ClientPausePackageMemberParams,
  ClientSchedulePackageMemberEndParams,
  ClientSelectPackageMemberPaymentMethodParams,
  ClientSkipNextPackageMemberRenewalParams,
  ClientSwitchPackageMemberParams,
  ClientWithdrawPackageMemberTermsParams,
  GetClientPackageOfferingByKeyParams,
  GetClientPackageOfferingParams,
  SwitchPackageMemberParams,
  TransferPackageMemberMinimumParams,
  UpdatePackageOfferingParams,
  WithdrawPackageMemberTermsParams,
} from "../types/packageMember";
import { requireId } from "../utils/ids";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

export const createPackageOfferingApi = (apiConfig: ApiConfig) => ({
  find(
    params: FindPackageOfferingsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<PackageOffering>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<PackageOffering>>(
      tenantPath(tenant_id, "package-offerings"),
      { ...options, params: query },
    );
  },

  get(
    params: GetPackageOfferingParams,
    options?: RequestOptions,
  ): Promise<PackageOffering> {
    return apiConfig.httpClient.get<PackageOffering>(
      tenantRecordPath(params.tenant_id, "package-offerings", params.id),
      options,
    );
  },

  getByKey(
    params: GetPackageOfferingByKeyParams,
    options?: RequestOptions,
  ): Promise<PackageOffering> {
    return apiConfig.httpClient.get<PackageOffering>(
      tenantPath(
        params.tenant_id,
        `package-offerings/by-key/${segment(params.key)}`,
      ),
      options,
    );
  },

  create(
    params: CreatePackageOfferingParams,
    options?: RequestOptions,
  ): Promise<PackageOffering> {
    requireId(params.id, "package offering");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<PackageOffering>(
      tenantPath(tenant_id, "package-offerings"),
      body,
      options,
    );
  },

  update(
    params: UpdatePackageOfferingParams,
    options?: RequestOptions,
  ): Promise<PackageOffering> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<PackageOffering>(
      tenantRecordPath(tenant_id, "package-offerings", id),
      body,
      options,
    );
  },

  delete(
    params: DeletePackageOfferingParams,
    options?: RequestOptions,
  ): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      tenantRecordPath(params.tenant_id, "package-offerings", params.id),
      {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      },
    );
  },
});

export const createPackageMemberApi = (apiConfig: ApiConfig) => {
  const memberPath = (tenantId: string, id: string) =>
    tenantRecordPath(tenantId, "package-members", id);
  const action = <T>(
    params: PackageMemberActionParams,
    verb: string,
    options?: RequestOptions,
  ) => {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.post<T>(
      `${memberPath(tenant_id, id)}/${verb}`,
      body,
      options,
    );
  };

  return {
    find(
      params: FindPackageMembersParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<PackageMemberListItem>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<PackageMemberListItem>>(
        tenantPath(tenant_id, "package-members"),
        { ...options, params: query },
      );
    },

    findCurrent(
      params: FindPackageMembersCurrentParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<PackageMemberCurrent>> {
      return apiConfig.httpClient.get<PaginatedResponse<PackageMemberCurrent>>(
        tenantPath(params.tenant_id, "package-members/current"),
        { ...options, params: { ids: params.ids } },
      );
    },

    get(
      params: GetPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberDetail> {
      return apiConfig.httpClient.get<PackageMemberDetail>(
        memberPath(params.tenant_id, params.id),
        options,
      );
    },

    assign(
      params: AssignPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      requireId(params.id, "package member");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<PackageMember>(
        tenantPath(tenant_id, "package-members"),
        body,
        options,
      );
    },

    getCurrent(
      params: GetPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberCurrent> {
      return apiConfig.httpClient.get<PackageMemberCurrent>(
        `${memberPath(params.tenant_id, params.id)}/current`,
        options,
      );
    },

    findHistory(
      params: FindPackageMemberPageParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<PackageMemberHistory>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<
        PaginatedResponse<PackageMemberHistory>
      >(`${memberPath(tenant_id, id)}/history`, {
        ...options,
        params: query,
      });
    },

    getTerms(
      params: GetPackageMemberTermsParams,
      options?: RequestOptions,
    ): Promise<PackageMemberTermsDetail> {
      return apiConfig.httpClient.get<PackageMemberTermsDetail>(
        `${memberPath(params.tenant_id, params.package_member_id)}/terms/${segment(params.terms_id)}`,
        options,
      );
    },

    findTermsPurchaseOrders(
      params: FindPackageMemberTermsPurchaseOrdersParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<Order>> {
      const { tenant_id, package_member_id, terms_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Order>>(
        `${memberPath(tenant_id, package_member_id)}/terms/${segment(terms_id)}/purchase-orders`,
        { ...options, params: query },
      );
    },

    findOrders(
      params: FindPackageMemberOrdersParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<Order>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Order>>(
        `${memberPath(tenant_id, id)}/orders`,
        {
          ...options,
          params: query,
        },
      );
    },

    getMinimum(
      params: GetPackageMemberMinimumParams,
      options?: RequestOptions,
    ): Promise<PackageMemberMinimum> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PackageMemberMinimum>(
        `${memberPath(tenant_id, id)}/minimum`,
        { ...options, params: query },
      );
    },

    getCalendar(
      params: GetPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberCalendar> {
      return apiConfig.httpClient.get<PackageMemberCalendar>(
        `${memberPath(params.tenant_id, params.id)}/calendar`,
        options,
      );
    },

    getChanges(
      params: GetPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChanges> {
      return apiConfig.httpClient.get<PackageMemberChanges>(
        `${memberPath(params.tenant_id, params.id)}/changes`,
        options,
      );
    },

    cancel(
      params: CancelPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "cancel", options);
    },

    scheduleEnd(
      params: SchedulePackageMemberEndParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "schedule-end", options);
    },

    pause(
      params: PausePackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "pause", options);
    },

    resume(
      params: PackageMemberActionParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "resume", options);
    },

    skipNext(
      params: SkipNextPackageMemberRenewalParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "skip-next", options);
    },

    selectPaymentMethod(
      params: SelectPackageMemberPaymentMethodParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(
        params,
        "select-payment-method",
        options,
      );
    },

    reviewSwitch(
      params: SwitchPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(
        params,
        "review-switch",
        options,
      );
    },

    switch(
      params: SwitchPackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(params, "switch", options);
    },

    reviewMinimum(
      params: ChangePackageMemberMinimumParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(
        params,
        "review-minimum",
        options,
      );
    },

    changeMinimum(
      params: ChangePackageMemberMinimumParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(
        params,
        "change-minimum",
        options,
      );
    },

    reviewTerms(
      params: ChangePackageMemberTermsParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(params, "review-terms", options);
    },

    changeTerms(
      params: ChangePackageMemberTermsParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(params, "change-terms", options);
    },

    withdrawTerms(
      params: WithdrawPackageMemberTermsParams,
      options?: RequestOptions,
    ): Promise<PackageMemberChange> {
      return action<PackageMemberChange>(
        params,
        "withdraw-terms",
        options,
      );
    },

    revoke(
      params: RevokePackageMemberParams,
      options?: RequestOptions,
    ): Promise<PackageMember> {
      return action<PackageMember>(params, "revoke", options);
    },

    transferMinimum(
      params: TransferPackageMemberMinimumParams,
      options?: RequestOptions,
    ): Promise<PackageMemberMinimumTransfer> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<PackageMemberMinimumTransfer>(
        tenantPath(
          tenant_id,
          "package-members/transfer-minimum",
        ),
        body,
        options,
      );
    },
  };
};

export function createClientPackageApi(
  httpClient: HttpClient,
  ensureVisitorSession: (tenantId: string) => Promise<void>,
) {
  const memberPath = (tenantId: string, id: string) =>
    clientTenantRecordPath(tenantId, "package-members", id);
  const action = async <T>(
    params: ClientPackageMemberActionParams,
    verb: string,
    options?: RequestOptions,
  ) => {
    await ensureVisitorSession(params.tenant_id);
    const { tenant_id, id, ...body } = params;
    return httpClient.post<T>(`${memberPath(tenant_id, id)}/${verb}`, body, options);
  };

  return {
    package: {
      get(
        params: GetClientPackageParams,
        options?: RequestOptions,
      ): Promise<ClientPackage> {
        const { tenant_id, id, ...query } = params;
        return httpClient.get<ClientPackage>(
          clientTenantPath(tenant_id, `packages/${segment(id)}`),
          {
            ...options,
            params: query,
          },
        );
      },

      getByKey(
        params: GetClientPackageByKeyParams,
        options?: RequestOptions,
      ): Promise<ClientPackage> {
        const { tenant_id, key, ...query } = params;
        return httpClient.get<ClientPackage>(
          clientTenantPath(tenant_id, `packages/${segment(key)}`),
          {
            ...options,
            params: query,
          },
        );
      },

      getItemsProductChoices(
        params: GetClientPackageItemsProductChoicesParams,
        options?: RequestOptions,
      ): Promise<PackageItemsProductChoices> {
        const identifier = "id" in params ? params.id : params.key;
        if (!identifier) throw new TypeError("Product choices name their package by id or by key");
        const query = {
          sales_channel_id: params.sales_channel_id,
          market_id: params.market_id,
          language: params.language,
          package_id: params.package_id,
          company_id: params.company_id,
          company_location_id: params.company_location_id,
          quantity: params.quantity,
        };
        return httpClient.get<PackageItemsProductChoices>(
          clientTenantPath(params.tenant_id, `packages/${segment(identifier)}/product-choices`),
          { ...options, params: query },
        );
      },

      getProductChoices(
        params: GetClientPackageProductChoicesParams,
        options?: RequestOptions,
      ): Promise<PackageProductChoices> {
        const identifier = "id" in params ? params.id : params.key;
        if (!identifier) throw new TypeError("Product choices name their package by id or by key");
        const query = {
          sales_channel_id: params.sales_channel_id,
          market_id: params.market_id,
          language: params.language,
          package_id: params.package_id,
          company_id: params.company_id,
          company_location_id: params.company_location_id,
          quantity: params.quantity,
        };
        return httpClient.get<PackageProductChoices>(
          clientTenantPath(params.tenant_id, `packages/${segment(identifier)}/product-choices/${segment(params.package_item_id)}`),
          { ...options, params: query },
        );
      },
    },

    packageOffering: {
      get(
        params: GetClientPackageOfferingParams,
        options?: RequestOptions,
      ): Promise<ClientPackageOffering> {
        const { tenant_id, id, ...query } = params;
        return httpClient.get<ClientPackageOffering>(
          clientTenantPath(tenant_id, `package-offerings/${segment(id)}`),
          { ...options, params: query },
        );
      },

      getByKey(
        params: GetClientPackageOfferingByKeyParams,
        options?: RequestOptions,
      ): Promise<ClientPackageOffering> {
        const { tenant_id, key, ...query } = params;
        return httpClient.get<ClientPackageOffering>(
          clientTenantPath(tenant_id, `package-offerings/${segment(key)}`),
          { ...options, params: query },
        );
      },
    },

    packageMember: {
      async find(
        params: ClientFindPackageMembersParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<PackageMemberSelfListItem>> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, ...query } = params;
        return httpClient.get<PaginatedResponse<PackageMemberSelfListItem>>(
          clientTenantPath(tenant_id, "package-members"),
          {
            ...options,
            params: query,
          },
        );
      },

      async get(
        params: ClientGetPackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberDetailSelf> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.get<PackageMemberDetailSelf>(
          memberPath(params.tenant_id, params.id),
          options,
        );
      },

      async getCurrent(
        params: ClientGetPackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberCurrentSelf> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.get<PackageMemberCurrentSelf>(
          `${memberPath(params.tenant_id, params.id)}/current`,
          options,
        );
      },

      async getProductChoices(
        params: ClientGetPackageMemberProductChoicesParams,
        options?: RequestOptions,
      ): Promise<PackageMemberProductChoices> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, package_item_id, ...query } = params;
        return httpClient.get<PackageMemberProductChoices>(
          `${memberPath(tenant_id, id)}/product-choices/${segment(package_item_id)}`,
          { ...options, params: query },
        );
      },

      async findHistory(
        params: ClientFindPackageMemberHistoryParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<PackageMemberHistorySelf>> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, ...query } = params;
        return httpClient.get<PaginatedResponse<PackageMemberHistorySelf>>(`${memberPath(tenant_id, id)}/history`, {
          ...options,
          params: query,
        });
      },

      async getTerms(
        params: ClientGetPackageMemberTermsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberTermsDetailSelf> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.get<PackageMemberTermsDetailSelf>(
          `${memberPath(params.tenant_id, params.package_member_id)}/terms/${segment(params.terms_id)}`,
          options,
        );
      },

      async findOrders(
        params: ClientFindPackageMemberOrdersParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientOrder>> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, ...query } = params;
        return httpClient.get<PaginatedResponse<ClientOrder>>(
          `${memberPath(tenant_id, id)}/orders`,
          { ...options, params: query },
        );
      },

      async getCalendar(
        params: ClientGetPackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberCalendarSelf> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.get<PackageMemberCalendarSelf>(
          `${memberPath(params.tenant_id, params.id)}/calendar`,
          options,
        );
      },

      cancel(
        params: ClientPackageMemberActionParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(params, "cancel", options);
      },

      scheduleEnd(
        params: ClientSchedulePackageMemberEndParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(params, "schedule-end", options);
      },

      pause(
        params: ClientPausePackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(params, "pause", options);
      },

      resume(
        params: ClientPackageMemberActionParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(params, "resume", options);
      },

      skipNext(
        params: ClientSkipNextPackageMemberRenewalParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(params, "skip-next", options);
      },

      selectPaymentMethod(
        params: ClientSelectPackageMemberPaymentMethodParams,
        options?: RequestOptions,
      ): Promise<PackageMemberSelf> {
        return action<PackageMemberSelf>(
          params,
          "select-payment-method",
          options,
        );
      },

      reviewSwitch(
        params: ClientSwitchPackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberChangeSelf> {
        return action<PackageMemberChangeSelf>(
          params,
          "review-switch",
          options,
        );
      },

      switch(
        params: ClientSwitchPackageMemberParams,
        options?: RequestOptions,
      ): Promise<PackageMemberChangeSelf> {
        return action<PackageMemberChangeSelf>(params, "switch", options);
      },

      async getDeliveryOptions(
        params: ClientGetPackageMemberDeliveryOptionsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberDeliveryOptions> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, delivery_id, ...body } = params;
        return httpClient.post<PackageMemberDeliveryOptions>(
          `${memberPath(tenant_id, id)}/delivery-options/${segment(delivery_id)}`,
          body,
          options,
        );
      },

      async getSwitchDeliveryOptions(
        params: ClientGetPackageMemberSwitchDeliveryOptionsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberDeliveryOptions> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, delivery_id, ...body } = params;
        return httpClient.post<PackageMemberDeliveryOptions>(
          `${memberPath(tenant_id, id)}/switch-delivery-options/${segment(delivery_id)}`,
          body,
          options,
        );
      },

      reviewTerms(
        params: ClientChangePackageMemberTermsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberChangeSelf> {
        return action<PackageMemberChangeSelf>(
          params,
          "review-terms",
          options,
        );
      },

      changeTerms(
        params: ClientChangePackageMemberTermsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberChangeSelf> {
        return action<PackageMemberChangeSelf>(
          params,
          "change-terms",
          options,
        );
      },

      withdrawTerms(
        params: ClientWithdrawPackageMemberTermsParams,
        options?: RequestOptions,
      ): Promise<PackageMemberChangeSelf> {
        return action<PackageMemberChangeSelf>(
          params,
          "withdraw-terms",
          options,
        );
      },
    },
  };
}
