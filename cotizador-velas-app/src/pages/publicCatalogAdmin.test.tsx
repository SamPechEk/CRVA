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
  return render(
    <QueryClientProvider client={client}>
      <WorkspaceProvider settings={catalog.settings!}>{page}</WorkspaceProvider>
    </QueryClientProvider>,
  );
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
