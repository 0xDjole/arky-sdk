import type { createArky, CreateShippingProfileParams, FindShippingProfilesParams, ShippingMethod, ShippingProfileStatus, UpdateShippingProfileParams, ShippingProfile, ShippingRate, ShippingRateInput, SpaceRecordByKeyParams, UpdateShippingMethodParams } from "arky-sdk";
import type { SpaceRecordByKeyParams as PublicKey } from "arky-sdk/types";

type True<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Space = ReturnType<typeof createArky>["space"];

export type ShippingProfileContracts = [
  True<Equal<PublicKey, SpaceRecordByKeyParams>>,
  True<Equal<Parameters<Space["shippingProfile"]["getByKey"]>[0], SpaceRecordByKeyParams>>,
  True<Equal<Awaited<ReturnType<Space["shippingProfile"]["getByKey"]>>, ShippingProfile>>,
  True<Equal<keyof ShippingProfile, "id" | "space_id" | "key" | "status" | "created_at" | "updated_at">>,
  True<Equal<ShippingProfileStatus, { type: "active" } | { type: "archived" }>>,
  True<RequiredField<CreateShippingProfileParams, "status">>,
  True<Equal<CreateShippingProfileParams["status"], ShippingProfileStatus>>,
  True<Equal<UpdateShippingProfileParams["status"], ShippingProfileStatus | undefined>>,
  True<Equal<NonNullable<FindShippingProfilesParams["status"]>, "active" | "archived">>,
  True<Equal<NonNullable<FindShippingProfilesParams["sort_field"]>, "created_at" | "updated_at">>,
  True<Equal<NonNullable<FindShippingProfilesParams["sort_direction"]>, "asc" | "desc">>,
  True<RequiredField<SpaceRecordByKeyParams, "key">>,
  True<RequiredField<CreateShippingProfileParams, "id">>,
  True<Equal<ShippingMethod["rates"], ShippingRate[]>>,
  True<Equal<UpdateShippingMethodParams["rates"], ShippingRateInput[] | undefined>>,
  True<"shippingRate" extends keyof Space ? false : true>,
  True<"taxRule" extends keyof Space ? false : true>,
];
