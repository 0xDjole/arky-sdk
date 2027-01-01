import { ArkyError } from "./apiError";
import type { RequestOptions } from "./httpClient";
import type {
  StorefrontCart,
  StorefrontCreatedCart,
  StorefrontOpenCarts,
  StorefrontReorderedCart,
  StorefrontCreateCartParams,
  StorefrontGetCartParams,
  StorefrontReorderParams,
} from "./cart";

export interface CartSelectionContext {
  namespace: string;
  tokenNamespace?: string;
  storage: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
  } | null;
  storageRefused(): void;
  identityId(): string | null;
  canFindOpen?(): boolean;
  market(): string | null;
  marketId(): Promise<string | null>;
}

export interface SelectedCart {
  version: 3;
  id: string;
}

export interface CartSelectionTransport {
  get(params: Omit<StorefrontGetCartParams, "space_id">, options?: RequestOptions): Promise<StorefrontCart>;
  findOpen?(options?: RequestOptions): Promise<StorefrontOpenCarts>;
  create(params: Omit<StorefrontCreateCartParams, "space_id" | "sales_channel_id">, options?: RequestOptions): Promise<StorefrontCreatedCart>;
  reorder(params: Omit<StorefrontReorderParams, "space_id" | "sales_channel_id">, options?: RequestOptions): Promise<StorefrontReorderedCart>;
}

export type CartErrorCode =
  | "context_changed"
  | "other_cart"
  | "no_cart"
  | "not_ready"
  | "answer_mismatch"
  | "busy"
  | "storage"
  | "no_session";

const cartErrorBrand = Symbol.for("arky.commerce.CartError");

export class CartError extends ArkyError {
  readonly name: string = "CartError";
  readonly [cartErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && cartErrorBrand in value;
  }

  constructor(
    readonly code: CartErrorCode,
    message: string,
  ) {
    super(code, message);
  }
}
