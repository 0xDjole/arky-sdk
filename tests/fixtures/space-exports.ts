import type * as Root from "arky-sdk";
import type * as Types from "arky-sdk/types";

type SpaceExports = [Root.Space, Root.SpaceRead, Root.SpaceType, Root.SpaceTypeName];
type Assert<T extends true> = T;
type Matches<T extends SpaceExports> = SpaceExports extends T ? true : false;

export type SpaceExportContracts = [
  Assert<Matches<[Types.Space, Types.SpaceRead, Types.SpaceType, Types.SpaceTypeName]>>,
];
