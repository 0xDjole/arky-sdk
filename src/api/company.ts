import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Company,
  CompanyUserAccess,
  CompanyLocation,
  CompanyIdentityRoles,
  StorefrontCompanyIdentityRoles,
  CompanyRole,
  CreateCompanyLocationParams,
  CreateCompanyIdentityRolesParams,
  ResendCompanyInviteParams,
  CreateCompanyParams,
  CreateCompanyRoleParams,
  DeleteCompanyLocationParams,
  DeleteCompanyIdentityRolesParams,
  DeleteCompanyParams,
  DeleteCompanyRoleParams,
  FindCompaniesParams,
  FindCompanyLocationsParams,
  FindCompanyIdentityRolesParams,
  FindCompanyRolesParams,
  GetCompanyLocationParams,
  GetCompanyIdentityRolesParams,
  GetCompanyParams,
  GetCompanyRoleParams,
  ReviewCompanyTaxRegistrationParams,
  SetCompanyLocationFulfillmentParams,
  SetCompanyPurchasingParams,
  SetCompanyTaxParams,
  StorefrontCompany,
  StorefrontCompanyLocation,
  StorefrontCreateCompanyLocationParams,
  StorefrontCreateCompanyIdentityRolesParams,
  StorefrontDeleteCompanyLocationParams,
  StorefrontDeleteCompanyIdentityRolesParams,
  StorefrontFindCompanyLocationsParams,
  StorefrontFindCompanyIdentityRolesParams,
  StorefrontFindCompanyRolesParams,
  StorefrontGetCompanyAccessParams,
  StorefrontGetCompanyLocationParams,
  StorefrontResendCompanyInviteParams,
  StorefrontUpdateCompanyLocationParams,
  StorefrontUpdateCompanyIdentityRolesParams,
  StorefrontUpdateCompanyParams,
  SubmitCompanyTaxRegistrationParams,
  UpdateCompanyLocationParams,
  UpdateCompanyIdentityRolesParams,
  UpdateCompanyParams,
  UpdateCompanyRoleParams,
} from "../types/company";
import { requireId } from "../utils/ids";
import { segment, storefrontBase, tenantPath, tenantRecordPath } from "./paths";

function taxRegistrationRoutes<T>(apiConfig: ApiConfig, collection: string) {
  return {
    setTax(params: SetCompanyTaxParams, options?: RequestOptions): Promise<T> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.put<T>(`${tenantRecordPath(tenant_id, collection, id)}/tax`, body, options);
    },
    submitTaxRegistration(params: SubmitCompanyTaxRegistrationParams, options?: RequestOptions): Promise<T> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<T>(`${tenantRecordPath(tenant_id, collection, id)}/tax/registrations`, body, options);
    },

    reviewTaxRegistration(params: ReviewCompanyTaxRegistrationParams, options?: RequestOptions): Promise<T> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.post<T>(
        `${tenantRecordPath(tenant_id, collection, id)}/tax/registrations/review`,
        body,
        options,
      );
    },

    setPurchasing(params: SetCompanyPurchasingParams, options?: RequestOptions): Promise<T> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.put<T>(`${tenantRecordPath(tenant_id, collection, id)}/purchasing`, body, options);
    },
  };
}

export const createCompanyApi = (apiConfig: ApiConfig) => ({
  find(params: FindCompaniesParams, options?: RequestOptions): Promise<PaginatedResponse<Company>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Company>>(tenantPath(tenant_id, "companies"), { ...options, params: query });
  },

  get(params: GetCompanyParams, options?: RequestOptions): Promise<Company> {
    return apiConfig.httpClient.get<Company>(tenantRecordPath(params.tenant_id, "companies", params.id), options);
  },

  create(params: CreateCompanyParams, options?: RequestOptions): Promise<Company> {
    requireId(params.id, "company");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<Company>(tenantPath(tenant_id, "companies"), body, options);
  },

  update(params: UpdateCompanyParams, options?: RequestOptions): Promise<Company> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<Company>(tenantRecordPath(tenant_id, "companies", id), body, options);
  },

  delete(params: DeleteCompanyParams, options?: RequestOptions): Promise<Company> {
    return apiConfig.httpClient.delete<Company>(tenantRecordPath(params.tenant_id, "companies", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  ...taxRegistrationRoutes<Company>(apiConfig, "companies"),
});

export const createCompanyLocationApi = (apiConfig: ApiConfig) => {
  const locationPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "company-locations", id);
  return {
    find(params: FindCompanyLocationsParams, options?: RequestOptions): Promise<PaginatedResponse<CompanyLocation>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<CompanyLocation>>(tenantPath(tenant_id, "company-locations"), {
        ...options,
        params: query,
      });
    },

    get(params: GetCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      return apiConfig.httpClient.get<CompanyLocation>(locationPath(params.tenant_id, params.id), options);
    },

    create(params: CreateCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      requireId(params.id, "company location");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<CompanyLocation>(tenantPath(tenant_id, "company-locations"), body, options);
    },

    update(params: UpdateCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.put<CompanyLocation>(locationPath(tenant_id, id), body, options);
    },

    setFulfillment(params: SetCompanyLocationFulfillmentParams, options?: RequestOptions): Promise<CompanyLocation> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.put<CompanyLocation>(`${locationPath(tenant_id, id)}/served-from`, body, options);
    },

    ...taxRegistrationRoutes<CompanyLocation>(apiConfig, "company-locations"),

    delete(params: DeleteCompanyLocationParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(locationPath(params.tenant_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};

export const createCompanyRoleApi = (apiConfig: ApiConfig) => ({
  find(params: FindCompanyRolesParams, options?: RequestOptions): Promise<PaginatedResponse<CompanyRole>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<CompanyRole>>(tenantPath(tenant_id, "company-roles"), {
      ...options,
      params: query,
    });
  },

  get(params: GetCompanyRoleParams, options?: RequestOptions): Promise<CompanyRole> {
    return apiConfig.httpClient.get<CompanyRole>(tenantRecordPath(params.tenant_id, "company-roles", params.id), {
      ...options,
      params: { company_id: params.company_id },
    });
  },

  create(params: CreateCompanyRoleParams, options?: RequestOptions): Promise<CompanyRole> {
    requireId(params.id, "company role");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyRole>(tenantPath(tenant_id, "company-roles"), body, options);
  },

  update(params: UpdateCompanyRoleParams, options?: RequestOptions): Promise<CompanyRole> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyRole>(tenantRecordPath(tenant_id, "company-roles", id), body, options);
  },

  delete(params: DeleteCompanyRoleParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, "company-roles", params.id), {
      ...options,
      params: { company_id: params.company_id, expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createCompanyIdentityRolesApi = (apiConfig: ApiConfig) => ({
  find(params: FindCompanyIdentityRolesParams, options?: RequestOptions): Promise<PaginatedResponse<CompanyIdentityRoles>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<CompanyIdentityRoles>>(tenantPath(tenant_id, "company-identity-roles"), {
      ...options,
      params: query,
    });
  },

  get(params: GetCompanyIdentityRolesParams, options?: RequestOptions): Promise<CompanyIdentityRoles> {
    return apiConfig.httpClient.get<CompanyIdentityRoles>(
      tenantRecordPath(params.tenant_id, "company-identity-roles", params.id),
      options,
    );
  },

  create(params: CreateCompanyIdentityRolesParams, options?: RequestOptions): Promise<CompanyIdentityRoles> {
    requireId(params.id, "company identity roles");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyIdentityRoles>(tenantPath(tenant_id, "company-identity-roles"), body, options);
  },

  resendInvite(params: ResendCompanyInviteParams, options?: RequestOptions): Promise<CompanyIdentityRoles> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.post<CompanyIdentityRoles>(`${tenantRecordPath(tenant_id, "company-identity-roles", id)}/resend-invite`, body, options);
  },

  update(params: UpdateCompanyIdentityRolesParams, options?: RequestOptions): Promise<CompanyIdentityRoles> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyIdentityRoles>(tenantRecordPath(tenant_id, "company-identity-roles", id), body, options);
  },

  delete(params: DeleteCompanyIdentityRolesParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      tenantRecordPath(params.tenant_id, "company-identity-roles", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export function createStorefrontCompanyApi(httpClient: HttpClient, ensureVisitorSession: () => Promise<void>) {
  const locationPath = (id: string) => `${storefrontBase}/company-locations/${segment(id)}`;
  const membershipPath = (id: string) => `${storefrontBase}/company-identity-roles/${segment(id)}`;

  return {
    async getAccess(params: StorefrontGetCompanyAccessParams, options?: RequestOptions): Promise<CompanyUserAccess> {
      await ensureVisitorSession();
      return httpClient.get<CompanyUserAccess>(`${storefrontBase}/companies/${segment(params.id)}/access`, options);
    },

    async update(params: StorefrontUpdateCompanyParams, options?: RequestOptions): Promise<StorefrontCompany> {
      await ensureVisitorSession();
      const { id, ...body } = params;
      return httpClient.put<StorefrontCompany>(`${storefrontBase}/companies/${segment(id)}`, body, options);
    },

    location: {
      async find(
        params: StorefrontFindCompanyLocationsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontCompanyLocation>> {
        await ensureVisitorSession();
        return httpClient.get<PaginatedResponse<StorefrontCompanyLocation>>(`${storefrontBase}/company-locations`, { ...options, params });
      },

      async get(params: StorefrontGetCompanyLocationParams, options?: RequestOptions): Promise<StorefrontCompanyLocation> {
        await ensureVisitorSession();
        return httpClient.get<StorefrontCompanyLocation>(locationPath(params.id), options);
      },

      async create(params: StorefrontCreateCompanyLocationParams, options?: RequestOptions): Promise<StorefrontCompanyLocation> {
        requireId(params.id, "company location");
        await ensureVisitorSession();
        return httpClient.post<StorefrontCompanyLocation>(`${storefrontBase}/company-locations`, params, options);
      },

      async update(params: StorefrontUpdateCompanyLocationParams, options?: RequestOptions): Promise<StorefrontCompanyLocation> {
        await ensureVisitorSession();
        const { id, ...body } = params;
        return httpClient.put<StorefrontCompanyLocation>(locationPath(id), body, options);
      },

      async delete(params: StorefrontDeleteCompanyLocationParams, options?: RequestOptions): Promise<DeletedResponse> {
        await ensureVisitorSession();
        return httpClient.delete<DeletedResponse>(locationPath(params.id), {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        });
      },
    },

    identityRoles: {
      async find(
        params: StorefrontFindCompanyIdentityRolesParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontCompanyIdentityRoles>> {
        await ensureVisitorSession();
        return httpClient.get<PaginatedResponse<StorefrontCompanyIdentityRoles>>(`${storefrontBase}/company-identity-roles`, { ...options, params });
      },

      async create(params: StorefrontCreateCompanyIdentityRolesParams, options?: RequestOptions): Promise<StorefrontCompanyIdentityRoles> {
        requireId(params.id, "company identity roles");
        await ensureVisitorSession();
        return httpClient.post<StorefrontCompanyIdentityRoles>(`${storefrontBase}/company-identity-roles`, params, options);
      },

      async update(params: StorefrontUpdateCompanyIdentityRolesParams, options?: RequestOptions): Promise<StorefrontCompanyIdentityRoles> {
        await ensureVisitorSession();
        const { id, ...body } = params;
        return httpClient.put<StorefrontCompanyIdentityRoles>(membershipPath(id), body, options);
      },

      async delete(params: StorefrontDeleteCompanyIdentityRolesParams, options?: RequestOptions): Promise<DeletedResponse> {
        await ensureVisitorSession();
        return httpClient.delete<DeletedResponse>(membershipPath(params.id), {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        });
      },

      async resendInvite(params: StorefrontResendCompanyInviteParams, options?: RequestOptions): Promise<StorefrontCompanyIdentityRoles> {
        await ensureVisitorSession();
        return httpClient.post<StorefrontCompanyIdentityRoles>(
          `${membershipPath(params.id)}/resend-invite`,
          { expected_updated_at: params.expected_updated_at },
          options,
        );
      },
    },

    role: {
      async find(params: StorefrontFindCompanyRolesParams, options?: RequestOptions): Promise<PaginatedResponse<CompanyRole>> {
        await ensureVisitorSession();
        return httpClient.get<PaginatedResponse<CompanyRole>>(`${storefrontBase}/company-roles`, { ...options, params });
      },
    },
  };
}
