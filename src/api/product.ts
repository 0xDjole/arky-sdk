import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { PrivateFileLink } from "../types/content";
import type {
  CreateProductParams,
  CreateProductVariantParams,
  DeleteProductParams,
  DeleteProductVariantParams,
  FindProductVariantFilesParams,
  GetProductByKeyParams,
  GetProductParams,
  GetProductVariantByBarcodeParams,
  GetProductVariantFileParams,
  GetProductVariantParams,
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
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createProductApi = (apiConfig: ApiConfig) => ({
  find(params: ProductFindParams, options?: RequestOptions): Promise<PaginatedResponse<Product>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Product>>(tenantPath(space_id, "products/query"), body, options);
  },

  get(params: GetProductParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.get<Product>(tenantRecordPath(params.space_id, "products", params.id), options);
  },

  getByKey(params: GetProductByKeyParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.get<Product>(tenantPath(params.space_id, `products/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateProductParams, options?: RequestOptions): Promise<Product> {
    requireId(params.id, "product");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Product>(tenantPath(space_id, "products"), body, options);
  },

  import(params: ImportProductsParams, options?: RequestOptions): Promise<ImportProductsResult> {
    for (const row of params.rows) requireId(row.id, "product");
    return apiConfig.httpClient.post<ImportProductsResult>(tenantPath(params.space_id, "products/import"), { rows: params.rows }, options);
  },

  update(params: UpdateProductParams, options?: RequestOptions): Promise<Product> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Product>(tenantRecordPath(space_id, "products", id), body, options);
  },

  delete(params: DeleteProductParams, options?: RequestOptions): Promise<Product> {
    return apiConfig.httpClient.delete<Product>(tenantRecordPath(params.space_id, "products", params.id), {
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
      tenantPath(space_id, "product-variants/query"),
      body,
      options,
    );
  },

  findFiles(params: FindProductVariantFilesParams, options?: RequestOptions): Promise<{ items: ProductVariantFile[] }> {
    return apiConfig.httpClient.get<{ items: ProductVariantFile[] }>(
      `${tenantRecordPath(params.space_id, "product-variants", params.id)}/files`,
      options,
    );
  },

  getFile(params: GetProductVariantFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${tenantRecordPath(params.space_id, "product-variants", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      options,
    );
  },

  get(params: GetProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.get<ProductVariant>(
      tenantRecordPath(params.space_id, "product-variants", params.id),
      options,
    );
  },

  getByBarcode(params: GetProductVariantByBarcodeParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.get<ProductVariant>(
      tenantPath(params.space_id, `product-variants/by-barcode/${segment(params.barcode)}`),
      options,
    );
  },

  create(params: CreateProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    requireId(params.id, "product variant");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ProductVariant>(tenantPath(space_id, "product-variants"), body, options);
  },

  update(params: UpdateProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ProductVariant>(tenantRecordPath(space_id, "product-variants", id), body, options);
  },

  delete(params: DeleteProductVariantParams, options?: RequestOptions): Promise<ProductVariant> {
    return apiConfig.httpClient.delete<ProductVariant>(
      tenantRecordPath(params.space_id, "product-variants", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
