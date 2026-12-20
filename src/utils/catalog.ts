import type { CatalogAccess, CatalogAccessTier, CatalogItemType } from "../types/price";

export function preferredCatalogTier(
  access: CatalogAccess | null | undefined,
  itemType: CatalogItemType,
): CatalogAccessTier | null {
  if (!access) return null;
  const matching = access.tiers.filter((candidate) => candidate.item_type === itemType);
  return (
    matching.find((candidate) => candidate.level.type === "buy") ??
    matching.find((candidate) => candidate.level.type === "see_prices") ??
    matching[0] ??
    null
  );
}
