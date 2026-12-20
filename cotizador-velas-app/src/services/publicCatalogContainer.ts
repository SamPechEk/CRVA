import { configured, env } from "../config/env";
import type { IPublicCatalogReader } from "../ports/publicCatalog.port";
let reader: Promise<IPublicCatalogReader> | null = null;
export function publicCatalogReader(): Promise<IPublicCatalogReader> {
  if (!reader)
    reader = (async () => {
      let demo = false;
      try {
        demo = sessionStorage.getItem("velas-demo") === "true";
      } catch {}
      if (configured && env.VITE_DATA_PROVIDER !== "demo" && !demo)
        return (
          await import("../adapters/firebase/publicCatalog.reader")
        ).firebasePublicCatalogReader();
      return (await import("../adapters/local/publicCatalog.adapter"))
        .localPublicCatalogReader;
    })().catch((error) => {
      reader = null;
      throw error;
    });
  return reader;
}
