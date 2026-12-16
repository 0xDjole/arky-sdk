import type {
  createArky,
  FindMarketsParams,
  FindPaymentOptionsParams,
  FindTenantLocationsParams,
  CreateTenantLocationParams,
  UpdateTenantLocationParams,
  UpdateMarketParams,
  PostalAddressInput,
  Market,
  MarketStatus,
  PaginatedResponse,
  TenantLocation,
  TenantLocationStatus,
  TenantRecordParams,
  TenantRecordByKeyParams,
  LocationCountry,
  GetCountryParams,
  ClientPaymentOption,
  SpaceSetup,
  SetupSeller,
  SetupSignIn,
  FiscalJurisdiction,
  CroatiaOnlineFiscalDevice,
  RepublikaSrpskaOnlineFiscalDevice,
  SetTenantLocationFiscalParams,
  TenantLocationFiscal,
  PostalAddress,
  Signup,
  Pin,
} from "arky-sdk";

type Arky = ReturnType<typeof createArky>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;

export type ConfigurationPages = [
  Assert<Missing<Arky["space"]["market"], "query">>,
  Assert<Missing<Arky["space"]["location"], "query">>,
  Assert<Missing<Arky["space"]["paymentOption"], "query">>,
  Assert<Equal<Parameters<Arky["space"]["market"]["get"]>[0], TenantRecordParams>>,
  Assert<Equal<Parameters<Arky["space"]["location"]["get"]>[0], TenantRecordParams>>,
  Assert<Equal<NonNullable<FindMarketsParams["status"]>, MarketStatus["type"]>>,
  Assert<Equal<NonNullable<FindTenantLocationsParams["status"]>, TenantLocationStatus["type"]>>,
  Assert<Equal<Parameters<Arky["space"]["market"]["getByKey"]>[0], TenantRecordByKeyParams>>,
  Assert<Equal<keyof TenantRecordByKeyParams, "space_id" | "key">>,
  Assert<Equal<Parameters<Arky["space"]["country"]["get"]>[0], GetCountryParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["country"]["find"]>>, PaginatedResponse<LocationCountry>>>,
  Assert<Missing<Arky["space"]["location"], "getCountries" | "getCountry" | "list">>,
  Assert<Missing<FindTenantLocationsParams, "query">>,
  Assert<Equal<FindTenantLocationsParams["key"], string | undefined>>,
  Assert<Equal<NonNullable<FindTenantLocationsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindMarketsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindPaymentOptionsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<RequiredField<CreateTenantLocationParams, "address">>,
  Assert<Equal<CreateTenantLocationParams["address"], PostalAddressInput>>,
  Assert<Equal<RequiredField<UpdateTenantLocationParams, "address">, false>>,
  Assert<Missing<UpdateMarketParams, "tax_mode">>,
  Assert<Equal<TenantLocation["fiscal"], TenantLocationFiscal>>,
  Assert<Equal<TenantLocationFiscal, { type: "not_fiscal" } | { type: "croatia"; online_fiscal_device: CroatiaOnlineFiscalDevice } | { type: "republika_srpska"; online_fiscal_device: RepublikaSrpskaOnlineFiscalDevice } | { type: "serbia" } | { type: "fbih2009" } | { type: "fbih2026" } | { type: "brcko" }>>,
  Assert<Equal<FiscalJurisdiction, "croatia" | "fbih2009" | "fbih2026" | "republika_srpska" | "brcko" | "serbia">>,
  Assert<Equal<CroatiaOnlineFiscalDevice, { type: "none" } | { type: "device"; fiscal_device_id: string }>>,
  Assert<Equal<RepublikaSrpskaOnlineFiscalDevice, { type: "none" } | { type: "device"; fiscal_device_id: string }>>,
  Assert<Equal<Parameters<Arky["space"]["location"]["setFiscal"]>[0], SetTenantLocationFiscalParams>>,
  Assert<Equal<keyof SetTenantLocationFiscalParams, "space_id" | "id" | "expected_updated_at" | "fiscal">>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["location"]["setFiscal"]>>, TenantLocation>>,
  Assert<Missing<CreateTenantLocationParams, "fiscal">>,
  Assert<Missing<UpdateTenantLocationParams, "fiscal">>,
];

export type PublicSetup = [
  Assert<Equal<Awaited<ReturnType<Arky["space"]["setup"]>>, SpaceSetup>>,
  Assert<Equal<keyof SpaceSetup, "key" | "timezone" | "languages" | "payment_options" | "sign_in" | "seller">>,
  Assert<Equal<SpaceSetup["sign_in"], SetupSignIn[]>>,
  Assert<Equal<SpaceSetup["seller"], SetupSeller>>,
  Assert<Equal<SetupSeller, { type: "none" } | { type: "seller"; name: string; address: PostalAddress }>>,
  Assert<Equal<Extract<SetupSeller, { type: "seller" }>["address"]["country"], string>>,
  Assert<Equal<SetupSignIn, { type: "phone"; signup: Signup; pin: Pin } | { type: "email"; signup: Signup; pin: Pin }>>,
  Assert<Equal<Signup, { type: "open" } | { type: "invited" }>>,
  Assert<Equal<Pin, { type: "none" } | { type: "required" }>>,
  Assert<Equal<SpaceSetup["languages"], string[]>>,
  Assert<Equal<SpaceSetup["payment_options"], ClientPaymentOption[]>>,
  Assert<Missing<ClientPaymentOption, "configuration" | "status" | "space_id">>,
];

export const market: FindMarketsParams = { space_id: "5c9e1a37-8d24-4f60-b3a5-0e7f2c4d6b18", currency: "eur", status: "active", limit: 1, cursor: "opaque" };
export const location: FindTenantLocationsParams = { space_id: market.space_id, key: "warehouse", status: "archived", sort_field: "updated_at" };
export const provider: FindPaymentOptionsParams = { space_id: market.space_id, type_name: "stripe", status: "disabled", cursor: "opaque" };
