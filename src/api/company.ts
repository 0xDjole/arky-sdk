import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { AccessDetail } from "../types/access";
import type {
  ClientCompany,
  ClientCompanyIdentityAccess,
  ClientCreateCompanyLocationParams,
  ClientUpdateCompanyLocationParams,
  ClientUpdateCompanyParams,
  ClientCompanyLocation,
  ClientFindCompanyAssignableAccessParams,
  ClientFindCompanyIdentityAccessParams,
  ClientFindCompanyLocationsParams,
  ClientGetCompanyAccessParams,
  Company,
  CompanyFindParams,
  CompanyIdentityAccess,
  CompanyIdentityAccessFindParams,
  CompanyLocation,
  CompanyLocationFindParams,
  CompanyUserAccess,
  CreateCompanyIdentityAccessParams,
  CreateCompanyLocationParams,
  CreateCompanyParams,
  DeleteCompanyIdentityAccessParams,
  DeleteCompanyLocationParams,
  DeleteCompanyParams,
  GetCompanyByKeyParams,
  GetCompanyIdentityAccessParams,
  GetCompanyLocationByKeyParams,
  GetCompanyLocationParams,
  GetCompanyParams,
  ResendCompanyInviteParams,
  ReviewCompanyTaxRegistrationParams,
  SetCompanyPurchasingParams,
  SetCompanyTaxParams,
  SubmitCompanyTaxRegistrationParams,
  UpdateCompanyIdentityAccessParams,
  UpdateCompanyLocationParams,
  UpdateCompanyParams,
} from "../types/company";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

function taxRegistrationRoutes<T>(apiConfig: ApiConfig, collection: string) {
  return {
    setTax(params: SetCompanyTaxParams, options?: RequestOptions): Promise<T> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<T>(`${spaceRecordPath(space_id, collection, id)}/tax`, body, options);
    },

    submitTaxRegistration(params: SubmitCompanyTaxRegistrationParams, options?: RequestOptions): Promise<T> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<T>(`${spaceRecordPath(space_id, collection, id)}/tax/registrations`, body, options);
    },

    reviewTaxRegistration(params: ReviewCompanyTaxRegistrationParams, options?: RequestOptions): Promise<T> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<T>(
        `${spaceRecordPath(space_id, collection, id)}/tax/registrations/review`,
        body,
        options,
      );
    },

    setPurchasing(params: SetCompanyPurchasingParams, options?: RequestOptions): Promise<T> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<T>(`${spaceRecordPath(space_id, collection, id)}/purchasing`, body, options);
    },
  };
}

export const createCompanyApi = (apiConfig: ApiConfig) => ({
  find(params: CompanyFindParams, options?: RequestOptions): Promise<PaginatedResponse<Company>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Company>>(spacePath(space_id, "companies/query"), body, options);
  },

  get(params: GetCompanyParams, options?: RequestOptions): Promise<Company> {
    return apiConfig.httpClient.get<Company>(spaceRecordPath(params.space_id, "companies", params.id), options);
  },

  getByKey(params: GetCompanyByKeyParams, options?: RequestOptions): Promise<Company> {
    return apiConfig.httpClient.get<Company>(
      spacePath(params.space_id, `companies/by-key/${segment(params.key)}`),
      options,
    );
  },

  getAccess(params: ClientGetCompanyAccessParams, options?: RequestOptions): Promise<CompanyUserAccess> {
    return apiConfig.httpClient.get<CompanyUserAccess>(
      spacePath(params.space_id, `companies/${segment(params.id)}/access`),
      options,
    );
  },

  findMemberships(
    params: ClientFindCompanyIdentityAccessParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<ClientCompanyIdentityAccess>> {
    const { space_id, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ClientCompanyIdentityAccess>>(
      spacePath(space_id, "company-identity-access/me"),
      { ...options, params: { limit, cursor } },
    );
  },

  findLocations(
    params: ClientFindCompanyLocationsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<ClientCompanyLocation>> {
    const { space_id, company_id, limit, cursor } = params;
    const path = spaceRecordPath(space_id, "companies", requireId(company_id, "company"));
    return apiConfig.httpClient.get<PaginatedResponse<ClientCompanyLocation>>(`${path}/locations`, {
      ...options,
      params: { limit, cursor },
    });
  },

  findAssignableAccess(
    params: ClientFindCompanyAssignableAccessParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<AccessDetail>> {
    const { space_id, id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessDetail>>(
      spacePath(space_id, `companies/${segment(id)}/assignable-access`),
      { ...options, params: query },
    );
  },

  create(params: CreateCompanyParams, options?: RequestOptions): Promise<Company> {
    requireId(params.id, "company");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Company>(spacePath(space_id, "companies"), body, options);
  },

  update(params: UpdateCompanyParams, options?: RequestOptions): Promise<Company> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Company>(spaceRecordPath(space_id, "companies", id), body, options);
  },

  updateForMember(params: ClientUpdateCompanyParams, options?: RequestOptions): Promise<ClientCompany> {
    const { space_id, id, expected_updated_at, legal_name, contact, billing_address } = params;
    return apiConfig.httpClient.put<ClientCompany>(
      spaceRecordPath(space_id, "companies", id),
      { expected_updated_at, legal_name, contact, billing_address },
      options,
    );
  },

  delete(params: DeleteCompanyParams, options?: RequestOptions): Promise<Company> {
    return apiConfig.httpClient.delete<Company>(spaceRecordPath(params.space_id, "companies", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  ...taxRegistrationRoutes<Company>(apiConfig, "companies"),
});

export const createCompanyLocationApi = (apiConfig: ApiConfig) => {
  const locationPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "company-locations", id);
  return {
    find(params: CompanyLocationFindParams, options?: RequestOptions): Promise<PaginatedResponse<CompanyLocation>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<CompanyLocation>>(
        spacePath(space_id, "company-locations/query"),
        body,
        options,
      );
    },

    get(params: GetCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      return apiConfig.httpClient.get<CompanyLocation>(locationPath(params.space_id, params.id), options);
    },

    getByKey(params: GetCompanyLocationByKeyParams, options?: RequestOptions): Promise<CompanyLocation> {
      const company = spaceRecordPath(params.space_id, "companies", requireId(params.company_id, "company"));
      return apiConfig.httpClient.get<CompanyLocation>(`${company}/locations/by-key/${segment(params.key)}`, options);
    },

    create(params: CreateCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      requireId(params.id, "company location");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<CompanyLocation>(spacePath(space_id, "company-locations"), body, options);
    },

    createForMember(params: ClientCreateCompanyLocationParams, options?: RequestOptions): Promise<ClientCompanyLocation> {
      requireId(params.id, "company location");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<ClientCompanyLocation>(spacePath(space_id, "company-locations"), body, options);
    },

    updateForMember(params: ClientUpdateCompanyLocationParams, options?: RequestOptions): Promise<ClientCompanyLocation> {
      const { space_id, id, expected_updated_at, legal_name, contact, shipping_address, billing_address, status } = params;
      return apiConfig.httpClient.put<ClientCompanyLocation>(
        locationPath(space_id, id),
        { expected_updated_at, legal_name, contact, shipping_address, billing_address, status },
        options,
      );
    },

    update(params: UpdateCompanyLocationParams, options?: RequestOptions): Promise<CompanyLocation> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<CompanyLocation>(locationPath(space_id, id), body, options);
    },

    ...taxRegistrationRoutes<CompanyLocation>(apiConfig, "company-locations"),

    delete(params: DeleteCompanyLocationParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(locationPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};

export const createCompanyIdentityAccessApi = (apiConfig: ApiConfig) => ({
  find(
    params: CompanyIdentityAccessFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<CompanyIdentityAccess>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<CompanyIdentityAccess>>(
      spacePath(space_id, "company-identity-access/query"),
      body,
      options,
    );
  },

  get(params: GetCompanyIdentityAccessParams, options?: RequestOptions): Promise<CompanyIdentityAccess> {
    return apiConfig.httpClient.get<CompanyIdentityAccess>(
      spaceRecordPath(params.space_id, "company-identity-access", params.id),
      options,
    );
  },

  create(params: CreateCompanyIdentityAccessParams, options?: RequestOptions): Promise<CompanyIdentityAccess> {
    requireId(params.id, "company identity access");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyIdentityAccess>(spacePath(space_id, "company-identity-access"), body, options);
  },

  resendInvite(params: ResendCompanyInviteParams, options?: RequestOptions): Promise<CompanyIdentityAccess> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<CompanyIdentityAccess>(
      `${spaceRecordPath(space_id, "company-identity-access", id)}/resend-invite`,
      body,
      options,
    );
  },

  update(params: UpdateCompanyIdentityAccessParams, options?: RequestOptions): Promise<CompanyIdentityAccess> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyIdentityAccess>(
      spaceRecordPath(space_id, "company-identity-access", id),
      body,
      options,
    );
  },

  delete(params: DeleteCompanyIdentityAccessParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      spaceRecordPath(params.space_id, "company-identity-access", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
