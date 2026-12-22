import type { EpochMilliseconds } from "./time";
import type { CollectionRecordField } from "./field";
import type { Currency, PostalAddress, PostalAddressInput, SortDirection, TaxMode } from "./common";

import type { OptionalText } from "./invoice";

export type SellerTax =
  | { type: "none" }
  | { type: "vat_registered"; tax_id: string; vat_id: string }
  | { type: "tax_id"; tax_id: string };

export type SellerPaymentReference = { type: "plain" } | { type: "model97" } | { type: "creditor" };
export type SellerBankAccount =
  | { type: "none" }
  | { type: "account"; bank: string; account: string; reference: SellerPaymentReference };

export type SellerInvoicing =
  | { type: "none" }
  | { type: "outside" }
  | { type: "platform"; bank_account: SellerBankAccount; invoice_footer: OptionalText };

export interface MarketSeller {
  name: string;
  address: PostalAddress;
  timezone: string;
  tax: SellerTax;
  invoicing: SellerInvoicing;
}


export interface Market {
  id: string;
  space_id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  seller: MarketSeller;
  payment_option_ids: string[];
  fields: CollectionRecordField[];
  countries: string[];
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

export type LocationStatus =
  | { type: "active" }
  | { type: "archived" };

export type LocationEditableStatus = LocationStatus;

export type FiscalJurisdiction =
  | "croatia"
  | "fbih2009"
  | "fbih2026"
  | "republika_srpska"
  | "brcko"
  | "serbia";

export type LocationFiscal =
  | { type: "not_fiscal" }
  | { type: "croatia" }
  | { type: "croatia_online"; fiscal_device_id: string }
  | { type: "republika_srpska" }
  | { type: "republika_srpska_online"; fiscal_device_id: string }
  | { type: "serbia" }
  | { type: "fbih2009" }
  | { type: "fbih2026" }
  | { type: "brcko" };

export interface Location {
  id: string;
  space_id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: CollectionRecordField[];
  fiscal: LocationFiscal;
  status: LocationStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SpaceRecordParams {
  space_id: string;
  id: string;
}

export interface SpaceRecordByKeyParams {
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
  seller: MarketSeller;
  fields: CollectionRecordField[];
  countries: string[];
}

export interface UpdateMarketParams {
  seller?: MarketSeller;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  payment_option_ids?: string[];
  fields?: CollectionRecordField[];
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

export interface FindLocationsParams {
  space_id: string;
  key?: string;
  status?: LocationStatus["type"];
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

export interface LocationFindParams extends FindLocationsParams {
  index: string;
}

export interface CreateLocationParams {
  space_id: string;
  id: string;
  key: string;
  address: PostalAddressInput;
  timezone: string;
  fields?: CollectionRecordField[];
  status?: LocationEditableStatus;
}

export interface UpdateLocationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  address?: PostalAddressInput;
  timezone?: string;
  fields?: CollectionRecordField[];
  status?: LocationEditableStatus;
}

export interface SetLocationFiscalParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fiscal: LocationFiscal;
}

export interface DeleteLocationParams {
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
