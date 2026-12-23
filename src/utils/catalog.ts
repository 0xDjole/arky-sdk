import type { CatalogAccess, CatalogAccessTier, CatalogItemType } from "../types/price";

export function preferredCatalogTier(
  access: Pick<CatalogAccess, "tiers"> | null | undefined,
  itemType: CatalogItemType,
): CatalogAccessTier | null {
  if (!access) return null;
  const matching = access.tiers.filter((candidate) => candidate.item_type === itemType);
  return matching.find((candidate) => candidate.level.type === "buy") ?? matching[0] ?? null;
}

export function canBrowseCatalog(
  access: Pick<CatalogAccess, "browse" | "tiers"> | null | undefined,
  itemType: CatalogItemType,
): boolean {
  if (!access) return false;
  return access.browse.includes(itemType) || access.tiers.some((candidate) => candidate.item_type === itemType);
}
