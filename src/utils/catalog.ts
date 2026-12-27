import type { CatalogAccess, CatalogAccessPriceList, CatalogItemType } from "../types/price";

export function preferredCatalogPriceList(
  access: Pick<CatalogAccess, "price_lists"> | null | undefined,
  itemType: CatalogItemType,
): CatalogAccessPriceList | null {
  if (!access) return null;
  const matching = access.price_lists.filter((candidate) => candidate.item_type === itemType);
  return matching.find((candidate) => candidate.level.type === "buy") ?? matching[0] ?? null;
}

export function canBrowseCatalog(
  access: Pick<CatalogAccess, "browse" | "price_lists"> | null | undefined,
  itemType: CatalogItemType,
): boolean {
  if (!access) return false;
  return access.browse.includes(itemType) || access.price_lists.some((candidate) => candidate.item_type === itemType);
}
