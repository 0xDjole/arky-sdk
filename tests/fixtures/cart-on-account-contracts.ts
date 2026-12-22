import type {
  CartConfirmationProof,
  CheckoutAcceptance,
  CheckoutCartOnAccountInput,
  CheckoutCartParams,
  CheckoutCartOnAccountParams,
  CheckoutPaymentChoice,
  Company,
  CompanyLocation,
  CompanyPaymentPolicy,
  CompanyPurchasingPolicy,
  CompanyPurchasingPolicyInput,
  OptionalAddress,
  PostalAddressInput,
  Days,
  EpochMilliseconds,
  PaymentTerms,
  SetCompanyPurchasingParams,
  ClientCheckoutCartInput,
  ArkyClient,
  createArky,
} from "arky-sdk";
import type * as Public from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Required<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Admin = ReturnType<typeof createArky>;
type Cart = Admin["commerce"]["cart"];
type Companies = Admin["companies"];
type Location = Admin["companies"]["location"];

export type OnAccountContracts = [
  Assert<Equal<CheckoutCartOnAccountParams, Public.CheckoutCartOnAccountParams>>,
  Assert<Equal<SetCompanyPurchasingParams, Public.SetCompanyPurchasingParams>>,
  Assert<Equal<keyof CheckoutCartOnAccountParams, "space_id" | "order_id" | "order_token" | "cart_id" | "expected_updated_at" | "presentation_digest" | "language" | "contact_email" | "contact_phone" | "contact_name" | "payment_option_id" | "terms" | "reason" | "cashier_name" | "cashier_tax_id" | "confirmation">>,
  Assert<Equal<Required<CheckoutCartOnAccountParams, "confirmation">, false>>,
  Assert<Equal<CheckoutCartOnAccountParams["confirmation"], CartConfirmationProof | null | undefined>>,
  Assert<Equal<Required<CheckoutCartParams, "confirmation">, false>>,
  Assert<Equal<CheckoutCartParams["confirmation"], CartConfirmationProof | null | undefined>>,
  Assert<Equal<Required<CheckoutCartOnAccountParams, "contact_name">, false>>,
  Assert<Equal<CheckoutCartOnAccountParams["contact_name"], { type: "none" } | { type: "name"; first_name: string; last_name: string } | undefined>>,
  Assert<Equal<CheckoutCartOnAccountInput, Omit<CheckoutCartOnAccountParams, "space_id">>>,
  Assert<Required<CheckoutCartOnAccountParams, "reason">>,
  Assert<Required<CheckoutCartOnAccountParams, "language">>,
  Assert<Required<CheckoutCartOnAccountParams, "order_id">>,
  Assert<Equal<CheckoutCartOnAccountParams["terms"], PaymentTerms>>,
  Assert<Equal<PaymentTerms, { type: "due_on_receipt" } | { type: "net"; term: Days }>>,
  Assert<Equal<Days, number>>,
  Assert<Equal<CheckoutCartOnAccountParams["payment_option_id"], string>>,
  Assert<Equal<Parameters<Cart["checkoutOnAccount"]>[0], CheckoutCartOnAccountParams>>,
  Assert<Equal<Awaited<ReturnType<Cart["checkoutOnAccount"]>>, CheckoutAcceptance>>,
  Assert<Missing<Cart, "retainOnAccountCheckout">>,
  Assert<Equal<Parameters<ArkyClient["commerce"]["cart"]["checkoutOnAccount"]>[0], CheckoutCartOnAccountParams>>,
  Assert<Equal<Required<ClientCheckoutCartInput, "language">, false>>,
  Assert<Extract<CheckoutPaymentChoice, { type: "on_account" }> extends { payment_option_id: string } ? true : false>,
  Assert<Equal<keyof SetCompanyPurchasingParams, "space_id" | "id" | "expected_updated_at" | "purchasing">>,
  Assert<Required<SetCompanyPurchasingParams, "expected_updated_at">>,
  Assert<Equal<SetCompanyPurchasingParams["expected_updated_at"], EpochMilliseconds>>,
  Assert<Equal<SetCompanyPurchasingParams["purchasing"], CompanyPurchasingPolicyInput>>,
  Assert<Equal<Extract<CompanyPurchasingPolicy["payment"], { type: "standard_checkout" }>["billing_address"], OptionalAddress>>,
  Assert<Equal<Extract<CompanyPurchasingPolicyInput["payment"], { type: "standard_checkout" }>["billing_address"], PostalAddressInput | null>>,
  Assert<Equal<keyof CompanyPurchasingPolicy, "payment" | "allowed_payment_option_ids" | "purchase_order_number_required">>,
  Assert<Equal<CompanyPurchasingPolicy["allowed_payment_option_ids"], string[]>>,
  Assert<Equal<CompanyPaymentPolicy["type"], "standard_checkout" | "on_account_net" | "on_account_due_on_receipt">>,
  Assert<Equal<Extract<CompanyPaymentPolicy, { type: "on_account_net" }>["term"], Days>>,
  Assert<Equal<Parameters<Location["setPurchasing"]>[0], SetCompanyPurchasingParams>>,
  Assert<Equal<Awaited<ReturnType<Location["setPurchasing"]>>, CompanyLocation>>,
  Assert<Equal<Parameters<Companies["setPurchasing"]>[0], SetCompanyPurchasingParams>>,
  Assert<Equal<Awaited<ReturnType<Companies["setPurchasing"]>>, Company>>,
  Assert<Equal<Company["purchasing"], CompanyPurchasingPolicy>>,
  Assert<Equal<CompanyLocation["purchasing"], CompanyPurchasingPolicy>>,
  Assert<Missing<CompanyLocation, "commerce">>,
  Assert<Missing<Location, "setCommercePolicy">>,
  Assert<Missing<Companies, "minimumProgress">>,
];
