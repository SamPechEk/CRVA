// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import type { PublicCatalogData } from "../domain/publicCatalog";
import {
  projectPublicModel,
  projectPublicConfig,
} from "../domain/publicCatalogProjection";
import { seedV4 as s } from "../domain/seedV4";
// Any accidental import of private initialization or auth fails this public-route test.
vi.mock("../services/container", () => {
  throw Error("La ruta pública importó el contenedor privado");
});
vi.mock("../hooks/useAuth", () => {
  throw Error("La ruta pública importó autenticación");
});
const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("../services/publicCatalogContainer", () => ({
  publicCatalogReader: async () => ({ load }),
}));
import App from "../App";
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
const now = new Date().toISOString();
function payload(): PublicCatalogData {
  return {
    items: s.models
      .slice(0, 2)
      .map((model, index) =>
        projectPublicModel(
          {
            ...model,
            imageUrl: photo,
            publicCatalogVisible: true,
            publicSortOrder: 1 - index,
          },
          s.materials,
          s.settings!,
          now,
        ),
      ),
    config: projectPublicConfig(s.settings!, now),
  };
}
beforeEach(() => {
  window.history.replaceState(null, "", "/catalogo");
  localStorage.clear();
  load.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const mount = () =>
  render(
    <ThemeProvider>
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>
    </ThemeProvider>,
  );
it("abre /catalogo sin login, filtra y ordena sólo tarjetas públicas con foto y detalles", async () => {
  load.mockResolvedValue(payload());
  const { container } = mount();
  await screen.findByRole("heading", { name: s.models[0].name });
  expect(screen.queryByText("Entrar al estudio")).toBeNull();
  expect(screen.queryByRole("navigation", { name: "Principal" })).toBeNull();
  expect(
    container.querySelectorAll(".public-catalog-description"),
  ).toHaveLength(0);
  expect(
    screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
  ).toEqual([s.models[1].name, s.models[0].name]);
  fireEvent.change(screen.getByLabelText("Ordenar"), {
    target: { value: "price-down" },
  });
  expect(screen.getAllByRole("heading", { level: 2 })[0].textContent).toBe(
    s.models[0].name,
  );
  fireEvent.change(screen.getByLabelText("Buscar por nombre"), {
    target: { value: "chica" },
  });
  expect(screen.queryByRole("heading", { name: s.models[0].name })).toBeNull();
  expect(screen.getByText(s.models[1].presentation)).toBeDefined();
  expect(screen.getByText("$29.12")).toBeDefined();
  expect(screen.queryByRole("link", { name: "Pedir por WhatsApp" })).toBeNull();
  await waitFor(() =>
    expect(document.title).toBe("Velas artesanales · Catálogo"),
  );
});
it("muestra enlaces sólo con teléfono válido y mantiene detalles si falla una foto", async () => {
  const data = payload();
  data.config!.whatsappPedidos = "525500000000";
  data.items[0].isVisible = false;
  load.mockResolvedValue(data);
  const { container } = mount();
  const link = await screen.findByRole("link", { name: "Pedir por WhatsApp" });
  expect(new URL(link.getAttribute("href")!).hostname).toBe("wa.me");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  expect(container.querySelectorAll("article.model-card")).toHaveLength(1);
  const image = screen.getByRole("img", { name: s.models[1].name });
  fireEvent.error(image);
  expect(screen.getByText(s.models[1].presentation)).toBeDefined();
  expect(screen.getByText("$29.12")).toBeDefined();
  expect(screen.getByLabelText("Sin fotografía")).toBeDefined();
});
it("presenta carga, error con reintento y catálogo vacío", async () => {
  load.mockImplementationOnce(() => new Promise(() => {}));
  const first = mount();
  expect(screen.getByRole("status").textContent).toContain("Cargando catálogo");
  first.unmount();
  load.mockRejectedValueOnce(Error("red"));
  load.mockResolvedValueOnce({ items: [], config: null });
  mount();
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByText("Pronto habrá velas disponibles");
  expect(load).toHaveBeenCalledTimes(3);
});
