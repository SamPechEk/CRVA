import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const result = await build({
  entryPoints: [
    fileURLToPath(new URL("publicCatalogDemoSource.ts", import.meta.url)),
  ],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { publicCatalogDemo } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].text).toString("base64")
);
const file = new URL(
  "../src/generated/publicCatalogDemo.json",
  import.meta.url,
);
let current = "";
try {
  current = await readFile(file, "utf8");
} catch {}
const checking = process.argv.includes("--check");
const timestamp =
  checking && current
    ? JSON.parse(current).config.updatedAt
    : new Date().toISOString();
const expected = JSON.stringify(publicCatalogDemo(timestamp), null, 2) + "\n";
if (checking) {
  if (current.replaceAll("\r\n", "\n") !== expected) {
    console.error(
      "Regenera la proyección pública de la semilla: npm run catalog:generate",
    );
    process.exitCode = 1;
  } else
    console.log(
      "Demo público verificado: sólo campos seguros, precios del dominio.",
    );
} else {
  await mkdir(new URL(".", file), { recursive: true });
  await writeFile(file, expected, "utf8");
  console.log(
    "Proyección pública de la semilla generada sin costos ni recetas.",
  );
}
