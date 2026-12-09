import type { RequestOptions, RequestSuccessContext } from "./httpClient";
import type { ClientCartQuote, ClientCheckoutAcceptance, ClientCheckoutCartInput } from "./cart";
import type { ClientOrder } from "./order";
import { ArkyApiError, type ArkyApiErrorDetails } from "./apiError";

export type CartCheckoutRequest = ClientCheckoutCartInput;

export interface CartCheckoutTransport<Request> {
  post(request: Request, options?: RequestOptions): Promise<ClientCheckoutAcceptance>;
  getOrder(id: string, options?: RequestOptions): Promise<ClientOrder>;
}

export interface CartCheckoutSubmission {
  result: ClientCheckoutAcceptance;
  success: RequestSuccessContext | undefined;
}

const presentationChangedBrand = Symbol.for("arky.commerce.CartPresentationChangedError");

export class CartPresentationChangedError extends ArkyApiError {
  readonly name: string = "CartPresentationChangedError";
  readonly [presentationChangedBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && presentationChangedBrand in value;
  }

  constructor(
    readonly quote: ClientCartQuote,
    answer: Pick<ArkyApiErrorDetails, "response" | "method" | "url"> = {},
  ) {
    super({
      message: "The checkout presentation changed. Review the refreshed quote before ordering.",
      code: "COMMERCE.PRESENTATION_CHANGED",
      statusCode: 409,
      response: answer.response,
      method: answer.method,
      url: answer.url,
    });
  }
}
