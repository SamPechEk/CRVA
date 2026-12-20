import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const result = await build({
  entryPoints: [fileURLToPath(new URL("src/manual/content.ts", root))],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { manualMarkdown } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].text).toString("base64")
);
const file = new URL("../../docs/MANUAL_DE_USUARIO.md", import.meta.url);
const expected = manualMarkdown();
if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = await readFile(file, "utf8");
  } catch {}
  if (current.replaceAll("\r\n", "\n") !== expected) {
    console.error(
      "El manual Markdown está desactualizado. Ejecuta npm run manual:generate.",
    );
    process.exitCode = 1;
  } else console.log("Manual web y Markdown sincronizados.");
} else {
  await mkdir(new URL(".", file), { recursive: true });
  await writeFile(file, expected, "utf8");
  console.log("Generado docs/MANUAL_DE_USUARIO.md desde la fuente compartida.");
}
