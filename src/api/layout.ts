import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateLayoutParams,
  DeleteLayoutParams,
  FindLayoutElementsParams,
  GetLayoutByKeyParams,
  GetLayoutElementByKeyParams,
  GetLayoutParams,
  Layout,
  LayoutElement,
  LayoutFindParams,
  SaveLayoutElementsParams,
  SaveLayoutElementsResponse,
  UpdateLayoutParams,
} from "../types/layout";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export const createLayoutApi = (apiConfig: ApiConfig) => ({
  find(params: LayoutFindParams, options?: RequestOptions): Promise<PaginatedResponse<Layout>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Layout>>(spacePath(space_id, "layouts/query"), body, options);
  },

  get(params: GetLayoutParams, options?: RequestOptions): Promise<Layout> {
    return apiConfig.httpClient.get<Layout>(spaceRecordPath(params.space_id, "layouts", params.id), options);
  },

  getByKey(params: GetLayoutByKeyParams, options?: RequestOptions): Promise<Layout> {
    return apiConfig.httpClient.get<Layout>(spacePath(params.space_id, `layouts/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateLayoutParams, options?: RequestOptions): Promise<Layout> {
    requireId(params.id, "layout");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Layout>(spacePath(space_id, "layouts"), body, options);
  },

  update(params: UpdateLayoutParams, options?: RequestOptions): Promise<Layout> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Layout>(spaceRecordPath(space_id, "layouts", id), body, options);
  },

  delete(params: DeleteLayoutParams, options?: RequestOptions): Promise<Layout> {
    return apiConfig.httpClient.delete<Layout>(spaceRecordPath(params.space_id, "layouts", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  element: {
    find(params: FindLayoutElementsParams, options?: RequestOptions): Promise<PaginatedResponse<LayoutElement>> {
      const { space_id, layout_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<LayoutElement>>(
        spacePath(space_id, `layouts/${segment(layout_id)}/elements`),
        { ...options, params: query },
      );
    },

    getByKey(params: GetLayoutElementByKeyParams, options?: RequestOptions): Promise<LayoutElement> {
      return apiConfig.httpClient.get<LayoutElement>(
        spacePath(params.space_id, `layouts/${segment(params.layout_id)}/elements/by-key/${segment(params.key)}`),
        options,
      );
    },

    save(params: SaveLayoutElementsParams, options?: RequestOptions): Promise<SaveLayoutElementsResponse> {
      for (const change of params.changes) {
        if (change.action === "create") requireId(change.id, "layout element");
      }
      return apiConfig.httpClient.post<SaveLayoutElementsResponse>(
        spacePath(params.space_id, `layouts/${segment(params.layout_id)}/elements/save`),
        { changes: params.changes },
        options,
      );
    },
  },
});
