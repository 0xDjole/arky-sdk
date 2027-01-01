import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  DigitalDownload,
  DigitalLibraryFile,
  DigitalLibraryFileCandidate,
  DigitalLibraryFilesFindParams,
  DigitalPurchase,
  DigitalPurchasesFindParams,
  DownloadDigitalLibraryFileParams,
  FindDigitalLibraryFilesParams,
  FindLibraryParams,
  GetLibraryProductParams,
  LibraryItem,
  LibraryProduct,
} from "../types/product";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath } from "./paths";

export function createLibraryApi(apiConfig: ApiConfig) {
  function findFiles(
    params: DigitalLibraryFilesFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<DigitalLibraryFileCandidate>>;
  function findFiles(
    params: FindDigitalLibraryFilesParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<DigitalLibraryFile>>;
  function findFiles(
    params: FindDigitalLibraryFilesParams | DigitalLibraryFilesFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<DigitalLibraryFile | DigitalLibraryFileCandidate>> {
    if ("index" in params) {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<DigitalLibraryFileCandidate>>(
        spacePath(space_id, "digital-library-files/query"),
        body,
        options,
      );
    }
    const { space_id, product_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<DigitalLibraryFile>>(
      spacePath(space_id, `digital-products/library/${segment(product_id)}/files`),
      { ...options, params: query },
    );
  }

  return {
    findFiles,

    findProducts(params: FindLibraryParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryItem>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<LibraryItem>>(
        spacePath(space_id, "digital-products/library"),
        { ...options, params: query },
      );
    },

    findPurchases(params: DigitalPurchasesFindParams, options?: RequestOptions): Promise<PaginatedResponse<DigitalPurchase>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<DigitalPurchase>>(
        spacePath(space_id, "digital-purchases/query"),
        body,
        options,
      );
    },

    getProduct(params: GetLibraryProductParams, options?: RequestOptions): Promise<LibraryProduct> {
      const { space_id, product_id, ...query } = params;
      return apiConfig.httpClient.get<LibraryProduct>(
        spacePath(space_id, `digital-products/library/${segment(product_id)}`),
        { ...options, params: query },
      );
    },

    download(params: DownloadDigitalLibraryFileParams, options?: RequestOptions): Promise<DigitalDownload> {
      const { space_id, product_id, media_id, ...query } = params;
      return apiConfig.httpClient.get<DigitalDownload>(
        spacePath(space_id, `digital-products/${segment(product_id)}/files/${segment(media_id)}/download`),
        { ...options, params: query },
      );
    },
  };
}
