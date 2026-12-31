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
afterEach(cleanup);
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
    (within(cards[0] as HTMLElement).getByRole("switch") as HTMLInputElement)
      .disabled,
  ).toBe(false);
  expect(
    (within(cards[1] as HTMLElement).getByRole("switch") as HTMLInputElement)
      .disabled,
  ).toBe(true);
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
  const toggle = screen.getByRole("switch", {
    name: "Visible en catálogo público · " + seed.models[0].name,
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
      within(cards()[0] as HTMLElement).getByText(money(expected.final)),
    ).toBeDefined(),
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
