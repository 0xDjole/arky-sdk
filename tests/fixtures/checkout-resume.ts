import type { ArkyCheckoutState, CheckoutPaymentAction, StorefrontResumeOrderPaymentParams, createArky, initialize } from "arky-sdk";

type Arky = ReturnType<typeof createArky>;
type Initialized = ReturnType<typeof initialize>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type CheckoutResumeContracts = [
  Assert<Equal<Parameters<Arky["commerce"]["order"]["resumePayment"]>[0], StorefrontResumeOrderPaymentParams>>,
  Assert<Equal<keyof StorefrontResumeOrderPaymentParams, "space_id" | "order_id" | "return_url">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["order"]["resumePayment"]>>, CheckoutPaymentAction>>,
  Assert<Equal<Awaited<ReturnType<ReturnType<Initialized["commerce"]["checkoutFlow"]>["resumePayment"]>>, ArkyCheckoutState>>,
  Assert<Missing<Arky["commerce"]["cart"], "paymentAction">>,
  Assert<Missing<Arky["commerce"]["order"], "paymentAction">>,
  Assert<Missing<ReturnType<Initialized["commerce"]["cart"]>, "paymentAction">>,
  Assert<Missing<Arky["commerce"], "checkout">>,
  Assert<Equal<CheckoutPaymentAction["type"], "none" | "stripe_embedded_checkout" | "monri_components" | "stripe_card_confirmation">>,
];
