import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { env } from "../../config/env";
import {
  publicCatalogItemSchema,
  parsePublicCatalogConfig,
} from "../../domain/publicCatalog";
import type { IPublicCatalogReader } from "../../ports/publicCatalog.port";

export function firebasePublicCatalogReader(): IPublicCatalogReader {
  // A separate app and memory-only cache. No Auth import, private client, or operator IndexedDB.
  const name = "crva-public-catalog";
  const existing = getApps().find((app) => app.name === name);
  const app =
    existing ??
    initializeApp(
      {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      },
      name,
    );
  const db = getFirestore(app);
  if (!existing && env.VITE_USE_FIREBASE_EMULATORS === "true")
    connectFirestoreEmulator(db, "127.0.0.1", 8787);
  return {
    async load() {
      const [items, config] = await Promise.all([
        getDocs(
          query(
            collection(db, "publicCatalog"),
            where("isVisible", "==", true),
          ),
        ),
        getDoc(doc(db, "publicCatalog", "_config")),
      ]);
      return {
        items: items.docs.map((item) =>
          publicCatalogItemSchema.parse(item.data()),
        ),
        config: config.exists()
          ? parsePublicCatalogConfig(config.data())
          : null,
      };
    },
  };
}
