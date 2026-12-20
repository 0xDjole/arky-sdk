import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  DigitalDownload,
  DownloadLibraryAssetParams,
  FindLibraryAssetsParams,
  FindLibraryParams,
  GetLibraryProductParams,
  LibraryAsset,
  LibraryAssetCandidate,
  LibraryAssetsFindParams,
  LibraryGrant,
  LibraryGrantsFindParams,
  LibraryItem,
  LibraryProduct,
} from "../types/product";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath } from "./paths";

export function createLibraryApi(apiConfig: ApiConfig) {
  function findAssets(
    params: LibraryAssetsFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<LibraryAssetCandidate>>;
  function findAssets(
    params: FindLibraryAssetsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<LibraryAsset>>;
  function findAssets(
    params: FindLibraryAssetsParams | LibraryAssetsFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<LibraryAsset | LibraryAssetCandidate>> {
    if ("index" in params) {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<LibraryAssetCandidate>>(
        tenantPath(space_id, "digital-library-assets/query"),
        body,
        options,
      );
    }
    const { space_id, product_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<LibraryAsset>>(
      tenantPath(space_id, `digital-products/library/${segment(product_id)}/assets`),
      { ...options, params: query },
    );
  }

  return {
    findAssets,

    findProducts(params: FindLibraryParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryItem>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<LibraryItem>>(
        tenantPath(space_id, "digital-products/library"),
        { ...options, params: query },
      );
    },

    findGrants(params: LibraryGrantsFindParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryGrant>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<LibraryGrant>>(
        tenantPath(space_id, "digital-library-grants/query"),
        body,
        options,
      );
    },

    getProduct(params: GetLibraryProductParams, options?: RequestOptions): Promise<LibraryProduct> {
      const { space_id, product_id, ...query } = params;
      return apiConfig.httpClient.get<LibraryProduct>(
        tenantPath(space_id, `digital-products/library/${segment(product_id)}`),
        { ...options, params: query },
      );
    },

    download(params: DownloadLibraryAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
      const { space_id, product_id, media_id, ...query } = params;
      return apiConfig.httpClient.get<DigitalDownload>(
        tenantPath(space_id, `digital-products/${segment(product_id)}/assets/${segment(media_id)}/download`),
        { ...options, params: query },
      );
    },
  };
}
