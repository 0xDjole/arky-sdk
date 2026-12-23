import type { EpochMilliseconds } from "./time";
import type { OptionalText, PostalAddress, SortDirection, When } from "./common";
import type { ProductReference } from "./product";
import type { ReturnStatus } from "./return";

export type RentalEndCause =
  | { type: "access_changed" }
  | { type: "purchase_cancelled" }
  | { type: "subscription_ended" };

export type RentalStatus =
  | { type: "waiting" }
  | { type: "withdrawn"; withdrawn_at: EpochMilliseconds }
  | { type: "active"; grant_item_id: string }
  | {
      type: "ending_manual";
      grant_item_id: string;
      requested_at: EpochMilliseconds;
      reason: string;
      return_due: When;
    }
  | {
      type: "ending_platform";
      grant_item_id: string;
      requested_at: EpochMilliseconds;
      cause: RentalEndCause;
    }
  | {
      type: "closed_manual";
      grant_item_id: string;
      requested_at: EpochMilliseconds;
      reason: string;
      return_due: When;
      closed_at: EpochMilliseconds;
    }
  | {
      type: "closed_platform";
      grant_item_id: string;
      requested_at: EpochMilliseconds;
      cause: RentalEndCause;
      closed_at: EpochMilliseconds;
    };

export interface Rental {
  id: string;
  space_id: string;
  grant_id: string;
  grant_version_id: string;
  variant_id: string;
  status: RentalStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface RentalTerms {
  product_id: string;
  variant_id: string;
  quantity: number;
  inventory_item_id: string;
  product_key: string;
  variant_sku: string | null;
}

export interface RentalDetail {
  rental: Rental;
  terms: RentalTerms;
  product: ProductReference | null;
  units: UserRentalUnit[];
}

export type RentalListItem = Rental & { product: ProductReference | null; variant_sku: string | null; quantity: number; units: UserRentalUnit[] };

export type RentalReplacementMethod =
  | { type: "delivery"; destination: PostalAddress }
  | { type: "pickup" };

export interface RentalReplacement {
  predecessor_inventory_unit_id: string;
  predecessor_fulfillment_line_id: string;
  predecessor_unit_index: number;
  overlap_authorized: boolean;
}

export type RentalCommand =
  | {
      type: "request_replacement";
      fulfillment_id: string;
      fulfillment_line_id: string;
      replacement: RentalReplacement;
      location_id: string;
      method: RentalReplacementMethod;
    }
  | { type: "end"; reason: string; return_due: When }
  | { type: "close" }
  | { type: "resume" }
  | { type: "cancel_issue"; fulfillment_id: string; fulfillment_line_id: string };

export interface GetRentalParams {
  space_id: string;
  id: string;
}

export interface FindRentalsBySearchParams {
  space_id: string;
  ids?: never;
  grant_ids?: string[];
  company_id?: string;
  company_location_id?: string;
  status?: RentalStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface RentalFindParams extends Omit<FindRentalsBySearchParams, "ids"> {
  index: string;
}

export interface FindRentalsByIdsParams {
  space_id: string;
  ids: string[];
  grant_ids?: never;
  company_id?: never;
  company_location_id?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindRentalsParams = FindRentalsBySearchParams | FindRentalsByIdsParams;

export interface ActOnRentalParams extends GetRentalParams {
  expected_updated_at: EpochMilliseconds;
  command: RentalCommand;
}

export type UserRentalStatus =
  | { type: "waiting" }
  | { type: "withdrawn"; withdrawn_at: EpochMilliseconds }
  | { type: "active"; grant_item_id: string }
  | {
      type: "ending";
      grant_item_id: string;
      requested_at: EpochMilliseconds;
      return_due: When;
    }
  | { type: "closed"; grant_item_id: string; closed_at: EpochMilliseconds };

export type UserRentalUnitDelivery =
  | {
      type: "allocated";
      fulfillment_id: string;
      fulfillment_line_id: string;
      unit_index: number;
    }
  | {
      type: "sent";
      fulfillment_id: string;
      fulfillment_line_id: string;
      unit_index: number;
      sent_at: EpochMilliseconds;
    }
  | {
      type: "delivered";
      fulfillment_id: string;
      fulfillment_line_id: string;
      unit_index: number;
      sent_at: EpochMilliseconds;
      delivered_at: EpochMilliseconds;
    };

export type RentalReturnDisposition = "restocked" | "written_off";

export type RentalReturnState =
  | { type: "awaiting_receipt" }
  | { type: "awaiting_inspection"; received_at: EpochMilliseconds }
  | { type: "inspected"; inspected_at: EpochMilliseconds; disposition: RentalReturnDisposition }
  | { type: "missing" }
  | { type: "cancelled" }
  | { type: "declined" };

export interface UserRentalUnitReturn {
  return_id: string;
  status: ReturnStatus;
  state: RentalReturnState;
}

export interface UserRentalUnit {
  inventory_unit_id: string;
  asset_tag: string;
  manufacturer_serial: OptionalText;
  deliveries: UserRentalUnitDelivery[];
  returns: UserRentalUnitReturn[];
}

export interface UserRental {
  id: string;
  grant_id: string;
  product_key: string;
  product: ProductReference | null;
  variant_sku: string | null;
  quantity: number;
  status: UserRentalStatus;
  units: UserRentalUnit[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

interface FindUserRentalsPage {
  limit?: number;
  cursor?: string | null;
}

export type FindUserRentalsParams = FindUserRentalsPage & { space_id: string } & (
    | { grant_ids: string[]; company_id?: string; company_location_id?: string }
    | { grant_ids?: string[]; company_id: string; company_location_id?: string }
    | { grant_ids?: string[]; company_id?: string; company_location_id: string }
  );

export type ClientRentalFindParams = FindUserRentalsParams &
  Pick<RentalFindParams, "index" | "status" | "sort_field" | "sort_direction">;

export interface GetUserRentalParams {
  space_id: string;
  id: string;
}
