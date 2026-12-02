import { isOrderToken, orderTokenOptions, readOrderToken, replaceOrderToken, retainOrderToken } from "../utils/orderToken";
import type { StorefrontApiConfig, StorefrontFlowContext } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse, RemovedResponse } from "../types/common";
import type {
  StorefrontCart,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  StorefrontCreatedCart,
  FindStorefrontCartOffersParams,
  PackageDeliveryOffers,
  StorefrontReorderedCart,
  StorefrontAddCartBookingParams,
  StorefrontAddCartPackageParams,
  StorefrontAddCartProductParams,
  StorefrontCheckoutCartParams,
  StorefrontClearCartParams,
  StorefrontCreateCartParams,
  StorefrontCurrentCartParams,
  StorefrontGetCartParams,
  StorefrontGetCartOrderParams,
  StorefrontKeptCheckoutParams,
  StorefrontQuoteCartFutureDeliveriesParams,
  StorefrontQuoteCartParams,
  StorefrontRemoveCartItemParams,
  StorefrontReorderParams,
  StorefrontSelectCartShippingMethodParams,
  StorefrontSetCartFutureDeliveriesParams,
  StorefrontUpdateCartParams,
} from "../types/cart";
import type { CartCheckoutRequest, CartCheckoutTransport } from "../types/cartCheckout";
import type {
  CartConfirmation,
  CartLinkAcceptance,
  CartLinkPreview,
  CartReview,
  StorefrontAcceptCartContinuationParams,
  StorefrontAcceptCartLinkParams,
  StorefrontIssueCartChallengeParams,
  StorefrontPrecheckCartParams,
  StorefrontPreviewCartLinkParams,
  StorefrontProveCartCodeParams,
  StorefrontRequestCartLinkCodeParams,
  StorefrontReviewCartParams,
} from "../types/checkoutPolicy";
import type { LoadContentEntriesParams, LoadContentParams, LoadedContent, LoadedContentFor } from "../types/contentView";
import type { JoinFreePackageParams, JoinFreePackageResult } from "../types/packageJoin";
import type {
  FindStorefrontFormSubmissionsParams,
  FormAnswerInput,
  KeptFormSubmission,
  PendingFormSubmissionParams,
  RecoverFormSubmissionParams,
  RetainFormSubmissionParams,
  StorefrontFormSubmission,
  StorefrontFormSubmissionListItem,
  SubmitFormParams,
  SubmitFormRequest,
} from "../types/forms";
import type { CartSelectionContext } from "../types/cartSelection";
import type {
  FindStorefrontPackageItemPricesParams,
  FindStorefrontPackageItemsParams,
  FindStorefrontPackagesParams,
  GetStorefrontPackageItemByParentParams,
  PackageContext,
  PackageReadOptions,
  StorefrontPackageChoice,
  StorefrontPackageItem,
  StorefrontPackageItemDetails,
  StorefrontPackageItemPrice,
} from "../types/package";
import type {
  Category,
  StorefrontCollection,
  StorefrontEntry,
  Media,
  StorefrontFindCategoryChildrenParams,
  StorefrontFindEntriesParams,
  StorefrontFindMediaParams,
  StorefrontGetCategoryByKeyParams,
  StorefrontGetCategoryParams,
  StorefrontGetCollectionByKeyParams,
  StorefrontGetCollectionParams,
  StorefrontGetEntryParams,
  StorefrontGetEntryByKeyParams,
  StorefrontFindEntryBySlugParams,
  StorefrontEntryFileLinkParams,
  PrivateFileLink,
} from "../types/content";
import type {
  AddOwnContactParams,
  OwnContactParams,
  RemoveOwnContactParams,
  RemoveOwnLoginParams,
  StorefrontUser,
  UserCodeResult,
  UserMe,
  UserSessionIssued,
  UserSessionResult,
  UpdateUserMeParams,
  UpdateOwnContactParams,
  VerifyOwnContactParams,
} from "../types/user";
import type { LoginContact } from "../types/member";
import type { NetworkUserTenantKey } from "../types/networkUser";
import type { TrackUserActionParams } from "../types/userAction";
import type { ExperimentUseResponse, UseExperimentParams } from "../types/experiment";
import type {
  UserOrderFulfillment,
  FindUserOrderFulfillmentsParams,
  MinimumProgress,
  StorefrontGetMinimumProgressParams,
} from "../types/fulfillment";
import type {
  AnswerBookingByLinkParams,
  BookingAnswerResult,
  StorefrontAnswerOrderBookingItemParams,
  StorefrontOrder,
  StorefrontCancelOrderBookingItemParams,
  StorefrontDownloadOrderAssetParams,
  StorefrontFindOrderPaymentsParams,
  StorefrontFindOrdersParams,
  StorefrontFindOrderProductsParams,
  StorefrontFindOrdersPaymentsParams,
  OrderProduct,
  StorefrontGetOrderParams,
  StorefrontOrderInvoiceParams,
  StorefrontOrderPaymentParams,
  StorefrontRescheduleOrderBookingItemParams,
  StorefrontResumeOrderPaymentParams,
  StorefrontRetainedOrderTokenParams,
} from "../types/order";
import type {
  CheckoutPaymentAction,
  StorefrontPayment,
  StorefrontOrderPayments,
  StorefrontPaymentMethod,
  StorefrontPaymentMethodSetupStart,
  StorefrontCancelPaymentMethodSetupParams,
  StorefrontFindPaymentMethodsParams,
  StorefrontGetPaymentMethodParams,
  StorefrontRequestPaymentMethodSetupParams,
  StorefrontRevokePaymentMethodParams,
} from "../types/payment";
import type { GetStorefrontPromotionParams, StorefrontPromotion } from "../types/promotion";
import type { Invoice } from "../types/invoice";
import type {
  AvailabilityResponse,
  DigitalDownload,
  DownloadLibraryAssetParams,
  FindLibraryAssetsParams,
  FindLibraryParams,
  FindStorefrontBookingOfferingsByIdsParams,
  FindStorefrontBookingResourcesByIdsParams,
  FindStorefrontProductsByIdsParams,
  GetLibraryProductParams,
  GetStorefrontAvailabilityParams,
  GetStorefrontBookingOfferingParams,
  GetStorefrontBookingResourceParams,
  GetStorefrontBookingServiceByKeyParams,
  GetStorefrontBookingServiceParams,
  GetStorefrontProductByKeyParams,
  GetStorefrontProductParams,
  GetStorefrontProductVariantParams,
  LibraryAsset,
  LibraryItem,
  LibraryProduct,
  StorefrontBookingOffering,
  StorefrontBookingResource,
  StorefrontBookingService,
  StorefrontProduct,
  StorefrontProductVariant,
} from "../types/product";
import type { UserRental, FindUserRentalsParams, GetUserRentalParams } from "../types/rental";
import type {
  FindRentalReturnOptionsParams,
  OrderReturnOptions,
  RentalReturnUnitOption,
  StorefrontReturn,
  StorefrontReturnDetail,
  StorefrontCreateReturnParams,
  StorefrontFindReturnsParams,
  StorefrontGetOrderReturnOptionsParams,
  StorefrontGetReturnParams,
} from "../types/return";
import type {
  FindStorefrontLocationsParams,
  FindStorefrontMarketsParams,
  StorefrontGetLocationParams,
  StorefrontGetMarketByKeyParams,
  StorefrontGetMarketParams,
  StorefrontLocation,
  StorefrontMarket,
  StorefrontSetup,
} from "../types/storefront";
import { cartScopeKey, createCartSelection } from "../services/cartSelection";
import {
  cartCheckoutPresentationChanged,
  checkoutCart,
  checkoutCartWithAppIds,
  pendingCartCheckout,
  recoverCartCheckout,
  retainCartCheckout,
  withCartMutation,
} from "../services/cartCheckout";
import { loadContent, loadContentEntries, type ContentReads } from "../services/contentLoad";
import { runDurableCreate } from "../services/durableCreate";
import { pendingFormSubmission, recoverFormSubmission, retainFormSubmission } from "../services/keptFormSubmission";
import { joinFreePackage, type FreeJoinDeps } from "../services/freeJoin";
import {
  cartOffersQuery,
  cartTokenOptions,
  storefrontCartBooking,
  storefrontCartPackage,
  storefrontCartProduct,
  storefrontCartUpdateBody,
} from "../utils/cartInputs";
import { ArkyError } from "../types/apiError";
import { buildFormAnswers } from "../utils/formAnswers";
import { requireId } from "../utils/ids";
import { createStorefrontCompanyApi } from "./company";
import { createStorefrontFormsApi } from "./forms";
import { createStorefrontPackageApi } from "./packageMember";
import { createStorefrontPaymentMethodApi } from "./paymentMethod";
import { afterLoginRemoved } from "../services/storefrontSessions";
import { segment, storefrontBase } from "./paths";
import { createCountryApi } from "./location";

export type UserSessionUpdater = (
  updater: (previous: UserSessionResult | null) => UserSessionResult | null,
) => void;

export interface StorefrontSessionUpdaters {
  acting: UserSessionUpdater;
  own: UserSessionUpdater;
  ownIdentityId(): string | null;
}

export interface StorefrontLifecycle {
  ensureVisitorSession(): Promise<void>;
  hasSession(): boolean;
  getSetup(options?: RequestOptions): Promise<StorefrontSetup>;
}

export interface IdentifyUserParams {
  identity_id: string;
  session_id: string;
}

export interface RequestUserCodeRequest {
  id: string;
  contact: LoginContact;
}

export type RequestUserCodeParams = Omit<RequestUserCodeRequest, "id"> & { id?: string };

export interface VerifyUserCodeParams {
  code: string;
  email?: string;
  number?: string;
}

export type StorefrontCheckoutCartRequest = Omit<StorefrontCheckoutCartParams, "order_id" | "order_token"> & {
  order_id?: string;
  order_token?: string;
};

export interface OrderFromLinkParams {
  id: string;
  url: string;
}

export interface OrderFromLink {
  order: StorefrontOrder;
  url: string;
  order_token: string | null;
}

export interface RefreshUserSessionParams { session_id: string }

export const COMMON_USER_ACTION_KEYS = [
  "product.view",
  "booking_service.view",
  "booking_resource.view",
  "checkout.started",
  "signin",
  "signup",
  "verified.email",
  "search",
  "share",
  "wishlist.added",
] as const;

export type CommonUserActionKey = (typeof COMMON_USER_ACTION_KEYS)[number];

const mediaIdsPerRead = 100;

function sessionChanged(): ArkyError {
  return Object.assign(new ArkyError("session_changed", "The user session changed while this request was pending"), {
    statusCode: 401,
  });
}

function submissionDraft(params: SubmitFormParams | RetainFormSubmissionParams): {
  form_id: string;
  questions_updated_at: SubmitFormRequest["questions_updated_at"];
  language: string;
  answers: FormAnswerInput[];
} {
  if ("form" in params) {
    return {
      form_id: params.form.id,
      questions_updated_at: params.form.questions_updated_at,
      language: params.language,
      answers: buildFormAnswers(params.form, params.values),
    };
  }
  return {
    form_id: params.form_id,
    questions_updated_at: params.questions_updated_at,
    language: params.language,
    answers: params.answers,
  };
}

function packageContextQuery(params: PackageContext) {
  return {
    package_id: params.package_id,
    company_id: params.company_id,
    company_location_id: params.company_location_id,
  };
}

function packageQuery(params: PackageReadOptions) {
  return { ...packageContextQuery(params), include_price: params.include_price };
}

export const createStorefrontApi = (
  apiConfig: StorefrontApiConfig,
  sessions: StorefrontSessionUpdaters,
  lifecycle: StorefrontLifecycle,
  cartSelectionContext: CartSelectionContext,
  flows: StorefrontFlowContext,
) => {
  const { httpClient, ownHttpClient } = apiConfig;
  const checkoutScope = `storefront:${apiConfig.apiUrl}:${apiConfig.tenantId}:${apiConfig.salesChannelId}`;
  const cartPath = (id: string) => `${storefrontBase}/carts/${segment(id)}`;
  const keptCheckoutScopes = (): readonly string[] => {
    const identityId = cartSelectionContext.identityId();
    if (!identityId) throw new ArkyError("no_session", "A cart change or a kept checkout needs the user session first");
    const signedInFrom = cartSelection.signedInFrom(identityId);
    const own = `${checkoutScope}:${identityId}`;
    return signedInFrom === null ? [own] : [own, `${checkoutScope}:${signedInFrom}`];
  };
  const cartSelection = createCartSelection(cartSelectionContext, keptCheckoutScopes, {
    get: (params, options) => httpClient.get<StorefrontCart>(cartPath(params.id), cartTokenOptions(options, params.token)),
    create: (params, options) =>
      httpClient.post<StorefrontCreatedCart>(
        `${storefrontBase}/carts`,
        {
          id: params.id,
          buyer: params.buyer,
          package_id: params.package_id,
          market_id: params.market_id,
          ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
        },
        cartTokenOptions(options, null),
      ),
    reorder: (params, options) =>
      httpClient.post<StorefrontReorderedCart>(
        `${storefrontBase}/carts/reorder`,
        {
          id: params.id,
          order_id: params.order_id,
          buyer: params.buyer,
          package_id: params.package_id,
          market_id: params.market_id,
          ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
        },
        cartTokenOptions(options, null),
      ),
  });
  const cartToken = (target: { id: string; token?: string | null }) => target.token ?? cartSelection.token(target.id);
  const cartMutation = <T>(target: { id: string; token?: string | null }, path: string, body: () => object, options?: RequestOptions) =>
    withCartMutation(keptCheckoutScopes(), { type: "cart", cart_id: target.id }, () =>
      httpClient.post<T>(`${cartPath(target.id)}/${path}`, body(), cartTokenOptions(options, cartToken(target))),
    );
  const keptSlot = (scope: StorefrontCurrentCartParams | undefined) => {
    if (scope === undefined) return null;
    requireId(scope.package_id, "package");
    return cartScopeKey(scope, cartSelectionContext.market());
  };
  const checkoutTransport: CartCheckoutTransport<CartCheckoutRequest> = {
    async post(request, options) {
      await lifecycle.ensureVisitorSession();
      return httpClient.post<StorefrontCheckoutAcceptance>(
        `${storefrontBase}/carts/accept`,
        request,
        cartTokenOptions(options, cartSelection.token(request.cart_id)),
      );
    },
    async getOrder(id, options) {
      await lifecycle.ensureVisitorSession();
      return httpClient.get<StorefrontOrder>(`${storefrontBase}/orders/${segment(id)}`, orderTokenOptions(options));
    },
  };
  const paymentMethods = createStorefrontPaymentMethodApi(httpClient);
  const forms = createStorefrontFormsApi(httpClient);
  const packages = createStorefrontPackageApi(httpClient, lifecycle.ensureVisitorSession);
  const orderPath = (id: string) => `${storefrontBase}/orders/${segment(id)}`;

  const media = {
    async find(params: StorefrontFindMediaParams, options?: RequestOptions): Promise<Media[]> {
      const items: Media[] = [];
      for (let start = 0; start < params.ids.length; start += mediaIdsPerRead) {
        const ids = params.ids.slice(start, start + mediaIdsPerRead);
        const found = await httpClient.get<Media[]>(`${storefrontBase}/media`, { ...options, params: { ids } });
        if (!Array.isArray(found)) throw new ArkyError("answer_mismatch", "The media read did not answer a list");
        for (const item of found) {
          if (!ids.includes(item.id)) throw new ArkyError("answer_mismatch", "The media read answered a file it was not asked for");
          items.push(item);
        }
      }
      return items;
    },
  };

  const collection = {
    get(params: StorefrontGetCollectionParams, options?: RequestOptions): Promise<StorefrontCollection> {
      return httpClient.get<StorefrontCollection>(`${storefrontBase}/collections/${segment(params.id)}`, options);
    },
    getByKey(params: StorefrontGetCollectionByKeyParams, options?: RequestOptions): Promise<StorefrontCollection> {
      return httpClient.get<StorefrontCollection>(`${storefrontBase}/collections/by-key/${segment(params.key)}`, options);
    },
  };

  const entry = {
    find(params: StorefrontFindEntriesParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontEntry>> {
      return httpClient.get<PaginatedResponse<StorefrontEntry>>(`${storefrontBase}/entries`, { ...options, params });
    },
    get(params: StorefrontGetEntryParams, options?: RequestOptions): Promise<StorefrontEntry> {
      return httpClient.get<StorefrontEntry>(`${storefrontBase}/entries/${segment(params.id)}`, options);
    },
    getByKey(params: StorefrontGetEntryByKeyParams, options?: RequestOptions): Promise<StorefrontEntry> {
      return httpClient.get<StorefrontEntry>(`${storefrontBase}/entries/by-key/${segment(params.key)}`, {
        ...options,
        params: { collection_id: requireId(params.collection_id, "collection") },
      });
    },
    getBySlug(params: StorefrontFindEntryBySlugParams, options?: RequestOptions): Promise<StorefrontEntry> {
      return httpClient.get<StorefrontEntry>(`${storefrontBase}/entries/by-slug/${segment(params.slug)}`, {
        ...options,
        params: { collection_id: requireId(params.collection_id, "collection") },
      });
    },
    fileLink(params: StorefrontEntryFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return httpClient.get<PrivateFileLink>(
        `${storefrontBase}/entries/${segment(params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },
  };

  const contentReads: ContentReads = {
    getCollection: (params, options) => ("id" in params ? collection.get(params, options) : collection.getByKey(params, options)),
    getEntry: (params, options) => entry.get(params, options),
    getEntryByKey: (params, options) => entry.getByKey(params, options),
    getEntryBySlug: (params, options) => entry.getBySlug(params, options),
    findEntries: (params, options) => entry.find(params, options),
    findMedia: (params, options) => media.find(params, options),
  };

  const packageItems = {
    find(params: FindStorefrontPackageItemsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontPackageItem>> {
      return httpClient.get<PaginatedResponse<StorefrontPackageItem>>(`${storefrontBase}/package-items`, {
        ...options,
        params: { ...packageQuery(params), selection: params.selection, limit: params.limit, cursor: params.cursor },
      });
    },

    getByParent(params: GetStorefrontPackageItemByParentParams, options?: RequestOptions): Promise<StorefrontPackageItemDetails> {
      return httpClient.get<StorefrontPackageItemDetails>(`${storefrontBase}/package-items/by-parent`, {
        ...options,
        params: { ...packageContextQuery(params), item: params.item },
      });
    },

    findPrices(params: FindStorefrontPackageItemPricesParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontPackageItemPrice>> {
      return httpClient.get<PaginatedResponse<StorefrontPackageItemPrice>>(`${storefrontBase}/package-items/${segment(params.package_item_id)}/prices`, {
        ...options,
        params: { ...packageQuery(params), limit: params.limit, cursor: params.cursor },
      });
    },
  };

  const freeJoin: FreeJoinDeps = {
    verifiedContact: flows.verifiedContact,
    confirmedEmail: flows.confirmedEmail,
    pendingKey: flows.pendingKey,
    appId: flows.appId,
    appOrderToken: flows.appOrderToken,
    retainToken: (orderId, token) => retainOrderToken(checkoutScope, orderId, token),
    marketId: cartSelectionContext.marketId,
    getPackage: (params, options) =>
      "id" in params ? packages.package.get(params, options) : packages.package.getByKey(params, options),
    findPrices: (params, options) => packageItems.findPrices(params, options),
    async createCart(params, options) {
      requireId(params.id, "cart");
      const slot = cartScopeKey({ buyer: params.buyer, package_id: params.package_id }, cartSelectionContext.market());
      return withCartMutation(keptCheckoutScopes(), { type: "new_cart", slot }, () =>
        httpClient.post<StorefrontCreatedCart>(
          `${storefrontBase}/carts`,
          {
            id: params.id,
            buyer: params.buyer,
            package_id: params.package_id,
            market_id: params.market_id,
            ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
          },
          cartTokenOptions(options, null),
        ),
      );
    },
    addPackageLine: (params, options) =>
      cartMutation<StorefrontCart>(
        params,
        "package-items",
        () => ({ expected_updated_at: params.expected_updated_at, package: storefrontCartPackage(params.package) }),
        options,
      ),
    quote: (params, options) => httpClient.post<StorefrontCartQuote>(`${cartPath(params.id)}/quote`, {}, cartTokenOptions(options, cartToken(params))),
    accept: (request, options) => checkoutTransport.post(request, options),
    getOrder: (id, orderToken, options) => httpClient.get<StorefrontOrder>(orderPath(id), orderTokenOptions({ ...options, order_token: orderToken })),
  };

  async function submitForm(params: SubmitFormParams, options?: RequestOptions): Promise<StorefrontFormSubmission> {
    const draft = submissionDraft(params);
    const request = (id: string): SubmitFormRequest => ({
      ...draft,
      id,
    });
    if (params.id !== undefined) {
      requireId(params.id, "form submission");
      await lifecycle.ensureVisitorSession();
      return forms.submit(request(params.id), options);
    }
    await lifecycle.ensureVisitorSession();
    return runDurableCreate({
      key: flows.pendingKey("form-submission", draft.form_id),
      label: "form submission",
      input: draft,
      appId: () => flows.appId("form submission"),
      send: (submissionId) => forms.submit(request(submissionId), options),
      confirms: (submission, submissionId) => submission.id === submissionId && submission.form_id === draft.form_id,
    });
  }

  const keptFormKey = (formId: string) => flows.pendingKey("kept-form-submission", formId);

  async function retainSubmission(params: RetainFormSubmissionParams): Promise<KeptFormSubmission> {
    if (params.id !== undefined) requireId(params.id, "form submission");
    const draft = submissionDraft(params);
    await lifecycle.ensureVisitorSession();
    return retainFormSubmission(
      keptFormKey(draft.form_id),
      { ...draft, ...(params.id !== undefined ? { id: params.id } : {}) },
      () => flows.appId("form submission"),
    );
  }

  async function pendingSubmission(params: PendingFormSubmissionParams): Promise<KeptFormSubmission | null> {
    await lifecycle.ensureVisitorSession();
    return pendingFormSubmission(keptFormKey(params.form_id));
  }

  async function recoverSubmission(
    params: RecoverFormSubmissionParams,
    options?: RequestOptions,
  ): Promise<StorefrontFormSubmission | null> {
    await lifecycle.ensureVisitorSession();
    return recoverFormSubmission(
      keptFormKey(params.form_id),
      (kept, sendOptions) =>
        forms.submit(
          kept,
          sendOptions,
        ),
      options,
    );
  }

  async function orderFromLink(params: OrderFromLinkParams, options?: RequestOptions): Promise<OrderFromLink> {
    requireId(params.id, "order");
    if (typeof globalThis.localStorage === "undefined") {
      throw new TypeError("order.fromLink keeps the order token in localStorage; call it in the browser");
    }
    const link = new URL(params.url);
    const fragment = new URLSearchParams(link.hash.slice(1));
    const tokens = fragment.getAll("order_token");
    await lifecycle.ensureVisitorSession();
    if (tokens.length > 0) {
      const [token] = tokens;
      if (tokens.length !== 1 || !isOrderToken(token)) throw new ArkyError("invalid_link", "The order link carries an invalid order token");
      const order = await httpClient.get<StorefrontOrder>(orderPath(params.id), orderTokenOptions({ ...options, order_token: token }));
      if (order.id !== params.id) throw new ArkyError("answer_mismatch", "The order link opened another order");
      replaceOrderToken(checkoutScope, params.id, token);
      fragment.delete("order_token");
      const rest = fragment.toString();
      link.hash = rest ? `#${rest}` : "";
      return { order, url: link.toString(), order_token: token };
    }
    const retained = readOrderToken(checkoutScope, params.id);
    const order = await httpClient.get<StorefrontOrder>(
      orderPath(params.id),
      orderTokenOptions(retained ? { ...options, order_token: retained } : options),
    );
    if (order.id !== params.id) throw new ArkyError("answer_mismatch", "The order read answered another order");
    return { order, url: link.toString(), order_token: retained };
  }

  function persistIssuedSession<T extends UserSessionResult>(result: T): T {
    sessions.own(() => ({ user: result.user, session: result.session }));
    return result;
  }

  function persistUserRead(result: UserMe): UserMe {
    if (result.session.identity_id !== result.user.id ||
        result.session.tenant_id !== result.user.tenant_id) {
      throw new ArkyError("answer_mismatch", "The user answer does not match its user session");
    }
    sessions.acting((previous) => {
      if (!previous || previous.session.id !== result.session.id ||
          previous.session.identity_id !== result.session.identity_id ||
          previous.user.id !== result.user.id ||
          previous.user.tenant_id !== result.user.tenant_id) {
        return previous;
      }
      return { ...previous, user: result.user };
    });
    return result;
  }

  return {
    user: {
      async identify(params: IdentifyUserParams, options?: RequestOptions): Promise<UserSessionResult> {
        requireId(params.identity_id, "user");
        requireId(params.session_id, "user session");
        const sentWith = apiConfig.authStorage.getTokens()?.access_token ?? null;
        const result = await ownHttpClient.post<UserSessionResult>(
          `${storefrontBase}/user/identify`,
          { identity_id: params.identity_id, session_id: params.session_id },
          options,
        );
        const current = apiConfig.authStorage.getTokens()?.access_token ?? null;
        if (current !== null && current !== sentWith) throw sessionChanged();
        return persistIssuedSession(result);
      },

      async requestCode(params: RequestUserCodeRequest, options?: RequestOptions): Promise<UserCodeResult> {
        requireId(params.id, "sign-in email");
        const result = await ownHttpClient.post<UserCodeResult>(
          `${storefrontBase}/user/request-code`,
          { id: params.id, contact: params.contact },
          options,
        );
        sessions.own((previous) => {
          if (
            !previous ||
            previous.session.id !== result.session.id ||
            previous.session.identity_id !== result.session.identity_id
          ) {
            throw new ArkyError("answer_mismatch", "The code answer does not match the active user session");
          }
          return { ...previous, user: result.user };
        });
        return result;
      },

      async verifyContact(params: VerifyOwnContactParams, options?: RequestOptions): Promise<UserMe> {
        const result = await httpClient.post<UserMe>(
          `${storefrontBase}/user/me/contacts/verify`,
          { address: params.address, code: params.code },
          options,
        );
        sessions.acting((previous) => {
          if (!previous || previous.session.id !== result.session.id ||
              previous.session.identity_id !== result.session.identity_id ||
              previous.user.id !== result.user.id ||
              previous.user.tenant_id !== result.user.tenant_id ||
              result.session.tenant_id !== result.user.tenant_id) {
            throw new ArkyError("answer_mismatch", "The contact answer does not match the active user session");
          }
          if (result.session.status.type !== "active") return null;
          return { ...previous, user: result.user };
        });
        return result;
      },

      async addContact(params: AddOwnContactParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(
          await httpClient.post<UserMe>(
            `${storefrontBase}/user/me/contacts`,
            { expected_updated_at: params.expected_updated_at, contact: params.contact, sms: params.sms ?? null },
            options,
          ),
        );
      },

      async updateContact(params: UpdateOwnContactParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(await httpClient.patch<UserMe>(`${storefrontBase}/user/me/contacts`, params, options));
      },

      async removeContact(params: RemoveOwnContactParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(
          await httpClient.post<UserMe>(
            `${storefrontBase}/user/me/contacts/remove`,
            { expected_updated_at: params.expected_updated_at, address: params.address },
            options,
          ),
        );
      },

      async removeLogin(params: RemoveOwnLoginParams, options?: RequestOptions): Promise<RemovedResponse> {
        const result = await httpClient.delete<RemovedResponse>(`${storefrontBase}/user/me/logins`, options, {
          login: params.login,
        });
        if (result.removed) sessions.acting((previous) => (previous ? afterLoginRemoved(previous, params.login) : previous));
        return result;
      },

      async verify(params: VerifyUserCodeParams & { session_id: string }, options?: RequestOptions): Promise<UserSessionResult> {
        if (params.email !== undefined && params.number !== undefined) {
          throw new TypeError("A code check names an email or a number, not both");
        }
        const signedInFrom = sessions.ownIdentityId();
        const sessionId = requireId(params.session_id, "user session");
        const result = await ownHttpClient.post<UserSessionResult>(
          `${storefrontBase}/user/verify`,
          params.email !== undefined
            ? { session_id: sessionId, code: params.code, email: params.email }
            : params.number !== undefined
              ? { session_id: sessionId, code: params.code, number: params.number }
              : { session_id: sessionId, code: params.code },
          options,
        );
        persistIssuedSession(result);
        cartSelection.signedIn(signedInFrom, result.user.id);
        return result;
      },

      useTenantKey(key: NetworkUserTenantKey): UserSessionResult {
        if (key.session.type !== "network_user_tenant_key") {
          throw new TypeError("A tenant key comes from the network user sign-in's openKey or acceptInvite");
        }
        if (key.user.tenant_id !== apiConfig.tenantId || key.session.identity_id !== key.user.id) {
          throw new ArkyError("answer_mismatch", "The tenant key names another tenant or another user");
        }
        const signedInFrom = sessions.ownIdentityId();
        persistIssuedSession(key);
        cartSelection.signedIn(signedInFrom, key.user.id);
        return { user: key.user, session: key.session };
      },

      async refresh(params: RefreshUserSessionParams, options?: RequestOptions): Promise<UserSessionResult> {
        const refreshToken = apiConfig.authStorage.getTokens()?.refresh_token;
        if (!refreshToken) throw new ArkyError("no_session", "Only a tenant sign-in by email or phone has a refresh token");
        const result = await apiConfig.publicHttpClient.post<UserSessionResult>(
          `${storefrontBase}/user/refresh`,
          { session_id: requireId(params.session_id, "user session"), refresh_token: refreshToken },
          options,
        );
        if (apiConfig.authStorage.getTokens()?.refresh_token !== refreshToken) throw sessionChanged();
        return persistIssuedSession(result);
      },

      async logout(options?: RequestOptions): Promise<void> {
        try {
          await ownHttpClient.post<void>(`${storefrontBase}/user/logout`, undefined, options);
        } finally {
          sessions.own(() => null);
        }
      },

      async getMe(options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(await httpClient.get<UserMe>(`${storefrontBase}/user/me`, options));
      },

      async updateMe(params: UpdateUserMeParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(await httpClient.patch<UserMe>(`${storefrontBase}/user/me`, params, options));
      },

      async resubscribe(params: OwnContactParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(
          await httpClient.post<UserMe>(
            `${storefrontBase}/user/me/contacts/resubscribe`,
            { address: params.address },
            options,
          ),
        );
      },

      async unsubscribe(params: OwnContactParams, options?: RequestOptions): Promise<UserMe> {
        return persistUserRead(
          await httpClient.post<UserMe>(
            `${storefrontBase}/user/me/contacts/unsubscribe`,
            { address: params.address },
            options,
          ),
        );
      },
    },

    tenant: {
      country: createCountryApi({ httpClient }),
      location: {
        find(params: FindStorefrontLocationsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<StorefrontLocation>> {
          return httpClient.get<PaginatedResponse<StorefrontLocation>>(`${storefrontBase}/locations`, { ...options, params });
        },
        get(params: StorefrontGetLocationParams, options?: RequestOptions): Promise<StorefrontLocation> {
          return httpClient.get<StorefrontLocation>(`${storefrontBase}/locations/${segment(params.id)}`, options);
        },
      },
      market: {
        find(params: FindStorefrontMarketsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<StorefrontMarket>> {
          return httpClient.get<PaginatedResponse<StorefrontMarket>>(`${storefrontBase}/markets`, { ...options, params });
        },
        get(params: StorefrontGetMarketParams, options?: RequestOptions): Promise<StorefrontMarket> {
          return httpClient.get<StorefrontMarket>(`${storefrontBase}/markets/${segment(params.id)}`, options);
        },
        getByKey(params: StorefrontGetMarketByKeyParams, options?: RequestOptions): Promise<StorefrontMarket> {
          return httpClient.get<StorefrontMarket>(`${storefrontBase}/markets/by-key/${segment(params.key)}`, options);
        },
      },
    },

    media,

    content: {
      collection,
      entry,
      async load<P extends LoadContentParams>(params: P, options?: RequestOptions): Promise<LoadedContentFor<P>> {
        const loaded = await loadContent(contentReads, params, flows.locale(options), options);
        return loaded as LoadedContentFor<P>;
      },
      loadEntries(params: LoadContentEntriesParams, options?: RequestOptions): Promise<PaginatedResponse<LoadedContent<StorefrontEntry>>> {
        return loadContentEntries(contentReads, params, flows.locale(options), options);
      },
    },

    category: {
      get(params: StorefrontGetCategoryParams, options?: RequestOptions): Promise<Category> {
        const identifier = "id" in params ? params.id : params.slug;
        if (!identifier) throw new TypeError("A category read needs its id or its slug; a key is read with getByKey");
        return httpClient.get<Category>(`${storefrontBase}/categories/${segment(identifier)}`, {
          ...options,
          params: { type: params.type },
        });
      },
      getByKey(params: StorefrontGetCategoryByKeyParams, options?: RequestOptions): Promise<Category> {
        return httpClient.get<Category>(`${storefrontBase}/categories/by-key/${segment(params.key)}`, {
          ...options,
          params: { type: params.type },
        });
      },
      findChildren(params: StorefrontFindCategoryChildrenParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
        const { id, ...query } = params;
        return httpClient.get<PaginatedResponse<Category>>(`${storefrontBase}/categories/${segment(id)}/children`, {
          ...options,
          params: query,
        });
      },
    },

    forms: {
      get: forms.get,
      getByKey: forms.getByKey,
      submit: submitForm,
      async findSubmissions(
        params: FindStorefrontFormSubmissionsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontFormSubmissionListItem>> {
        await lifecycle.ensureVisitorSession();
        return httpClient.get<PaginatedResponse<StorefrontFormSubmissionListItem>>(`${storefrontBase}/form-submissions`, {
          ...options,
          params,
        });
      },
      retainSubmission,
      pendingSubmission,
      recoverSubmission,
    },

    eshop: {
      package: {
        find(params: FindStorefrontPackagesParams = {}, options?: RequestOptions): Promise<StorefrontPackageChoice[]> {
          return httpClient.get<StorefrontPackageChoice[]>(`${storefrontBase}/packages`, { ...options, params });
        },
        ...packages.package,
        joinFree(params: JoinFreePackageParams, options?: RequestOptions): Promise<JoinFreePackageResult> {
          return joinFreePackage(freeJoin, params, options);
        },
      },

      packageItem: packageItems,

      product: {
        get(params: GetStorefrontProductParams, options?: RequestOptions): Promise<StorefrontProduct> {
          const identifier = "id" in params ? params.id : params.slug;
          if (!identifier) throw new TypeError("A product read needs its id or its slug; a key is read with getByKey");
          return httpClient.get<StorefrontProduct>(`${storefrontBase}/products/${segment(identifier)}`, {
            ...options,
            params: packageContextQuery(params),
          });
        },
        getByKey(params: GetStorefrontProductByKeyParams, options?: RequestOptions): Promise<StorefrontProduct> {
          return httpClient.get<StorefrontProduct>(`${storefrontBase}/products/by-key/${segment(params.key)}`, {
            ...options,
            params: packageContextQuery(params),
          });
        },
        findByIds(params: FindStorefrontProductsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontProduct>> {
          return httpClient.get<PaginatedResponse<StorefrontProduct>>(`${storefrontBase}/products`, {
            ...options,
            params: { ids: params.ids, ...packageContextQuery(params) },
          });
        },
      },

      productVariant: {
        get(params: GetStorefrontProductVariantParams, options?: RequestOptions): Promise<StorefrontProductVariant> {
          return httpClient.get<StorefrontProductVariant>(
            `${storefrontBase}/products/${segment(params.product_id)}/variants/${segment(params.id)}`,
            { ...options, params: packageQuery(params) },
          );
        },
      },

      bookingService: {
        get(params: GetStorefrontBookingServiceParams, options?: RequestOptions): Promise<StorefrontBookingService> {
          const identifier = "id" in params ? params.id : params.slug;
          if (!identifier) throw new TypeError("A booking service read needs its id or its slug; a key is read with getByKey");
          return httpClient.get<StorefrontBookingService>(`${storefrontBase}/booking-services/${segment(identifier)}`, {
            ...options,
            params: packageContextQuery(params),
          });
        },
        getByKey(params: GetStorefrontBookingServiceByKeyParams, options?: RequestOptions): Promise<StorefrontBookingService> {
          return httpClient.get<StorefrontBookingService>(`${storefrontBase}/booking-services/by-key/${segment(params.key)}`, {
            ...options,
            params: packageContextQuery(params),
          });
        },
        getAvailability(params: GetStorefrontAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
          return httpClient.get<AvailabilityResponse>(`${storefrontBase}/booking-services/availability`, {
            ...options,
            params: {
              ...packageContextQuery(params),
              booking_service_id: params.booking_service_id,
              tenant_location_id: params.tenant_location_id,
              booking_resource_id: params.booking_resource_id,
              from: params.from,
              to: params.to,
              limit: params.limit,
              cursor: params.cursor,
            },
          });
        },
      },

      promotion: {
        get(params: GetStorefrontPromotionParams, options?: RequestOptions): Promise<StorefrontPromotion> {
          return httpClient.get<StorefrontPromotion>(`${storefrontBase}/promotions/${segment(params.id)}`, options);
        },
      },

      bookingOffering: {
        get(params: GetStorefrontBookingOfferingParams, options?: RequestOptions): Promise<StorefrontBookingOffering> {
          return httpClient.get<StorefrontBookingOffering>(`${storefrontBase}/booking-offerings/${segment(params.id)}`, {
            ...options,
            params: packageQuery(params),
          });
        },
        findByIds(params: FindStorefrontBookingOfferingsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontBookingOffering>> {
          return httpClient.get<PaginatedResponse<StorefrontBookingOffering>>(`${storefrontBase}/booking-offerings`, {
            ...options,
            params: { ids: params.ids, ...packageQuery(params) },
          });
        },
      },

      bookingResource: {
        get(params: GetStorefrontBookingResourceParams, options?: RequestOptions): Promise<StorefrontBookingResource> {
          return httpClient.get<StorefrontBookingResource>(`${storefrontBase}/booking-resources/${segment(params.id)}`, {
            ...options,
            params: { ...packageContextQuery(params), offering_id: params.offering_id },
          });
        },
        findByIds(params: FindStorefrontBookingResourcesByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontBookingResource>> {
          return httpClient.get<PaginatedResponse<StorefrontBookingResource>>(`${storefrontBase}/booking-resources`, {
            ...options,
            params: { ids: params.ids, offering_id: params.offering_id, ...packageContextQuery(params) },
          });
        },
      },

      cart: {
        async create(params: StorefrontCreateCartParams, options?: RequestOptions): Promise<StorefrontCreatedCart> {
          await lifecycle.ensureVisitorSession();
          return cartSelection.create(params, options);
        },

        async getCurrent(params: StorefrontCurrentCartParams, options?: RequestOptions): Promise<StorefrontCart | null> {
          requireId(params?.package_id, "package");
          if (!lifecycle.hasSession()) return null;
          return cartSelection.current(params, options);
        },

        forget(params: StorefrontCurrentCartParams): void {
          cartSelection.forget(params);
        },

        async get(params: StorefrontGetCartParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontCart>(cartPath(params.id), cartTokenOptions(options, cartToken(params)));
        },

        async getOrder(params: StorefrontGetCartOrderParams, options?: RequestOptions): Promise<StorefrontOrder | null> {
          requireId(params.id, "cart");
          if ("token" in params) throw new TypeError("A Cart-to-Order read uses current buyer authorization");
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontOrder | null>(`${cartPath(params.id)}/order`, cartTokenOptions(options, null));
        },

        async findOffers(params: FindStorefrontCartOffersParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontCart>> {
          const query = cartOffersQuery(params);
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<StorefrontCart>>(`${storefrontBase}/carts/offers`, { ...cartTokenOptions(options, null), params: query });
        },

        async reorder(params: StorefrontReorderParams, options?: RequestOptions): Promise<StorefrontReorderedCart> {
          requireId(params.id, "cart");
          requireId(params.package_id, "package");
          await lifecycle.ensureVisitorSession();
          return cartSelection.reorder(params, options);
        },

        async update(params: StorefrontUpdateCartParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return withCartMutation(keptCheckoutScopes(), { type: "cart", cart_id: params.id }, () =>
            httpClient.put<StorefrontCart>(cartPath(params.id), storefrontCartUpdateBody(params), cartTokenOptions(options, cartToken(params))),
          );
        },

        async addProduct(params: StorefrontAddCartProductParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(
            params,
            "product-items",
            () => ({ expected_updated_at: params.expected_updated_at, product: storefrontCartProduct(params.product) }),
            options,
          );
        },

        async addBooking(params: StorefrontAddCartBookingParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(
            params,
            "booking-items",
            () => ({ expected_updated_at: params.expected_updated_at, booking: storefrontCartBooking(params.booking) }),
            options,
          );
        },

        async addPackage(params: StorefrontAddCartPackageParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(
            params,
            "package-items",
            () => ({
              expected_updated_at: params.expected_updated_at,
              package: storefrontCartPackage(params.package),
            }),
            options,
          );
        },

        async removeItem(params: StorefrontRemoveCartItemParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(
            params,
            "items/remove",
            () => ({ expected_updated_at: params.expected_updated_at, line_item_id: params.line_item_id }),
            options,
          );
        },

        async clear(params: StorefrontClearCartParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(params, "clear", () => ({ expected_updated_at: params.expected_updated_at }), options);
        },

        async selectShippingMethod(params: StorefrontSelectCartShippingMethodParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return cartMutation<StorefrontCart>(
            params,
            "shipping-method",
            () => ({ expected_updated_at: params.expected_updated_at, shipping_method_id: params.shipping_method_id }),
            options,
          );
        },

        async setFutureDeliveries(params: StorefrontSetCartFutureDeliveriesParams, options?: RequestOptions): Promise<StorefrontCart> {
          await lifecycle.ensureVisitorSession();
          return withCartMutation(keptCheckoutScopes(), { type: "cart", cart_id: params.id }, () =>
            httpClient.put<StorefrontCart>(
              `${cartPath(params.id)}/future-deliveries`,
              { expected_updated_at: params.expected_updated_at, packages: params.packages },
              cartTokenOptions(options, cartToken(params)),
            ),
          );
        },

        async quoteFutureDeliveries(
          params: StorefrontQuoteCartFutureDeliveriesParams,
          options?: RequestOptions,
        ): Promise<PackageDeliveryOffers[]> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<PackageDeliveryOffers[]>(
            `${cartPath(params.id)}/future-delivery-quote`,
            { packages: params.packages },
            cartTokenOptions(options, cartToken(params)),
          );
        },

        async quote(params: StorefrontQuoteCartParams, options?: RequestOptions): Promise<StorefrontCartQuote> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<StorefrontCartQuote>(`${cartPath(params.id)}/quote`, params.contact_email !== undefined ? { contact_email: params.contact_email } : {}, cartTokenOptions(options, cartToken(params)));
        },

        async checkout(params: StorefrontCheckoutCartRequest, options?: RequestOptions): Promise<StorefrontCheckoutAcceptance> {
          const { token: _token, scope, order_id, order_token, ...draft } = params;
          if (order_id !== undefined && order_token !== undefined) {
            return checkoutCart({ ...draft, order_id, order_token }, checkoutTransport, options);
          }
          if (order_id !== undefined || order_token !== undefined) {
            throw new TypeError("A checkout names both its order_id and order_token, or neither so the app's factories pick them");
          }
          const slot = keptSlot(scope);
          await lifecycle.ensureVisitorSession();
          return checkoutCartWithAppIds(keptCheckoutScopes(), checkoutScope, slot, draft, flows, checkoutTransport, options);
        },

        async retainCheckout(params: StorefrontCheckoutCartParams): Promise<CartCheckoutRequest> {
          const { token: _token, scope, ...request } = params;
          const slot = keptSlot(scope);
          await lifecycle.ensureVisitorSession();
          return retainCartCheckout(keptCheckoutScopes(), checkoutScope, slot, request);
        },

        async pendingCheckout(params: StorefrontKeptCheckoutParams = {}): Promise<CartCheckoutRequest | null> {
          const slot = keptSlot(params.scope);
          if (!lifecycle.hasSession()) return null;
          return pendingCartCheckout(keptCheckoutScopes(), slot);
        },

        async recoverCheckout(params: StorefrontKeptCheckoutParams = {}, options?: RequestOptions): Promise<StorefrontCheckoutAcceptance | null> {
          const slot = keptSlot(params.scope);
          if (!lifecycle.hasSession()) return null;
          return recoverCartCheckout(keptCheckoutScopes(), slot, checkoutTransport, options);
        },

        async precheck(params: StorefrontPrecheckCartParams, options?: RequestOptions): Promise<CartConfirmation> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CartConfirmation>(
            `${cartPath(params.id)}/confirmation/precheck`,
            { phone: params.phone, email: params.email },
            cartTokenOptions(options, cartToken(params)),
          );
        },

        async review(params: StorefrontReviewCartParams, options?: RequestOptions): Promise<CartReview> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CartReview>(
            `${cartPath(params.id)}/confirmation/review`,
            {
              expected_updated_at: params.expected_updated_at,
              presentation_digest: params.presentation_digest,
              language: params.language,
              phone: params.phone,
              email: params.email,
            },
            cartTokenOptions(options, cartToken(params)),
          );
        },

        async issueChallenge(params: StorefrontIssueCartChallengeParams, options?: RequestOptions): Promise<CartConfirmation> {
          requireId(params.confirmation_id, "cart confirmation");
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CartConfirmation>(
            `${cartPath(params.id)}/confirmation/challenges`,
            {
              confirmation_id: params.confirmation_id,
              method: params.method,
              language: params.language,
              turnstile_token: params.turnstile_token,
            },
            cartTokenOptions(options, cartToken(params)),
          );
        },

        async proveCode(params: StorefrontProveCartCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
          requireId(params.confirmation_id, "cart confirmation");
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CartConfirmation>(
            `${cartPath(params.id)}/confirmation/code`,
            { confirmation_id: params.confirmation_id, code: params.code, continuation: params.continuation },
            cartTokenOptions(options, cartToken(params)),
          );
        },

        async previewLink(params: StorefrontPreviewCartLinkParams, options?: RequestOptions): Promise<CartLinkPreview> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<CartLinkPreview>(`${storefrontBase}/carts/links/${segment(params.token)}`, {
            ...cartTokenOptions(options, null),
            params: { language: params.language },
          });
        },

        async acceptLink(params: StorefrontAcceptCartLinkParams, options?: RequestOptions): Promise<CartLinkAcceptance> {
          requireId(params.order_id, "order");
          if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
          await lifecycle.ensureVisitorSession();
          const { token, ...body } = params;
          try {
            return await httpClient.post<CartLinkAcceptance>(
              `${storefrontBase}/carts/links/${segment(token)}/accept`,
              body,
              cartTokenOptions(options, null),
            );
          } catch (error) {
            throw cartCheckoutPresentationChanged(error);
          }
        },

        async requestLinkCode(params: StorefrontRequestCartLinkCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CartConfirmation>(
            `${storefrontBase}/carts/links/code`,
            { continuation: params.continuation, language: params.language, turnstile_token: params.turnstile_token },
            cartTokenOptions(options, null),
          );
        },

        async acceptContinuation(params: StorefrontAcceptCartContinuationParams, options?: RequestOptions): Promise<CartLinkAcceptance> {
          requireId(params.order_id, "order");
          if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
          await lifecycle.ensureVisitorSession();
          try {
            return await httpClient.post<CartLinkAcceptance>(`${storefrontBase}/carts/links/confirm`, params, cartTokenOptions(options, null));
          } catch (error) {
            throw cartCheckoutPresentationChanged(error);
          }
        },
      },

      order: {
        async find(params: StorefrontFindOrdersParams = {}, options?: RequestOptions): Promise<PaginatedResponse<StorefrontOrder>> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<StorefrontOrder>>(`${storefrontBase}/orders`, { ...options, params });
        },

        async get(params: StorefrontGetOrderParams, options?: RequestOptions): Promise<StorefrontOrder> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontOrder>(`${storefrontBase}/orders/${segment(params.id)}`, orderTokenOptions(options));
        },

        fromLink: orderFromLink,

        retainedToken(params: StorefrontRetainedOrderTokenParams): string | null {
          requireId(params.order_id, "order");
          return typeof globalThis.localStorage === "undefined" ? null : readOrderToken(checkoutScope, params.order_id);
        },

        async findFulfillments(
          params: FindUserOrderFulfillmentsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<UserOrderFulfillment>> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<UserOrderFulfillment>>(
            `${storefrontBase}/orders/${segment(params.order_id)}/fulfillments`,
            { ...orderTokenOptions(options), params: { limit: params.limit, cursor: params.cursor } },
          );
        },

        async findPayments(params: StorefrontFindOrderPaymentsParams, options?: RequestOptions): Promise<StorefrontPayment[]> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontPayment[]>(`${storefrontBase}/orders/${segment(params.order_id)}/payments`, orderTokenOptions(options));
        },

        async findOrdersPayments(params: StorefrontFindOrdersPaymentsParams, options?: RequestOptions): Promise<StorefrontOrderPayments[]> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontOrderPayments[]>(`${storefrontBase}/order-payments`, {
            ...options,
            params: { order_ids: params.order_ids },
          });
        },

        async findProducts(params: StorefrontFindOrderProductsParams, options?: RequestOptions): Promise<OrderProduct[]> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<OrderProduct[]>(`${storefrontBase}/orders/${segment(params.order_id)}/products`, {
            ...orderTokenOptions(options),
            params: { ids: params.ids },
          });
        },

        async getPayment(params: StorefrontOrderPaymentParams, options?: RequestOptions): Promise<StorefrontPayment> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontPayment>(
            `${storefrontBase}/orders/${segment(params.order_id)}/payments/${segment(params.payment_id)}`,
            orderTokenOptions(options),
          );
        },

        async getInvoice(params: StorefrontOrderInvoiceParams, options?: RequestOptions): Promise<Invoice> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<Invoice>(
            `${storefrontBase}/orders/${segment(params.order_id)}/invoices/${segment(params.invoice_id)}`,
            orderTokenOptions(options),
          );
        },

        async resumePayment(params: StorefrontResumeOrderPaymentParams, options?: RequestOptions): Promise<CheckoutPaymentAction> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<CheckoutPaymentAction>(
            `${storefrontBase}/orders/${segment(params.order_id)}/payment-action`,
            undefined,
            orderTokenOptions(options),
          );
        },

        async downloadAsset(params: StorefrontDownloadOrderAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<DigitalDownload>(
            `${storefrontBase}/orders/${segment(params.order_id)}/digital-lines/${segment(params.line_item_id)}/assets/${segment(params.asset_id)}/download`,
            orderTokenOptions(options),
          );
        },

        async cancelBookingItem(params: StorefrontCancelOrderBookingItemParams, options?: RequestOptions): Promise<StorefrontOrder> {
          requireId(params.credit_id, "credit");
          await lifecycle.ensureVisitorSession();
          return httpClient.post<StorefrontOrder>(
            `${storefrontBase}/orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/cancel`,
            { credit_id: params.credit_id, expected_updated_at: params.expected_updated_at },
            orderTokenOptions(options),
          );
        },

        async rescheduleBookingItem(params: StorefrontRescheduleOrderBookingItemParams, options?: RequestOptions): Promise<StorefrontOrder> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<StorefrontOrder>(
            `${storefrontBase}/orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reschedule`,
            { expected_updated_at: params.expected_updated_at, starts_at: params.starts_at },
            orderTokenOptions(options),
          );
        },

        async answerBookingItem(params: StorefrontAnswerOrderBookingItemParams, options?: RequestOptions): Promise<StorefrontOrder> {
          await lifecycle.ensureVisitorSession();
          return httpClient.post<StorefrontOrder>(
            `${storefrontBase}/orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/response`,
            { starts_at: params.starts_at, answer: params.answer },
            orderTokenOptions(options),
          );
        },

        answerBookingByLink(params: AnswerBookingByLinkParams, options?: RequestOptions): Promise<BookingAnswerResult> {
          return apiConfig.publicHttpClient.post<BookingAnswerResult>(
            `${storefrontBase}/orders/booking-response`,
            { token: params.token, answer: params.answer },
            options,
          );
        },
      },

      library: {
        async find(params: FindLibraryParams = {}, options?: RequestOptions): Promise<PaginatedResponse<LibraryItem>> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<LibraryItem>>(`${storefrontBase}/digital-products/library`, { ...options, params });
        },

        async getProduct(params: GetLibraryProductParams, options?: RequestOptions): Promise<LibraryProduct> {
          await lifecycle.ensureVisitorSession();
          const { product_id, ...query } = params;
          return httpClient.get<LibraryProduct>(`${storefrontBase}/digital-products/library/${segment(product_id)}`, {
            ...options,
            params: query,
          });
        },

        async findAssets(params: FindLibraryAssetsParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryAsset>> {
          await lifecycle.ensureVisitorSession();
          const { product_id, ...query } = params;
          return httpClient.get<PaginatedResponse<LibraryAsset>>(`${storefrontBase}/digital-products/library/${segment(product_id)}/assets`, {
            ...options,
            params: query,
          });
        },

        async download(params: DownloadLibraryAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
          await lifecycle.ensureVisitorSession();
          const { product_id, asset_id, ...query } = params;
          return httpClient.get<DigitalDownload>(
            `${storefrontBase}/digital-products/${segment(product_id)}/assets/${segment(asset_id)}/download`,
            { ...options, params: query },
          );
        },
      },

      paymentMethod: {
        async find(params: StorefrontFindPaymentMethodsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<StorefrontPaymentMethod>> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.find(params, options);
        },
        async get(params: StorefrontGetPaymentMethodParams, options?: RequestOptions): Promise<StorefrontPaymentMethod> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.get(params, options);
        },
        async requestSetup(params: StorefrontRequestPaymentMethodSetupParams, options?: RequestOptions): Promise<StorefrontPaymentMethod> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.requestSetup(params, options);
        },
        async startSetup(params: StorefrontGetPaymentMethodParams, options?: RequestOptions): Promise<StorefrontPaymentMethodSetupStart> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.startSetup(params, options);
        },
        async completeSetup(params: StorefrontGetPaymentMethodParams, options?: RequestOptions): Promise<StorefrontPaymentMethod> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.completeSetup(params, options);
        },
        async cancelSetup(params: StorefrontCancelPaymentMethodSetupParams, options?: RequestOptions): Promise<StorefrontPaymentMethod> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.cancelSetup(params, options);
        },
        async revoke(params: StorefrontRevokePaymentMethodParams, options?: RequestOptions): Promise<StorefrontPaymentMethod> {
          await lifecycle.ensureVisitorSession();
          return paymentMethods.revoke(params, options);
        },
      },

      packageOffering: packages.packageOffering,
      packageMember: packages.packageMember,

      minimumProgress: {
        async get(params: StorefrontGetMinimumProgressParams, options?: RequestOptions): Promise<MinimumProgress> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<MinimumProgress>(`${storefrontBase}/minimum-progress`, { ...options, params });
        },
      },

      rental: {
        async find(params: FindUserRentalsParams, options?: RequestOptions): Promise<PaginatedResponse<UserRental>> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<UserRental>>(`${storefrontBase}/rentals`, { ...options, params });
        },

        async get(params: GetUserRentalParams, options?: RequestOptions): Promise<UserRental> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<UserRental>(`${storefrontBase}/rentals/${segment(params.id)}`, options);
        },
      },

      return: {
        async create(params: StorefrontCreateReturnParams, options?: RequestOptions): Promise<StorefrontReturn> {
          requireId(params.id, "return");
          await lifecycle.ensureVisitorSession();
          return httpClient.post<StorefrontReturn>(`${storefrontBase}/returns`, params, params.type.type === "order" ? orderTokenOptions(options) : options);
        },

        async get(params: StorefrontGetReturnParams, options?: RequestOptions): Promise<StorefrontReturnDetail> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<StorefrontReturnDetail>(`${storefrontBase}/returns/${segment(params.id)}`, orderTokenOptions(options));
        },

        async find(params: StorefrontFindReturnsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<StorefrontReturn>> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<PaginatedResponse<StorefrontReturn>>(`${storefrontBase}/returns`, { ...(params.order_id ? orderTokenOptions(options) : options), params });
        },

        async getOrderOptions(params: StorefrontGetOrderReturnOptionsParams, options?: RequestOptions): Promise<OrderReturnOptions> {
          await lifecycle.ensureVisitorSession();
          return httpClient.get<OrderReturnOptions>(`${storefrontBase}/returns/orders/${segment(params.order_id)}/options`, orderTokenOptions(options));
        },

        async findRentalOptions(
          params: FindRentalReturnOptionsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<RentalReturnUnitOption>> {
          await lifecycle.ensureVisitorSession();
          const { rental_id, ...query } = params;
          return httpClient.get<PaginatedResponse<RentalReturnUnitOption>>(
            `${storefrontBase}/returns/rentals/${segment(rental_id)}/options`,
            { ...options, params: query },
          );
        },
      },
    },

    companies: createStorefrontCompanyApi(httpClient, lifecycle.ensureVisitorSession),

    actions: {
      async track(params: TrackUserActionParams, options?: RequestOptions): Promise<void> {
        const post = (id: string) =>
          httpClient.post<void>(
            `${storefrontBase}/actions/track`,
            params.data !== undefined ? { id, key: params.key, data: params.data } : { id, key: params.key },
            options,
          );
        if (params.id !== undefined) {
          requireId(params.id, "user action");
          await lifecycle.ensureVisitorSession();
          await post(params.id);
          return;
        }
        await lifecycle.ensureVisitorSession();
        await runDurableCreate({
          key: flows.pendingKey("user-action", params.key),
          label: "user action",
          input: { key: params.key, data: params.data ?? null },
          appId: () => flows.appId("user action"),
          send: (id) => post(id),
          confirms: () => true,
        });
      },
    },

    experiments: {
      async use(params: UseExperimentParams, options?: RequestOptions): Promise<ExperimentUseResponse> {
        await lifecycle.ensureVisitorSession();
        return httpClient.post<ExperimentUseResponse>(`${storefrontBase}/experiments/${segment(params.key)}/use`, undefined, options);
      },
    },
  };
};
