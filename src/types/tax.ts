import type { EpochMilliseconds } from "./time";
import type { ZoneArea } from "./market";
import type { Money, OptionalText, Schedule, SortDirection, TaxRate } from "./common";

export type TaxCalculation =
  | { type: "percentage"; rate: TaxRate }
  | { type: "compound_percentage"; rate: TaxRate }
  | { type: "fixed_per_unit"; amounts: Money[] };

export interface TaxComponent {
  id: string;
  title: string;
  code: OptionalText;
  calculation: TaxCalculation;
}

export type TaxTreatment =
  | { type: "rates"; components: TaxComponent[] }
  | { type: "zero_rated"; reason: string }
  | { type: "exempt"; reason: string }
  | { type: "not_taxable"; reason: string }
  | { type: "not_collecting"; reason: string };

export interface TaxRule {
  id: string;
  areas: ZoneArea[];
  treatment: TaxTreatment;
  schedule: Schedule;
}

export type TaxCategoryStatus = { type: "active" } | { type: "archived" };

export interface TaxCategory {
  id: string;
  space_id: string;
  key: string;
  rules: TaxRule[];
  status: TaxCategoryStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindTaxCategoriesParams {
  space_id: string;
  key?: string;
  status?: TaxCategoryStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface TaxCategoryFindParams extends FindTaxCategoriesParams {
  index: string;
}

export interface CreateTaxCategoryParams {
  space_id: string;
  id: string;
  key: string;
  rules: TaxRule[];
  status: TaxCategoryStatus;
}

export interface UpdateTaxCategoryParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  rules?: TaxRule[];
  status?: TaxCategoryStatus;
}

export interface DeleteTaxCategoryParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
