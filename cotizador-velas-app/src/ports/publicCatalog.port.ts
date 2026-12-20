import type {
  PublicCatalogConfig,
  PublicCatalogData,
} from "../domain/publicCatalog";
export interface IPublicCatalogReader {
  load(): Promise<PublicCatalogData>;
}
export interface IPublicCatalogPublisher {
  status(): Promise<PublicCatalogConfig | null>;
  publishAll(): Promise<{
    publishedCount: number;
    updatedAt: string;
    skipped?: string[];
  }>;
}
