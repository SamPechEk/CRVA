import { calculateSaleModel } from "../domain/finalPrice";
import { money, D } from "../domain/formulas";
import { draftQuote } from "../services/quoteService";
// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  within,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WorkspaceProvider } from "../hooks/useWorkspace";
import { localRepositories } from "../adapters/local/local.adapter";
import { localPublicCatalogReader } from "../adapters/local/publicCatalog.adapter";
import { seedV4 as seed } from "../domain/seedV4";
vi.mock("../services/container", () => ({
  services: {
    repos: null,
    demo: true,
    media: { getOptimizedUrl: (url: string) => url },
  },
}));
import { services } from "../services/container";
import CatalogoPage from "./CatalogoPage";
import ParametrosPage from "./ParametrosPage";
import InsumosPage from "./InsumosPage";
import ClientesPage from "./ClientesPage";
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  services.repos = localRepositories();
  await services.repos.backup.seed();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
async function mount(page: React.ReactNode) {
  const r = services.repos!;
  const catalog = {
    settings: await r.settings.get(),
    materials: await r.materials.list(),
    models: await r.models.list(),
    pricingTiers: await r.pricing.list(),
    fixedCosts: await r.fixedCosts.list(),
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 300000 } },
  });
  client.setQueryData(["catalog"], catalog);
  const view = render(
    <QueryClientProvider client={client}>
      <WorkspaceProvider settings={catalog.settings!}>{page}</WorkspaceProvider>
    </QueryClientProvider>,
  );
  return { ...view, client };
}
it("habilita la publicación sólo al completar datos y guarda descripción y orden desde el editor", async () => {
  await services.repos!.models.save({ ...seed.models[0], imageUrl: photo });
  const { container } = await mount(<CatalogoPage />);
  const cards = container.querySelectorAll("article.model-card");
  expect(
    (
      within(cards[0] as HTMLElement).getByRole("button", {
        name: /No visible en catálogo/,
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
  expect(
    (
      within(cards[1] as HTMLElement).getByRole("button", {
        name: /No visible en catálogo/,
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
  fireEvent.click(
    within(cards[0] as HTMLElement).getByRole("button", {
      name: "Editar receta",
    }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(
    dialog.getByLabelText("Descripción para clientes (opcional)"),
    { target: { value: seed.models[0].presentation } },
  );
  fireEvent.change(dialog.getByLabelText("Orden en catálogo público"), {
    target: { value: "4" },
  });
  fireEvent.click(dialog.getByRole("switch"));
  fireEvent.click(dialog.getByRole("button", { name: "Guardar modelo" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const publicData = await localPublicCatalogReader.load();
  expect(publicData.items).toHaveLength(1);
  expect(publicData.items[0].sortOrder).toBe(4);
  expect(publicData.items[0].description).toBe(seed.models[0].presentation);
  const toggle = screen.getByRole("button", {
    name: "Visible en catálogo · " + seed.models[0].name,
  });
  fireEvent.click(toggle);
  await screen.findByText("Modelo oculto en el catálogo público");
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
});
it("rechaza WhatsApp inválido en Parámetros y copia sólo dígitos cuando se guarda", async () => {
  await mount(<ParametrosPage />);
  const field = screen.getByLabelText("WhatsApp de pedidos (opcional)");
  fireEvent.change(field, { target: { value: "+525500000000" } });
  expect(
    (
      screen.getByRole("button", {
        name: "Guardar parámetros",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain("sólo dígitos");
  fireEvent.change(field, { target: { value: "525500000000" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar parámetros" }));
  await screen.findByText("Cambios guardados");
  expect((await localPublicCatalogReader.load()).config!.whatsappPedidos).toBe(
    "525500000000",
  );
});

it("recalcula el automático al editar receta, conserva el personalizado y permite volver al automático", async () => {
  const { container } = await mount(<CatalogoPage />);
  const firstCard = () =>
    within(container.querySelector("article.model-card") as HTMLElement);
  fireEvent.click(firstCard().getByRole("button", { name: "Editar receta" }));
  const dialog = () => within(screen.getByRole("dialog"));
  const price = () =>
    dialog().getByLabelText("Precio final (MXN)") as HTMLInputElement;
  const calculated = () =>
    dialog().getByLabelText(
      "Precio calculado (solo lectura)",
    ) as HTMLInputElement;
  expect(price().value).toBe("35");
  expect(calculated().readOnly).toBe(true);
  expect(
    dialog().queryByRole("button", { name: "Volver al automático" }),
  ).toBeNull();
  fireEvent.click(dialog().getByRole("tab", { name: "Receta" }));
  fireEvent.change(dialog().getByLabelText("Cantidad de Parafina"), {
    target: { value: "60" },
  });
  expect(price().value).toBe("40");
  fireEvent.change(price(), { target: { value: "25" } });
  const before = calculated().value;
  fireEvent.change(dialog().getByLabelText("Cantidad de Parafina"), {
    target: { value: "90" },
  });
  expect(calculated().value).not.toBe(before);
  expect(price().value).toBe("25");
  expect(
    dialog().getByText(/Personalizado \$25.00 · Calculado/).textContent,
  ).toContain("(-$");
  fireEvent.click(dialog().getByRole("button", { name: "Guardar modelo" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((await services.repos!.models.list())[0].customFinalPrice).toBe("25");
  fireEvent.click(firstCard().getByRole("button", { name: "Editar receta" }));
  expect(price().value).toBe("25");
  fireEvent.click(
    dialog().getByRole("button", { name: "Volver al automático" }),
  );
  expect(price().value).toBe("45");
  expect(
    dialog().queryByRole("button", { name: "Volver al automático" }),
  ).toBeNull();
  fireEvent.click(dialog().getByRole("button", { name: "Guardar modelo" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((await services.repos!.models.list())[0].priceIsCustom).toBe(false);
});

it("Parámetros cambia sólo automáticos, conserva personalizados y snapshots; un insumo recalcula ambos valores automáticos", async () => {
  const r = services.repos!;
  await r.settings.save({ ...seed.settings!, defaultIvaPct: "0.16" });
  await r.models.save({
    ...seed.models[1],
    priceIsCustom: true,
    customFinalPrice: "25",
  });
  const quote = await r.quotes.create(
    draftQuote(
      seed.models[0],
      seed.materials,
      seed.settings!,
      1,
      "0.3",
      "0",
      null,
      "",
      "",
      "Menudeo",
    ),
  );
  const frozen = structuredClone(quote);
  const { container, client } = await mount(
    <>
      <ParametrosPage />
      <CatalogoPage />
    </>,
  );
  const cards = () => container.querySelectorAll("article.model-card");
  expect(within(cards()[0] as HTMLElement).getByText("$35.00")).toBeDefined();
  expect(within(cards()[1] as HTMLElement).getByText("$25.00")).toBeDefined();
  expect(
    (screen.getByLabelText("Redondeo del precio final") as HTMLSelectElement)
      .value,
  ).toBe("5");
  fireEvent.change(screen.getByLabelText("Redondeo del precio final"), {
    target: { value: "10" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Guardar parámetros" }));
  await screen.findByText("Cambios guardados");
  await waitFor(() =>
    expect(within(cards()[0] as HTMLElement).getByText("$40.00")).toBeDefined(),
  );
  expect(within(cards()[1] as HTMLElement).getByText("$25.00")).toBeDefined();
  expect((await r.settings.get())!.finalPriceRounding).toBe(10);
  for (const material of await r.materials.list())
    await r.materials.save({
      ...material,
      totalPrice: D(material.totalPrice).times(2).toString(),
    });
  await client.invalidateQueries({ queryKey: ["catalog"] });
  const expected = calculateSaleModel(
    seed.models[0],
    await r.materials.list(),
    (await r.settings.get())!,
  );
  await waitFor(() =>
    expect(
      within(cards()[0] as HTMLElement).getByText(money(expected.price)),
    ).toBeDefined(),
  );
  fireEvent.click(
    within(cards()[0] as HTMLElement).getByRole("button", {
      name: /Ver detalle/,
    }),
  );
  expect(
    within(cards()[0] as HTMLElement).getByText(
      money(expected.calculatedPrice),
    ),
  ).toBeDefined();
  expect(within(cards()[1] as HTMLElement).getByText("$25.00")).toBeDefined();
  expect((await r.quotes.page()).items[0]).toEqual(frozen);
});

it("advierte antes de guardar un personalizado bajo costo, sin bloquear el modelo ni perderlo en respaldo", async () => {
  const { container } = await mount(<CatalogoPage />);
  fireEvent.click(
    within(
      container.querySelector("article.model-card") as HTMLElement,
    ).getByRole("button", { name: "Editar receta" }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Precio final (MXN)"), {
    target: { value: "25" },
  });
  expect(
    dialog.getByText(/Margen inicial \(30%\), usado como mínimo/),
  ).toBeDefined();
  expect(
    (
      dialog.getByRole("button", {
        name: "Guardar modelo",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
  fireEvent.change(dialog.getByLabelText("Precio final (MXN)"), {
    target: { value: "1" },
  });
  expect(dialog.getByText(/por debajo del costo total/)).toBeDefined();
  expect(
    (
      dialog.getByRole("button", {
        name: "Guardar modelo",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
  fireEvent.click(dialog.getByRole("button", { name: "Guardar modelo" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((await services.repos!.models.list())[0]).toMatchObject({
    priceIsCustom: true,
    customFinalPrice: "1",
  });
  const backup = await services.repos!.backup.export();
  expect(backup.data.models[0]).toMatchObject({
    priceIsCustom: true,
    customFinalPrice: "1",
  });
});

it("el ojo publica y oculta directamente, conserva el estado al recargar y no cambia una publicación bloqueada", async () => {
  const r = services.repos!;
  await r.models.save({ ...seed.models[0], imageUrl: photo });
  const save = vi.spyOn(r.models, "save");
  const first = await mount(<CatalogoPage />);
  const invalid = screen.getByRole("button", {
    name: "No visible en catálogo · " + seed.models[1].name,
  });
  expect(invalid.getAttribute("title")).toBe("Mostrar en el catálogo público");
  fireEvent.click(invalid);
  const blocked = within(screen.getByRole("dialog"));
  expect(blocked.getByText("Falta una fotografía válida")).toBeDefined();
  expect(save).not.toHaveBeenCalled();
  expect(invalid.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(blocked.getByRole("button", { name: "Editar receta" }));
  expect(
    within(screen.getByRole("dialog")).getByRole("heading", {
      name: "Editar modelo",
    }),
  ).toBeDefined();
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" }),
  );
  const eye = screen.getByRole("button", {
    name: "No visible en catálogo · " + seed.models[0].name,
  });
  expect(eye.tagName).toBe("BUTTON");
  fireEvent.click(eye);
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", {
          name: "Visible en catálogo · " + seed.models[0].name,
        })
        .getAttribute("aria-pressed"),
    ).toBe("true"),
  );
  expect((await localPublicCatalogReader.load()).items).toHaveLength(1);
  first.unmount();
  await mount(<CatalogoPage />);
  const reloaded = screen.getByRole("button", {
    name: "Visible en catálogo · " + seed.models[0].name,
  });
  expect(reloaded.getAttribute("aria-pressed")).toBe("true");
  const publishedCard = within(reloaded.closest("article")!);
  fireEvent.click(publishedCard.getByRole("button", { name: "Editar receta" }));
  const edit = within(screen.getByRole("dialog"));
  fireEvent.click(edit.getByRole("button", { name: "Quitar foto" }));
  expect(
    (edit.getByRole("button", { name: "Guardar modelo" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect((edit.getByRole("switch") as HTMLInputElement).checked).toBe(true);
  fireEvent.click(edit.getByRole("button", { name: "Cerrar" }));
  fireEvent.click(reloaded);
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", {
          name: "No visible en catálogo · " + seed.models[0].name,
        })
        .getAttribute("aria-pressed"),
    ).toBe("false"),
  );
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
});

it("el personalizado reserva diferencia y cifras internas para el detalle; la comparativa inicia cerrada", async () => {
  await services.repos!.models.save({
    ...seed.models[0],
    priceIsCustom: true,
    customFinalPrice: "25",
  });
  const { container } = await mount(<CatalogoPage />);
  const card = within(
    container.querySelector("article.model-card") as HTMLElement,
  );
  expect(card.getByText("Personalizado")).toBeDefined();
  expect(card.getAllByText(/^\$/)).toHaveLength(1);
  expect(card.queryByText("Costo")).toBeNull();
  expect(card.queryByText(/Diferencia/)).toBeNull();
  fireEvent.click(card.getByRole("button", { name: /Ver detalle/ }));
  const detail = within(card.getByRole("region", { name: /Detalle de/ }));
  expect(detail.getByText("Costo")).toBeDefined();
  expect(detail.getByText("Precio calculado")).toBeDefined();
  expect(detail.getByText("-$7.23")).toBeDefined();
  expect(detail.getByText(/Orden: 0/)).toBeDefined();
  expect(detail.getByText("Falta una fotografía válida")).toBeDefined();
  expect(card.getAllByText("$25.00")).toHaveLength(1);
  const comparison = container.querySelector(
    "details.catalog-comparison",
  ) as HTMLDetailsElement;
  expect(comparison.open).toBe(false);
  fireEvent.click(comparison.querySelector("summary")!);
  expect(comparison.open).toBe(true);
});

it("el menú secundario funciona por teclado y conserva duplicar y la confirmación de desactivar", async () => {
  const r = services.repos!,
    confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const { container } = await mount(<CatalogoPage />);
  const first = () =>
    within(container.querySelector("article.model-card") as HTMLElement);
  const trigger = first().getByRole("button", { name: /Más acciones/ });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const menu = screen.getByRole("menu");
  const copy = within(menu).getByRole("menuitem", {
    name: "Duplicar " + seed.models[0].name,
  });
  expect(document.activeElement).toBe(copy);
  fireEvent.keyDown(copy, { key: "End" });
  expect(document.activeElement).toBe(
    within(menu).getByRole("menuitem", { name: /Desactivar/ }),
  );
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: /Duplicar/ }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Código"), {
    target: { value: seed.models[0].code + "-COPIA" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Guardar modelo" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((await r.models.list()).filter((m) => m.isActive)).toHaveLength(
    seed.models.length + 1,
  );
  fireEvent.click(first().getByRole("button", { name: /Más acciones/ }));
  fireEvent.click(
    screen.getByRole("menuitem", { name: "Desactivar " + seed.models[0].name }),
  );
  expect(confirm).toHaveBeenCalledWith(
    "¿Desactivar " +
      seed.models[0].name +
      "? Revisa después la mezcla de ventas.",
  );
  expect(
    (await r.models.list()).find((m) => m.id === seed.models[0].id)!.isActive,
  ).toBe(true);
  confirm.mockReturnValue(true);
  fireEvent.click(first().getByRole("button", { name: /Más acciones/ }));
  fireEvent.click(
    screen.getByRole("menuitem", { name: "Desactivar " + seed.models[0].name }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole("button", {
        name: "Más acciones de " + seed.models[0].name,
      }),
    ).toBeNull(),
  );
  expect(
    (await r.models.list()).find((m) => m.id === seed.models[0].id)!.isActive,
  ).toBe(false);
});

it.each([
  { page: <InsumosPage />, label: "Nuevo insumo" },
  { page: <ClientesPage />, label: "Nuevo cliente" },
])(
  "la acción $label usa icono, tooltip y nombre accesible sin perder su formulario",
  async ({ page, label }) => {
    await mount(page);
    const button = screen.getByRole("button", { name: label });
    expect(button.getAttribute("title")).toBe(label);
    expect(button.textContent).toBe("");
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(
      within(screen.getByRole("dialog"))
        .getByRole("button", { name: "Cerrar" })
        .getAttribute("title"),
    ).toBe("Cerrar");
  },
);
