import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type {
  BookingResource,
  CreateOwnBookingResourceParams,
  FindOwnBookingResourcesParams,
  UpdateOwnBookingResourceParams,
} from "../types/product";
import type { PrivateFileLink } from "../types/content";
import type { BookingResourceScheduleRow, FindOwnBookingResourceBookingsParams } from "../types/order";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { OwnSpaceGrant } from "../types/access";
import type {
  MeFindBookingsParams,
  MeFindSpaceGrantsParams,
  MeFindSpacesParams,
} from "../types/lookup";
import type { SpaceSummary } from "../types/space";
import type {
  StorefrontOwnChannelParams,
  ExportOwnIdentityParams,
  GetOwnIdentityFileParams,
  Identity,
  IdentityBooking,
  OwnIdentity,
  OwnIdentityExport,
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
import { requireSpaceId } from "../utils/spaceTarget";
import { segment, spacePath } from "./paths";

const mePath = "/v1/identities/me";
const tokensPath = `${mePath}/tokens`;
const calendarsPath = `${mePath}/booking-resources`;

function calendarPath(id: string): string {
  return `${calendarsPath}/${segment(requireId(id, "booking resource"))}`;
}

export const createOwnBookingResourceApi = (httpClient: HttpClient) => ({
  find(params: FindOwnBookingResourcesParams = {}, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    return httpClient.get<PaginatedResponse<BookingResource>>(calendarsPath, {
      ...options,
      params: { limit: params.limit, cursor: params.cursor },
    });
  },

  create(params: CreateOwnBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return httpClient.post<BookingResource>(
      calendarsPath,
      {
        id: requireId(params.id, "booking resource"),
        key: params.key,
        schedule: params.schedule,
      },
      options,
    );
  },

  update(params: UpdateOwnBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return httpClient.put<BookingResource>(
      calendarPath(params.id),
      {
        expected_updated_at: params.expected_updated_at,
        schedule: params.schedule,
      },
      options,
    );
  },

  findBookings(params: FindOwnBookingResourceBookingsParams, options?: RequestOptions): Promise<BookingResourceScheduleRow[]> {
    return httpClient.get<BookingResourceScheduleRow[]>(`${calendarPath(params.id)}/bookings`, {
      ...options,
      params: { from: params.from, to: params.to },
    });
  },
});

export function createIdentityMeApi(apiConfig: ApiConfig) {
  return {
    bookingResource: createOwnBookingResourceApi(apiConfig.httpClient),

    findBookings(params: MeFindBookingsParams, options?: RequestOptions): Promise<PaginatedResponse<IdentityBooking>> {
      requireSpaceId(params.space_id);
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<IdentityBooking>>(`${mePath}/bookings/query`, params, options);
    },

    findSpaceGrants(params: MeFindSpaceGrantsParams, options?: RequestOptions): Promise<PaginatedResponse<OwnSpaceGrant>> {
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<OwnSpaceGrant>>(`${mePath}/grants/query`, params, options);
    },

    findSpaces(params: MeFindSpacesParams, options?: RequestOptions): Promise<PaginatedResponse<SpaceSummary>> {
      checkFlatQuery(params);
      return apiConfig.httpClient.post<PaginatedResponse<SpaceSummary>>(`${mePath}/spaces/query`, params, options);
    },

    getMe(options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.get<OwnIdentity>(mePath, options);
    },

    getSpaceIds(options?: RequestOptions): Promise<string[]> {
      return apiConfig.httpClient.get<string[]>(`${mePath}/spaces`, options);
    },

    getFile(params: GetOwnIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return apiConfig.httpClient.get<PrivateFileLink>(
        `${mePath}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },

    export(params: ExportOwnIdentityParams, options?: RequestOptions): Promise<OwnIdentityExport> {
      return apiConfig.httpClient.get<OwnIdentityExport>(`${mePath}/export`, {
        ...options,
        params: {
          section: params.section,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },

    delete(options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.delete<OwnIdentity>(mePath, options);
    },

    updateProfile(params: UpdateIdentityProfileParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.put<OwnIdentity>(
        mePath,
        {
          expected_updated_at: params.expected_updated_at,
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

    unsubscribe(params: StorefrontOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.post<OwnIdentity>(
        spacePath(params.space_id, "identities/me/contacts/unsubscribe"),
        { channel: params.channel },
        options,
      );
    },

    resubscribe(params: StorefrontOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity> {
      return apiConfig.httpClient.post<OwnIdentity>(
        spacePath(params.space_id, "identities/me/contacts/resubscribe"),
        { channel: params.channel },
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
            space_id: requireSpaceId(params.space_id),
            name: params.name,
            spaces: params.spaces,
            expires: params.expires,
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
        params: FindIdentityCartConfirmationsParams,
        options?: RequestOptions,
      ): Promise<IdentityCartConfirmations> {
        if (typeof params?.language !== "string" || !params.language.trim()) {
          return Promise.reject(new TypeError("cartConfirmations.find requires a language"));
        }
        return apiConfig.httpClient.get<IdentityCartConfirmations>(`${mePath}/cart-confirmations`, {
          ...options,
          params: { language: params.language },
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
              purchase_order: params.purchase_order,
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
