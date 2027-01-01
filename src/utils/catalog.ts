import type { CatalogAccess, CatalogItemType } from "../types/price";

export function canBrowseCatalog(
  access: Pick<CatalogAccess, "browse" | "price_lists"> | null | undefined,
  itemType: CatalogItemType,
): boolean {
  if (!access) return false;
  return access.browse.includes(itemType) || access.price_lists.some((candidate) => candidate.item_type === itemType);
}
