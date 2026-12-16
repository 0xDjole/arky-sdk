import type { EpochMilliseconds } from "./time";
import type { Field } from "./field";
import type { Currency, PostalAddress, PostalAddressInput, SortDirection, TaxMode } from "./common";

export type MarketStatus = { type: "active" } | { type: "deleting" };

export interface Market {
  id: string;
  space_id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
  fields: Field[];
  countries: string[];
  status: MarketStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type SalesChannelStatus = { type: "active" } | { type: "archived" };

export interface SalesChannel {
  id: string;
  space_id: string;
  key: string;
  market_ids: string[];
  status: SalesChannelStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ZoneArea =
  | { type: "country"; country: string }
  | { type: "state"; country: string; state: string }
  | { type: "postal_code"; country: string; postal_code: string }
  | { type: "postal_code_prefix"; country: string; prefix: string };

export interface Zone {
  id: string;
  space_id: string;
  market_id: string;
  key: string;
  areas: ZoneArea[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type TenantLocationStatus =
  | { type: "active" }
  | { type: "archived" }
  | { type: "deleting" };

export type TenantLocationEditableStatus = Exclude<TenantLocationStatus, { type: "deleting" }>;

export type FiscalJurisdiction =
  | "croatia"
  | "fbih2009"
  | "fbih2026"
  | "republika_srpska"
  | "brcko"
  | "serbia";

export type CroatiaOnlineFiscalDevice =
  | { type: "none" }
  | { type: "device"; fiscal_device_id: string };

export type RepublikaSrpskaOnlineFiscalDevice =
  | { type: "none" }
  | { type: "device"; fiscal_device_id: string };

export type TenantLocationFiscal =
  | { type: "not_fiscal" }
  | { type: "croatia"; online_fiscal_device: CroatiaOnlineFiscalDevice }
  | { type: "republika_srpska"; online_fiscal_device: RepublikaSrpskaOnlineFiscalDevice }
  | { type: "serbia" }
  | { type: "fbih2009" }
  | { type: "fbih2026" }
  | { type: "brcko" };

export interface TenantLocation {
  id: string;
  space_id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: Field[];
  fiscal: TenantLocationFiscal;
  status: TenantLocationStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantRecordParams {
  space_id: string;
  id: string;
}

export interface TenantRecordByKeyParams {
  space_id: string;
  key: string;
}

export interface GetZoneByKeyParams {
  space_id: string;
  market_id: string;
  key: string;
}

export interface FindMarketsParams {
  space_id: string;
  key?: string;
  currency?: Currency;
  status?: MarketStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CreateMarketParams {
  space_id: string;
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  fields: Field[];
  countries: string[];
}

export interface UpdateMarketParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  payment_option_ids?: string[];
  fields?: Field[];
  countries?: string[];
}

export interface DeleteMarketParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindSalesChannelsParams {
  space_id: string;
  key?: string;
  status?: SalesChannelStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CreateSalesChannelParams {
  space_id: string;
  id: string;
  key: string;
  market_ids: string[];
  status: SalesChannelStatus;
}

export interface UpdateSalesChannelParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  market_ids: string[];
  status: SalesChannelStatus;
}

export interface DeleteSalesChannelParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindZonesParams {
  space_id: string;
  market_id?: string;
  key?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CreateZoneParams {
  space_id: string;
  id: string;
  market_id: string;
  key: string;
  areas: ZoneArea[];
}

export interface UpdateZoneParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  areas?: ZoneArea[];
}

export interface DeleteZoneParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindTenantLocationsParams {
  space_id: string;
  key?: string;
  status?: TenantLocationStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface MarketFindParams extends FindMarketsParams {
  index: string;
}

export interface SalesChannelFindParams extends FindSalesChannelsParams {
  index: string;
}

export interface ZoneFindParams extends FindZonesParams {
  index: string;
}

export interface TenantLocationFindParams extends FindTenantLocationsParams {
  index: string;
}

export interface CreateTenantLocationParams {
  space_id: string;
  id: string;
  key: string;
  address: PostalAddressInput;
  timezone: string;
  fields?: Field[];
  status?: TenantLocationEditableStatus;
}

export interface UpdateTenantLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  address?: PostalAddressInput;
  timezone?: string;
  fields?: Field[];
  status?: TenantLocationEditableStatus;
}

export interface SetTenantLocationFiscalParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fiscal: TenantLocationFiscal;
}

export interface DeleteTenantLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface LocationState {
  code: string;
  name: string;
}

export interface GetCountryParams {
  code: string;
}

export interface LocationCountry {
  code: string;
  name: string;
  states: LocationState[];
}
