import type {
  createArky,
  FindMarketsParams,
  FindPaymentOptionsParams,
  FindLocationsParams,
  CreateLocationParams,
  UpdateLocationParams,
  UpdateMarketParams,
  PostalAddressInput,
  PublicMarket,
  PaginatedResponse,
  Location,
  LocationStatus,
  MarketStatus,
  SpaceRecordParams,
  SpaceRecordByKeyParams,
  LocationCountry,
  GetCountryParams,
  ClientPaymentOption,
  SpaceSetup,
  SetupSeller,
  SetupSignIn,
  FiscalJurisdiction,
  SetLocationFiscalParams,
  LocationFiscal,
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
  Assert<Equal<Parameters<Arky["space"]["market"]["get"]>[0], SpaceRecordParams>>,
  Assert<Equal<Parameters<Arky["space"]["location"]["get"]>[0], SpaceRecordParams>>,
  Assert<Equal<NonNullable<FindMarketsParams["status"]>, MarketStatus["type"]>>,
  Assert<Equal<Parameters<Arky["space"]["location"]["getByKey"]>[0], SpaceRecordByKeyParams>>,
  Assert<Equal<Parameters<Arky["space"]["paymentOption"]["getByKey"]>[0], SpaceRecordByKeyParams>>,
  Assert<Equal<NonNullable<FindLocationsParams["status"]>, LocationStatus["type"]>>,
  Assert<Equal<Parameters<Arky["space"]["market"]["getByKey"]>[0], SpaceRecordByKeyParams>>,
  Assert<Equal<keyof SpaceRecordByKeyParams, "space_id" | "key">>,
  Assert<Equal<Parameters<Arky["space"]["country"]["get"]>[0], GetCountryParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["country"]["find"]>>, PaginatedResponse<LocationCountry>>>,
  Assert<Missing<Arky["space"]["location"], "getCountries" | "getCountry" | "list">>,
  Assert<Missing<FindLocationsParams, "query">>,
  Assert<Equal<FindLocationsParams["key"], string | undefined>>,
  Assert<Equal<NonNullable<FindLocationsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindMarketsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindPaymentOptionsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<RequiredField<CreateLocationParams, "address">>,
  Assert<Equal<CreateLocationParams["address"], PostalAddressInput>>,
  Assert<Equal<RequiredField<UpdateLocationParams, "address">, false>>,
  Assert<Missing<UpdateMarketParams, "tax_mode">>,
  Assert<Equal<Location["fiscal"], LocationFiscal>>,
  Assert<Equal<LocationFiscal, { type: "not_fiscal" } | { type: "croatia" } | { type: "croatia_online"; fiscal_device_id: string } | { type: "republika_srpska" } | { type: "republika_srpska_online"; fiscal_device_id: string } | { type: "serbia" } | { type: "fbih2009" } | { type: "fbih2026" } | { type: "brcko" }>>,
  Assert<Equal<FiscalJurisdiction, "croatia" | "fbih2009" | "fbih2026" | "republika_srpska" | "brcko" | "serbia">>,
  Assert<Equal<Parameters<Arky["space"]["location"]["setFiscal"]>[0], SetLocationFiscalParams>>,
  Assert<Equal<keyof SetLocationFiscalParams, "space_id" | "id" | "expected_updated_at" | "fiscal">>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["location"]["setFiscal"]>>, Location>>,
  Assert<Missing<CreateLocationParams, "fiscal">>,
  Assert<Missing<UpdateLocationParams, "fiscal">>,
];

export type PublicSetup = [
  Assert<Equal<Awaited<ReturnType<Arky["space"]["setup"]>>, SpaceSetup>>,
  Assert<Equal<keyof SpaceSetup, "key" | "payment_options" | "sign_in">>,
  Assert<Equal<SpaceSetup["sign_in"], SetupSignIn[]>>,
  Assert<Equal<PublicMarket["seller"], SetupSeller>>,
  Assert<Equal<SetupSeller, { type: "none" } | { type: "seller"; name: string; address: PostalAddress }>>,
  Assert<Equal<Extract<SetupSeller, { type: "seller" }>["address"]["country"], string>>,
  Assert<Equal<SetupSignIn, { type: "phone"; signup: Signup; pin: Pin } | { type: "email"; signup: Signup; pin: Pin }>>,
  Assert<Equal<Signup, { type: "open" } | { type: "invited" }>>,
  Assert<Equal<Pin, { type: "none" } | { type: "required" }>>,
  Assert<Missing<SpaceSetup, "languages" | "timezone" | "seller">>,
  Assert<Equal<SpaceSetup["payment_options"], ClientPaymentOption[]>>,
  Assert<Missing<ClientPaymentOption, "configuration" | "status" | "space_id">>,
];

export const market: FindMarketsParams = { space_id: "5c9e1a37-8d24-4f60-b3a5-0e7f2c4d6b18", currency: "eur", limit: 1, cursor: "opaque" };
export const location: FindLocationsParams = { space_id: market.space_id, key: "warehouse", status: "archived", sort_field: "updated_at" };
export const provider: FindPaymentOptionsParams = { space_id: market.space_id, type_name: "stripe", status: "disabled", cursor: "opaque" };
