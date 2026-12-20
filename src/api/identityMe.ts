import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { BookingResource, CreateOwnBookingResourceParams, UpdateOwnBookingResourceParams } from "../types/product";
import type { PrivateFileLink } from "../types/content";
import type { BookingResourceScheduleRow, FindOwnBookingResourceBookingsParams } from "../types/order";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { OwnMembership } from "../types/access";
import type { ContentRecord } from "../types/content";
import type {
  MeFindBookingsParams,
  MeFindMembershipsParams,
  MeFindRecordsParams,
  MeFindSpacesParams,
} from "../types/lookup";
import type { Space } from "../types/tenant";
import type {
  ClientOwnChannelParams,
  GetOwnIdentityFileParams,
  Identity,
  IdentityBooking,
  IdentityExport,
  OwnIdentity,
  SetAlertPhoneParams,
  UpdateIdentityProfileParams,
} from "../types/user";
import type {
  ApiToken,
  ApiTokenCreated,
  CreateApiTokenParams,
  DeleteApiTokenParams,
  FindApiTokensParams,
  FindSessionsParams,
  RevokeApiTokenParams,
  RevokeSessionParams,
  Session,
} from "../types/session";
import { cartCheckoutPresentationChanged } from "../services/cartCheckout";
import type {
  AcceptIdentityCartConfirmationParams,
  CartLinkAcceptance,
  DeclineIdentityCartConfirmationParams,
  FindIdentityCartConfirmationsParams,
  IdentityCartConfirmations,
} from "../types/checkoutPolicy";
import { isOrderToken } from "../utils/orderToken";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { requireTenantId } from "../utils/tenantTarget";
import { segment, tenantPath } from "./paths";

const mePath = "/v1/identities/me";
const tokensPath = `${mePath}/tokens`;

export const createOwnBookingResourceApi = (httpClient: HttpClient) => ({
  get(options?: RequestOptions): Promise<BookingResource> {
    return httpClient.get<BookingResource>(`${mePath}/booking-resource`, options);
  },

  create(params: CreateOwnBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return httpClient.post<BookingResource>(
      `${mePath}/booking-resource`,
      {
        id: requireId(params.id, "booking resource"),
        slugs: params.slugs,
        fields: params.fields,
        records: params.records,
        timezone: params.timezone,
        hours: params.hours,
        time_off: params.time_off,
      },
      options,
    );
  },

  update(params: UpdateOwnBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return httpClient.put<BookingResource>(
      `${mePath}/booking-resource`,
      {
        expected_updated_at: params.expected_updated_at,
        slugs: params.slugs,
        fields: params.fields,
        records: params.records,
        timezone: params.timezone,
        hours: params.hours,
        time_off: params.time_off,
      },
      options,
    );
  },

  findBookings(params: FindOwnBookingResourceBookingsParams, options?: RequestOptions): Promise<BookingResourceScheduleRow[]> {
    return httpClient.get<BookingResourceScheduleRow[]>(`${mePath}/booking-resource/bookings`, {
      ...options,
      params: { from: params.from, to: params.to },
    });
  },
});

export function createIdentityMeApi(apiConfig: ApiConfig) {
  return {
    bookingResource: createOwnBookingResourceApi(apiConfig.httpClient),

    findBookings(params: MeFindBookingsParams, options?: RequestOptions): Promise<PaginatedResponse<IdentityBooking>> {
      requireTenantId(params.space_id);
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<IdentityBooking>>(`${mePath}/bookings/query`, params, options);
    },

    findRecords(params: MeFindRecordsParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
      requireTenantId(params.space_id);
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<ContentRecord>>(`${mePath}/records/query`, params, options);
    },

    findMemberships(params: MeFindMembershipsParams, options?: RequestOptions): Promise<PaginatedResponse<OwnMembership>> {
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<OwnMembership>>(`${mePath}/memberships/query`, params, options);
    },

    findSpaces(params: MeFindSpacesParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<Space>>(`${mePath}/spaces/query`, params, options);
    },

    getMe(options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.get<OwnIdentity>(mePath, options);
    },

    getTenants(options?: RequestOptions): Promise<string[]> {
      return apiConfig.httpClient.get<string[]>(`${mePath}/tenants`, options);
    },

    getFile(params: GetOwnIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return apiConfig.httpClient.get<PrivateFileLink>(
        `${mePath}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },

    export(options?: RequestOptions): Promise<IdentityExport> {
      return apiConfig.httpClient.get<IdentityExport>(`${mePath}/export`, options);
    },

    delete(options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.delete<OwnIdentity>(mePath, options);
    },

    updateProfile(params: UpdateIdentityProfileParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.patch<OwnIdentity>(
        mePath,
        {
          expected_updated_at: params.expected_updated_at,
          ...(params.records !== undefined ? { records: params.records } : {}),
          ...(params.addresses !== undefined ? { addresses: params.addresses } : {}),
        },
        options,
      );
    },

    setAlertPhone(params: SetAlertPhoneParams, options?: RequestOptions): Promise<Identity> {
      return apiConfig.httpClient.put<Identity>(
        `${mePath}/alert-phone`,
        { number: params.number, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    unsubscribe(params: ClientOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.post<OwnIdentity>(
        tenantPath(params.space_id, "identities/me/contacts/unsubscribe"),
        { address: params.channel },
        options,
      );
    },

    resubscribe(params: ClientOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.post<OwnIdentity>(
        tenantPath(params.space_id, "identities/me/contacts/resubscribe"),
        { address: params.channel },
        options,
      );
    },

    session: {
      find(params: FindSessionsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Session>> {
        return apiConfig.httpClient.get<PaginatedResponse<Session>>(`${mePath}/sessions`, {
          ...options,
          params: { limit: params.limit, cursor: params.cursor },
        });
      },

      revoke(params: RevokeSessionParams, options?: RequestOptions): Promise<Session> {
        return apiConfig.httpClient.delete<Session>(`${mePath}/sessions/${segment(requireId(params.id, "session"))}`, options);
      },
    },

    token: {
      create(params: CreateApiTokenParams, options?: RequestOptions): Promise<ApiTokenCreated> {
        return apiConfig.httpClient.post<ApiTokenCreated>(
          tokensPath,
          {
            id: requireId(params.id, "API token"),
            space_id: requireTenantId(params.space_id),
            name: params.name,
            standard_tenants: params.standard_tenants,
            expiry: params.expiry,
          },
          options,
        );
      },

      find(params: FindApiTokensParams = {}, options?: RequestOptions): Promise<PaginatedResponse<ApiToken>> {
        return apiConfig.httpClient.get<PaginatedResponse<ApiToken>>(tokensPath, { ...options, params });
      },

      revoke(params: RevokeApiTokenParams, options?: RequestOptions): Promise<ApiToken> {
        return apiConfig.httpClient.post<ApiToken>(
          `${tokensPath}/${segment(requireId(params.id, "API token"))}/revoke`,
          { expected_updated_at: params.expected_updated_at },
          options,
        );
      },

      delete(params: DeleteApiTokenParams, options?: RequestOptions): Promise<DeletedResponse> {
        return apiConfig.httpClient.delete<DeletedResponse>(`${tokensPath}/${segment(requireId(params.id, "API token"))}`, {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        });
      },
    },

    cartConfirmations: {
      find(
        params: FindIdentityCartConfirmationsParams = {},
        options?: RequestOptions,
      ): Promise<IdentityCartConfirmations> {
        return apiConfig.httpClient.get<IdentityCartConfirmations>(`${mePath}/cart-confirmations`, {
          ...options,
          params: params.language !== undefined ? { language: params.language } : undefined,
        });
      },

      async accept(
        params: AcceptIdentityCartConfirmationParams,
        options?: RequestOptions,
      ): Promise<CartLinkAcceptance> {
        requireId(params.id, "cart confirmation");
        requireId(params.order_id, "order");
        if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
        try {
          return await apiConfig.httpClient.post<CartLinkAcceptance>(
            `${mePath}/cart-confirmations/${segment(params.id)}/accept`,
            {
              order_id: params.order_id,
              order_token: params.order_token,
              expected_updated_at: params.expected_updated_at,
              presentation_digest: params.presentation_digest,
              language: params.language,
              payment: params.payment,
            },
            options,
          );
        } catch (error) {
          throw cartCheckoutPresentationChanged(error);
        }
      },

      decline(params: DeclineIdentityCartConfirmationParams, options?: RequestOptions): Promise<void> {
        requireId(params.id, "cart confirmation");
        return apiConfig.httpClient.post<void>(
          `${mePath}/cart-confirmations/${segment(params.id)}/decline`,
          undefined,
          options,
        );
      },
    },
  };
}
