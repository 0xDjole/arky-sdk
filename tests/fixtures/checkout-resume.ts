import type { createAdmin } from "arky-sdk/admin";
import type { ArkyCheckoutState, createClient, initialize } from "arky-sdk/client";
import type { CheckoutPaymentAction, ResumeOrderPaymentParams, ClientResumeOrderPaymentParams } from "arky-sdk";

type Admin = ReturnType<typeof createAdmin>;
type Client = ReturnType<typeof createClient>;
type Initialized = ReturnType<typeof initialize>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type CheckoutResumeContracts = [
  Assert<Equal<Parameters<Admin["commerce"]["order"]["resumePayment"]>[0], ResumeOrderPaymentParams>>,
  Assert<Equal<keyof ResumeOrderPaymentParams, "tenant_id" | "order_id" | "return_url">>,
  Assert<Equal<Awaited<ReturnType<Admin["commerce"]["order"]["resumePayment"]>>, CheckoutPaymentAction>>,
  Assert<Equal<Parameters<Client["commerce"]["order"]["resumePayment"]>[0], ClientResumeOrderPaymentParams>>,
  Assert<Equal<keyof ClientResumeOrderPaymentParams, "tenant_id" | "order_id" | "return_url">>,
  Assert<Equal<Awaited<ReturnType<Client["commerce"]["order"]["resumePayment"]>>, CheckoutPaymentAction>>,
  Assert<Equal<Awaited<ReturnType<ReturnType<Initialized["commerce"]["checkoutFlow"]>["resumePayment"]>>, ArkyCheckoutState>>,
  Assert<Missing<Admin["commerce"]["cart"], "paymentAction">>,
  Assert<Missing<Client["commerce"]["order"], "paymentAction">>,
  Assert<Missing<ReturnType<Initialized["commerce"]["cart"]>, "paymentAction">>,
  Assert<Missing<Admin["commerce"], "checkout">>,
  Assert<Missing<Client["commerce"], "checkout">>,
  Assert<Equal<CheckoutPaymentAction["type"], "none" | "stripe_embedded_checkout" | "monri_components" | "stripe_card_confirmation">>,
];
