import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
function publicBoundaryAudit(): Plugin {
  return {
    name: "public-catalog-boundary-audit",
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter(
        (item) => item.type === "chunk",
      );
      const starts = chunks.filter(
        (item) =>
          item.isEntry ||
          /src\/adapters\/(firebase\/publicCatalog[.]reader|local\/publicCatalog[.]adapter)[.]ts$/.test(
            (item.facadeModuleId ?? "").replaceAll("\\", "/"),
          ),
      );
      const reached = new Set<string>();
      const visit = (name: string) => {
        if (reached.has(name)) return;
        reached.add(name);
        const chunk = chunks.find((item) => item.fileName === name);
        chunk?.imports.forEach(visit);
      };
      starts.forEach((chunk) => visit(chunk.fileName));
      const safe = new Set([
        "main.tsx",
        "App.tsx",
        "pages/PublicCatalogPage.tsx",
        "components/common/CandleMedia.tsx",
        "components/layout/DeveloperCredit.tsx",
        "theme/ThemeProvider.tsx",
        "theme/ThemeToggle.tsx",
        "domain/publicCatalog.ts",
        "config/env.ts",
        "services/publicCatalogContainer.ts",
        "adapters/firebase/publicCatalog.reader.ts",
        "adapters/local/publicCatalog.adapter.ts",
        "generated/publicCatalogDemo.json",
      ]);
      const modules = chunks
        .filter((item) => reached.has(item.fileName))
        .flatMap((item) => Object.keys(item.modules))
        .map((id) => id.replaceAll("\\", "/"))
        .filter((id) => !id.includes("/node_modules/") && id.includes("/src/"))
        .map((id) => id.split("/src/").at(-1)!)
        .filter((id) => !id.endsWith(".css"));
      const privateModules = [
        ...new Set(modules.filter((id) => !safe.has(id))),
      ];
      this.emitFile({
        type: "asset",
        fileName: ".audit/public-boundary.json",
        source: JSON.stringify({
          privateModules,
          modules: [...new Set(modules)],
          chunks: [...reached],
        }),
      });
    },
  };
}
export default defineConfig({
  plugins: [react(), publicBoundaryAudit()],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          charts: ["recharts"],
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore"],
        },
      },
    },
  },
});
