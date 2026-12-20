import demo from "../../generated/publicCatalogDemo.json";
import {
  publicCatalogItemSchema,
  parsePublicCatalogConfig,
  type PublicCatalogData,
} from "../../domain/publicCatalog";
import type { IPublicCatalogReader } from "../../ports/publicCatalog.port";
export const publicCatalogLocalKey = "velas_public_catalog_v1";
export function parseLocalPublicCatalog(raw: unknown): PublicCatalogData {
  const data = raw as PublicCatalogData;
  return {
    items: data.items.map((item) => publicCatalogItemSchema.parse(item)),
    config: data.config ? parsePublicCatalogConfig(data.config) : null,
  };
}
export function readLocalPublicCatalog(): PublicCatalogData {
  // This key contains public DTOs only. Never read the internal demo database here.
  let value: string | null = null;
  try {
    value = localStorage.getItem(publicCatalogLocalKey);
  } catch {}
  return parseLocalPublicCatalog(
    value ? JSON.parse(value) : structuredClone(demo),
  );
}
export function storeLocalPublicCatalog(value: PublicCatalogData) {
  localStorage.setItem(
    publicCatalogLocalKey,
    JSON.stringify(parseLocalPublicCatalog(value)),
  );
}
export const localPublicCatalogReader: IPublicCatalogReader = {
  async load() {
    const data = readLocalPublicCatalog();
    return { ...data, items: data.items.filter((item) => item.isVisible) };
  },
};
