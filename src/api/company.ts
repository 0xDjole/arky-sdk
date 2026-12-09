import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Company,
  CompanyUserAccess,
  CompanyLocation,
  CompanyIdentityRoles,
  CreateCompanyLocationParams,
  CreateCompanyIdentityRolesParams,
  ResendCompanyInviteParams,
  CreateCompanyParams,
  DeleteCompanyLocationParams,
  DeleteCompanyIdentityRolesParams,
  DeleteCompanyParams,
  FindCompaniesParams,
  FindCompanyLocationsParams,
  FindCompanyIdentityRolesParams,
  GetCompanyLocationParams,
  GetCompanyIdentityRolesParams,
  GetCompanyParams,
  ReviewCompanyTaxRegistrationParams,
  SetCompanyLocationFulfillmentParams,
  SetCompanyPurchasingParams,
  SetCompanyTaxParams,
  ClientCompany,
  ClientCompanyIdentityRoles,
  ClientCompanyLocation,
  ClientCreateCompanyIdentityRolesParams,
  ClientCreateCompanyLocationParams,
  ClientDeleteCompanyIdentityRolesParams,
  ClientDeleteCompanyLocationParams,
  ClientFindCompanyAssignableRolesParams,
  ClientFindCompanyIdentityRolesParams,
  ClientFindCompanyLocationsParams,
  ClientGetCompanyAccessParams,
  ClientGetCompanyLocationParams,
  ClientResendCompanyInviteParams,
  ClientUpdateCompanyIdentityRolesParams,
  ClientUpdateCompanyLocationParams,
  ClientUpdateCompanyParams,
  SubmitCompanyTaxRegistrationParams,
  UpdateCompanyLocationParams,
  UpdateCompanyIdentityRolesParams,
  UpdateCompanyParams,
} from "../types/company";
import type { TenantRole } from "../types/tenantRole";
import { requireId } from "../utils/ids";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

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

export function createClientCompanyApi(httpClient: HttpClient, ensureVisitorSession: (tenantId: string) => Promise<void>) {
  const locationPath = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, "company-locations", id);
  const membershipPath = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, "company-identity-roles", id);

  return {
    async getAccess(params: ClientGetCompanyAccessParams, options?: RequestOptions): Promise<CompanyUserAccess> {
      await ensureVisitorSession(params.tenant_id);
      return httpClient.get<CompanyUserAccess>(clientTenantPath(params.tenant_id, `companies/${segment(params.id)}/access`), options);
    },

    async findRoles(params: ClientFindCompanyAssignableRolesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantRole>> {
      await ensureVisitorSession(params.tenant_id);
      const { tenant_id, id, ...query } = params;
      return httpClient.get<PaginatedResponse<TenantRole>>(clientTenantPath(tenant_id, `companies/${segment(id)}/roles`), {
        ...options,
        params: query,
      });
    },

    async update(params: ClientUpdateCompanyParams, options?: RequestOptions): Promise<ClientCompany> {
      await ensureVisitorSession(params.tenant_id);
      const { tenant_id, id, ...body } = params;
      return httpClient.put<ClientCompany>(clientTenantRecordPath(tenant_id, "companies", id), body, options);
    },

    location: {
      async find(
        params: ClientFindCompanyLocationsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientCompanyLocation>> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, ...query } = params;
        return httpClient.get<PaginatedResponse<ClientCompanyLocation>>(clientTenantPath(tenant_id, "company-locations"), { ...options, params: query });
      },

      async get(params: ClientGetCompanyLocationParams, options?: RequestOptions): Promise<ClientCompanyLocation> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.get<ClientCompanyLocation>(locationPath(params.tenant_id, params.id), options);
      },

      async create(params: ClientCreateCompanyLocationParams, options?: RequestOptions): Promise<ClientCompanyLocation> {
        requireId(params.id, "company location");
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, ...body } = params;
        return httpClient.post<ClientCompanyLocation>(clientTenantPath(tenant_id, "company-locations"), body, options);
      },

      async update(params: ClientUpdateCompanyLocationParams, options?: RequestOptions): Promise<ClientCompanyLocation> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, ...body } = params;
        return httpClient.put<ClientCompanyLocation>(locationPath(tenant_id, id), body, options);
      },

      async delete(params: ClientDeleteCompanyLocationParams, options?: RequestOptions): Promise<DeletedResponse> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.delete<DeletedResponse>(locationPath(params.tenant_id, params.id), {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        });
      },
    },

    identityRoles: {
      async find(
        params: ClientFindCompanyIdentityRolesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientCompanyIdentityRoles>> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, ...query } = params;
        return httpClient.get<PaginatedResponse<ClientCompanyIdentityRoles>>(clientTenantPath(tenant_id, "company-identity-roles"), { ...options, params: query });
      },

      async create(params: ClientCreateCompanyIdentityRolesParams, options?: RequestOptions): Promise<ClientCompanyIdentityRoles> {
        requireId(params.id, "company identity roles");
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, ...body } = params;
        return httpClient.post<ClientCompanyIdentityRoles>(clientTenantPath(tenant_id, "company-identity-roles"), body, options);
      },

      async update(params: ClientUpdateCompanyIdentityRolesParams, options?: RequestOptions): Promise<ClientCompanyIdentityRoles> {
        await ensureVisitorSession(params.tenant_id);
        const { tenant_id, id, ...body } = params;
        return httpClient.put<ClientCompanyIdentityRoles>(membershipPath(tenant_id, id), body, options);
      },

      async delete(params: ClientDeleteCompanyIdentityRolesParams, options?: RequestOptions): Promise<DeletedResponse> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.delete<DeletedResponse>(membershipPath(params.tenant_id, params.id), {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        });
      },

      async resendInvite(params: ClientResendCompanyInviteParams, options?: RequestOptions): Promise<ClientCompanyIdentityRoles> {
        await ensureVisitorSession(params.tenant_id);
        return httpClient.post<ClientCompanyIdentityRoles>(
          `${membershipPath(params.tenant_id, params.id)}/resend-invite`,
          { expected_updated_at: params.expected_updated_at },
          options,
        );
      },
    },

  };
}
