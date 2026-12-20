import {
  doc,
  getDoc,
  getDocs,
  collection,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import type { Repositories } from "../../ports/repositories.port";
import type { IPublicCatalogPublisher } from "../../ports/publicCatalog.port";
import type { CandleModel, Material, Settings } from "../../domain/types";
import {
  projectPublicModel,
  projectPublicConfig,
  publicPublicationIssues,
} from "../../domain/publicCatalogProjection";
import { publicCatalogConfigSchema } from "../../domain/publicCatalog";

export function publicModelOperation(
  model: CandleModel,
  materials: Material[],
  settings: Settings,
  updatedAt: string,
) {
  return model.isActive && model.publicCatalogVisible
    ? projectPublicModel(model, materials, settings, updatedAt)
    : null;
}
export function firestorePublicCatalogPublisher(
  db: Firestore,
  repos: () => Repositories,
): IPublicCatalogPublisher {
  return {
    async status() {
      const snapshot = await getDoc(doc(db, "publicCatalog", "_config"));
      return snapshot.exists()
        ? publicCatalogConfigSchema.parse(snapshot.data())
        : null;
    },
    async publishAll() {
      const r = repos();
      const [models, materials, settings, previous] = await Promise.all([
        r.models.list(),
        r.materials.list(),
        r.settings.get(),
        getDocs(collection(db, "publicCatalog")),
      ]);
      if (!settings)
        throw Error("Configura los parámetros antes de publicar el catálogo");
      const updatedAt = new Date().toISOString();
      // Validate every DTO before the first write. Each set replaces the entire public document.
      const candidates = models.filter(
        (model) => model.isActive && model.publicCatalogVisible,
      );
      const skipped = candidates.flatMap((model) => {
        const issues = publicPublicationIssues(model, materials, settings);
        return issues.length ? [`${model.name}: ${issues.join(". ")}`] : [];
      });
      const visible = candidates
        .filter(
          (model) =>
            !publicPublicationIssues(model, materials, settings).length,
        )
        .map((model) =>
          projectPublicModel(model, materials, settings, updatedAt),
        );
      const config = projectPublicConfig(settings, updatedAt);
      const ids = new Set(visible.map((item) => item.modelId));
      const operations = [
        ...previous.docs
          .filter((item) => item.id !== "_config" && !ids.has(item.id))
          .map((item) => ({ id: item.id, value: null })),
        ...visible.map((value) => ({ id: value.modelId, value })),
      ];
      // Spark-compatible bounded batches; the timestamp advances only after all pages succeed.
      for (let start = 0; start < operations.length; start += 400) {
        const batch = writeBatch(db);
        for (const operation of operations.slice(start, start + 400)) {
          const ref = doc(db, "publicCatalog", operation.id);
          if (operation.value) batch.set(ref, operation.value);
          else batch.delete(ref);
        }
        if (start + 400 >= operations.length)
          batch.set(doc(db, "publicCatalog", "_config"), config);
        await batch.commit();
      }
      if (!operations.length)
        await writeBatch(db)
          .set(doc(db, "publicCatalog", "_config"), config)
          .commit();
      return { publishedCount: visible.length, updatedAt, skipped };
    },
  };
}
