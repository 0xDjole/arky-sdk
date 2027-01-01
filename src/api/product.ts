import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { PrivateFileLink } from "../types/content";
import type {
  CreateProductParams,
  CreateProductVariantParams,
  DeleteProductParams,
  DeleteProductVariantParams,
  ExportProductsParams,
  FindProductVariantFilesParams,
  GetProductByKeyParams,
  GetProductParams,
  GetProductVariantByBarcodeParams,
  GetProductVariantByKeyParams,
  GetProductVariantFileParams,
  GetProductVariantParams,
  ImportProductRow,
  ImportProductsParams,
  ImportProductsResult,
  Product,
  ProductFindParams,
  ProductVariant,
  ProductVariantFile,
  ProductVariantFindParams,
  UpdateProductParams,
  UpdateProductVariantParams,
} from "../types/product";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export const createProductApi = (apiConfig: ApiConfig) => ({
  find(params: ProductFindParams, options?: RequestOptions): Promise<PaginatedResponse<Product>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Product>>(spacePath(space_id, "products/query"), body, options);
  },

  get(params: GetProductParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.get<Product>(spaceRecordPath(params.space_id, "products", params.id), options);
  },

  getByKey(params: GetProductByKeyParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.get<Product>(spacePath(params.space_id, `products/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateProductParams, options?: RequestOptions): Promise<Product> {
    requireId(params.id, "product");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Product>(spacePath(space_id, "products"), body, options);
  },

  import(params: ImportProductsParams, options?: RequestOptions): Promise<ImportProductsResult> {
    for (const row of params.rows) requireId(row.id, "product");
    return apiConfig.httpClient.post<ImportProductsResult>(spacePath(params.space_id, "products/import"), { rows: params.rows }, options);
  },

  export(params: ExportProductsParams, options?: RequestOptions): Promise<PaginatedResponse<ImportProductRow>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ImportProductRow>>(spacePath(space_id, "products/export"), {
      ...options,
      params: query,
    });
  },

  update(params: UpdateProductParams, options?: RequestOptions): Promise<Product> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Product>(spaceRecordPath(space_id, "products", id), body, options);
  },

  delete(params: DeleteProductParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.delete<Product>(spaceRecordPath(params.space_id, "products", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createProductVariantApi = (apiConfig: ApiConfig) => ({
  find(params: ProductVariantFindParams, options?: RequestOptions): Promise<PaginatedResponse<ProductVariant>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<ProductVariant>>(
      spacePath(space_id, "product-variants/query"),
      body,
      options,
    );
  },

  findFiles(params: FindProductVariantFilesParams, options?: RequestOptions): Promise<{ items: ProductVariantFile[] }> {
    return apiConfig.httpClient.get<{ items: ProductVariantFile[] }>(
      `${spaceRecordPath(params.space_id, "product-variants", params.id)}/files`,
      options,
    );
  },

  getFile(params: GetProductVariantFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${spaceRecordPath(params.space_id, "product-variants", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      options,
    );
  },

  get(params: GetProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.get<ProductVariant>(
      spaceRecordPath(params.space_id, "product-variants", params.id),
      options,
    );
  },

  getByKey(params: GetProductVariantByKeyParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.get<ProductVariant>(
      `${spaceRecordPath(params.space_id, "products", params.product_id)}/variants/by-key/${segment(params.key)}`,
      options,
    );
  },

  getByBarcode(params: GetProductVariantByBarcodeParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.get<ProductVariant>(
      spacePath(params.space_id, `product-variants/by-barcode/${segment(params.barcode)}`),
      options,
    );
  },

  create(params: CreateProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    requireId(params.id, "product variant");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ProductVariant>(spacePath(space_id, "product-variants"), body, options);
  },

  update(params: UpdateProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ProductVariant>(spaceRecordPath(space_id, "product-variants", id), body, options);
  },

  delete(params: DeleteProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.delete<ProductVariant>(
      spaceRecordPath(params.space_id, "product-variants", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
