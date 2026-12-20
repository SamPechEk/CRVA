import { seedV4 } from "../src/domain/seedV4";
import {
  projectPublicModel,
  projectPublicConfig,
  publicPublicationIssues,
} from "../src/domain/publicCatalogProjection";
export function publicCatalogDemo(updatedAt: string) {
  return {
    items: seedV4.models
      .filter(
        (model) =>
          model.isActive &&
          !publicPublicationIssues(model, seedV4.materials, seedV4.settings!)
            .length,
      )
      .map((model, index) =>
        projectPublicModel(
          { ...model, publicCatalogVisible: true, publicSortOrder: index },
          seedV4.materials,
          seedV4.settings!,
          updatedAt,
        ),
      ),
    config: projectPublicConfig(seedV4.settings!, updatedAt),
  };
}
