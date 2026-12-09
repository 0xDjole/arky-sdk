import type { ClientApiConfig } from "../services/clientTypes";
import { ArkyError } from "../types/apiError";
import type { SendPageViewParams } from "../types/pageView";
import { requireId } from "../utils/ids";
import { clientTenantPath } from "./paths";

export function clientPageViewPath(tenantId: string): string {
  return clientTenantPath(tenantId, "page-views");
}

export const createClientPageViewsApi = (apiConfig: Pick<ClientApiConfig, "apiUrl">) => ({
  send(params: SendPageViewParams): void {
    const pathUrl = clientPageViewPath(params.tenant_id);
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
    if (!navigator.sendBeacon(`${apiConfig.apiUrl}${pathUrl}`, body)) {
      throw new ArkyError("not_sent", "The browser did not queue the page view");
    }
  },
});
