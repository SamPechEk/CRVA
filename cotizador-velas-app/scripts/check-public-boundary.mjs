import { readFile } from "node:fs/promises";
const audit = JSON.parse(
  await readFile(
    new URL("../dist/.audit/public-boundary.json", import.meta.url),
    "utf8",
  ),
);
if (audit.privateModules.length) {
  console.error(
    "Código privado alcanzable desde el catálogo público:",
    audit.privateModules,
  );
  process.exitCode = 1;
} else
  console.log(
    "Catálogo público aislado: sin semilla privada, fórmulas de costo, repositorios privados ni inicio de sesión en sus módulos descargados.",
  );
