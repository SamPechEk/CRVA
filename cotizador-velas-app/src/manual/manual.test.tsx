// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
vi.mock("../services/container", () => ({
  services: { media: { getOptimizedUrl: (url: string) => url } },
}));
import ManualPage from "../pages/ManualPage";
import {
  manualSections,
  manualDiagrams,
  manualMarkdown,
  flattenManualSections,
} from "./content";
import { appNavigation } from "../config/navigation";
import { seedV4 } from "../domain/seedV4";
import { calculateModel, money, pricing } from "../domain/formulas";
import { draftOrderQuote } from "../services/quoteService";
import { generatePdf } from "../services/pdfService";
afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
  vi.restoreAllMocks();
});

it("cubre los nueve módulos, las diez KPI y cuatro procesos vectoriales", () => {
  const { container } = render(<ManualPage />);
  expect(manualSections).toHaveLength(6);
  expect(
    manualSections.find((section) => section.id === "modulos")?.children,
  ).toHaveLength(9);
  expect(container.querySelectorAll("figure.manual-diagram")).toHaveLength(4);
  for (const figure of container.querySelectorAll("figure.manual-diagram")) {
    expect(figure.querySelectorAll('svg[role="img"]')).toHaveLength(2);
    for (const svg of figure.querySelectorAll('svg[role="img"]')) {
      const labels = svg.getAttribute("aria-labelledby")!.split(" ");
      for (const id of labels)
        expect(container.querySelector(`[id="${id}"]`)).not.toBeNull();
    }
  }
  const cotizador = container.querySelector("#cotizador")!;
  const kpis = within(cotizador as HTMLElement).getAllByRole("row");
  expect(kpis).toHaveLength(11);
  expect(manualDiagrams.map((item) => item.id)).toEqual([
    "informacion",
    "cotizacion",
    "precio",
    "lote",
  ]);
  for (const section of flattenManualSections())
    expect(document.getElementById(section.id)).not.toBeNull();
});

it("busca temas sin ocultar el documento y abre la impresión del manual completo", () => {
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  render(<ManualPage />);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "conversión" },
  });
  const toc = screen.getByRole("navigation", { name: "Secciones del manual" });
  expect(within(toc).getAllByRole("link").length).toBeLessThan(15);
  expect(
    screen
      .getByRole("article", { name: "Manual completo" })
      .querySelectorAll("section"),
  ).toHaveLength(15);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "esencia" },
  });
  expect(
    within(toc)
      .getByRole("link", { name: /4\.2\. Modelos/ })
      .getAttribute("href"),
  ).toBe("#modelos");
  fireEvent.click(
    screen.getByRole("button", { name: "Imprimir / Guardar como PDF" }),
  );
  expect(print).toHaveBeenCalledOnce();
});

it("mantiene el Markdown sincronizado y calcula los ejemplos desde el dominio real", () => {
  const md = manualMarkdown();
  expect(
    readFileSync(resolve("../docs/MANUAL_DE_USUARIO.md"), "utf8").replaceAll(
      "\r\n",
      "\n",
    ),
  ).toBe(md);
  expect(md.match(/```mermaid/g)).toHaveLength(4);
  const c = calculateModel(seedV4.models[0], seedV4.materials, ".3", "0");
  expect(md).toContain(`costo completo es ${money(c.cost)}`);
  expect(md).toContain(money(pricing(c.cost, ".3").price));
  expect(md).toContain("Costo ÷ (1 − Margen)");
  expect(md).toContain("42.86%");
  for (const route of appNavigation)
    expect(md).toContain(`${route.label} · ${route.path}`);
});

it("genera exactamente el mismo PDF comercial blanco en ambos temas", async () => {
  const quote = draftOrderQuote(
    [{ model: { ...seedV4.models[0], imageUrl: null }, quantity: 10 }],
    seedV4.materials,
    seedV4.settings!,
    ".3",
    ".16",
    null,
    "Propuesta de prueba",
    "",
    "Menudeo",
  );
  quote.businessSnapshot.logoUrl = null;
  const light = (await generatePdf(quote)).output();
  document.documentElement.classList.add("dark");
  const dark = (await generatePdf(quote)).output();
  expect(dark).toBe(light);
  expect(dark).not.toContain("productionCost");
  expect(dark).not.toContain("Parafina");
});
