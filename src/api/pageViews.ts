import type { ApiConfig } from "../services/clientTypes";
import { ArkyError } from "../types/apiError";
import type { SendPageViewParams } from "../types/pageView";
import { requireId } from "../utils/ids";
import { tenantPath } from "./paths";

export function pageViewPath(spaceId: string): string {
  return tenantPath(spaceId, "page-views");
}

export const createPageViewsApi = (apiConfig: Pick<ApiConfig, "baseUrl">) => ({
  send(params: SendPageViewParams): void {
    const pathUrl = pageViewPath(params.space_id);
    const salesChannelId = requireId(params.sales_channel_id, "sales channel");
    if (typeof params?.path !== "string" || !params.path.startsWith("/")) {
      throw new TypeError("A page view needs the page path, starting with /");
    }
    if (params.referrer !== undefined && params.referrer !== null && typeof params.referrer !== "string") {
      throw new TypeError("A page view referrer is the browser's referrer URL");
    }
    if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
      throw new TypeError("Page views are sent from a browser that supports navigator.sendBeacon");
    }
    const body = JSON.stringify({
      sales_channel_id: salesChannelId,
      path: params.path,
      referrer: params.referrer || null,
    });
    if (!navigator.sendBeacon(`${apiConfig.baseUrl}${pathUrl}`, body)) {
      throw new ArkyError("not_sent", "The browser did not queue the page view");
    }
  },
});
