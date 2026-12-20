// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Routes, Route, Link } from "react-router-dom";
import { WorkspaceProvider } from "../hooks/useWorkspace";
import { localRepositories } from "../adapters/local/local.adapter";
import { seedV4 as seed } from "../domain/seedV4";
vi.mock("../services/container", () => ({
  services: {
    repos: null,
    demo: true,
    media: { getOptimizedUrl: (url: string) => url },
  },
}));
import { services } from "../services/container";
import ComprasPage from "./ComprasPage";
import CotizadorPage from "./CotizadorPage";
import HistorialPage from "./HistorialPage";
import { draftOrderQuote } from "../services/quoteService";
import {
  quoteShoppingSource,
  prepareShoppingTransfer,
  shoppingStateKey,
  quoteDraftKey,
  readShoppingState,
} from "../services/shoppingService";
import { ThemeProvider } from "../theme/ThemeProvider";
import { ThemeToggle } from "../theme/ThemeToggle";
beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  services.repos = localRepositories();
  await services.repos.backup.seed();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.classList.remove("dark");
});
function mount(
  path = "/compras",
  state?: unknown,
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 300000 } },
  }),
) {
  client.setQueryData(["catalog"], structuredClone(seed));
  const view = render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <WorkspaceProvider settings={seed.settings!}>
          <MemoryRouter
            initialEntries={[{ pathname: path, state }]}
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <nav>
              <Link to="/cotizaciones">Historial de pruebas</Link>
              <Link to="/compras">Compras de pruebas</Link>
              <ThemeToggle />
            </nav>
            <Routes>
              <Route path="/" element={<CotizadorPage />} />
              <Route path="/compras" element={<ComprasPage />} />
              <Route path="/cotizaciones" element={<HistorialPage />} />
            </Routes>
          </MemoryRouter>
        </WorkspaceProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
  return { ...view, client };
}
const materialRow = (name: string) =>
  screen.getByText(name, { selector: "summary b" }).closest("tr")!;
const qty = () =>
  screen.getByLabelText(/Velas a fabricar · Producción adicional/);
async function saved(
  index: number,
  quantity: number,
  status: "ACEPTADA" | "ENVIADA" = "ACEPTADA",
) {
  const q = draftOrderQuote(
    [{ model: seed.models[index], quantity }],
    seed.materials,
    seed.settings!,
    ".3",
    "0",
    null,
    "",
    "",
    "Menudeo",
  );
  q.status = status;
  return services.repos!.quotes.create(q);
}
it("planifica manualmente, descuenta existencias, conserva carrito y copia/imprime sin escrituras remotas", async () => {
  const create = vi.spyOn(services.repos!.quotes, "create"),
    save = vi.spyOn(services.repos!.materials, "save"),
    restore = vi.spyOn(services.repos!.backup, "restore");
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  const view = mount();
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  fireEvent.change(qty(), { target: { value: "10" } });
  expect(
    within(materialRow("Parafina")).getByText("300 g", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
  fireEvent.change(screen.getByLabelText("Ya tengo Parafina"), {
    target: { value: "300" },
  });
  expect(within(materialRow("Parafina")).getByText("Cubierto")).toBeDefined();
  expect(within(materialRow("Parafina")).getByText("0 pqt")).toBeDefined();
  fireEvent.click(
    screen.getByLabelText("Comprado Esencia aromática - Gama premium"),
  );
  expect(
    materialRow("Esencia aromática - Gama premium").classList.contains(
      "shopping-bought",
    ),
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Copiar para WhatsApp" }));
  await screen.findByText("Lista copiada para WhatsApp");
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
    expect.stringContaining("Parafina: exacto 300 g"),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Imprimir / Guardar PDF" }),
  );
  expect(print).toHaveBeenCalledOnce();
  expect(view.container.querySelectorAll(".shopping-paper-check")).toHaveLength(
    6,
  );
  fireEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(create).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
  expect(restore).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem(shoppingStateKey)!).onHandByMaterialId[
        "INS-03"
      ],
    ).toBe("300"),
  );
  view.unmount();
  mount();
  expect(
    (screen.getByLabelText("Ya tengo Parafina") as HTMLInputElement).value,
  ).toBe("300");
  expect(
    (
      screen.getByLabelText(
        "Comprado Esencia aromática - Gama premium",
      ) as HTMLInputElement
    ).checked,
  ).toBe(true);
  fireEvent.change(qty(), { target: { value: "12" } });
  expect(
    (
      screen.getByLabelText(
        "Comprado Esencia aromática - Gama premium",
      ) as HTMLInputElement
    ).checked,
  ).toBe(false);
});
it("lleva el borrador a compras y lo recupera al volver, también tras recargar", async () => {
  const view = mount("/");
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "10" },
  });
  fireEvent.change(screen.getByLabelText("Notas para el cliente"), {
    target: { value: "Notas del pedido" },
  });
  fireEvent.change(screen.getByLabelText("IVA"), { target: { value: "0.16" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 2"), {
    target: { value: "15" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Insumos a comprar" }));
  await screen.findByText("Desde cotizador actual", {
    selector: "span.shopping-source",
  });
  expect(
    within(materialRow("Etiqueta adhesiva")).getByText("25 pza", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
  fireEvent.click(screen.getByRole("link", { name: "Volver al cotizador" }));
  expect(
    (screen.getByLabelText("Notas para el cliente") as HTMLTextAreaElement)
      .value,
  ).toBe("Notas del pedido");
  expect((screen.getByLabelText("IVA") as HTMLSelectElement).value).toBe(
    "0.16",
  );
  expect(
    (screen.getByLabelText("Cantidad del modelo 1") as HTMLInputElement).value,
  ).toBe("10");
  expect(JSON.parse(sessionStorage.getItem(quoteDraftKey)!).rows).toHaveLength(
    2,
  );
  view.unmount();
  mount("/");
  expect(
    (screen.getByLabelText("Cantidad del modelo 1") as HTMLInputElement).value,
  ).toBe("10");
  expect((screen.getByLabelText("IVA") as HTMLSelectElement).value).toBe(
    "0.16",
  );
});
it("selecciona varias cotizaciones del historial y calcula una sola compra compartida", async () => {
  const one = await saved(0, 10),
    two = await saved(1, 15, "ENVIADA");
  const snapshot = JSON.stringify((await services.repos!.quotes.page()).items);
  mount("/cotizaciones");
  await screen.findByLabelText("Seleccionar " + one.folio);
  fireEvent.click(screen.getByLabelText("Seleccionar visibles"));
  expect(screen.getByText("2 cotizaciones seleccionadas")).toBeDefined();
  expect(screen.getByText(/25 velas en total/)).toBeDefined();
  fireEvent.click(
    screen.getByRole("button", { name: "Calcular insumos a comprar" }),
  );
  await screen.findByRole("heading", { name: "Tu lista de compras." });
  expect(
    screen.getByRole("button", { name: "Quitar origen " + one.folio }),
  ).toBeDefined();
  expect(
    screen.getByRole("button", { name: "Quitar origen " + two.folio }),
  ).toBeDefined();
  expect(
    within(materialRow("Esencia aromática - Gama premium")).getByText("3 ml", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
  expect(
    within(materialRow("Esencia aromática - Gama premium")).getByText("1 pqt"),
  ).toBeDefined();
  expect(JSON.stringify((await services.repos!.quotes.page()).items)).toBe(
    snapshot,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Quitar origen " + two.folio }),
  );
  expect(
    within(materialRow("Etiqueta adhesiva")).getByText("10 pza", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
});
it("importa aceptadas con caché y combina velas extra sin duplicar folios", async () => {
  const q = await saved(0, 10);
  await saved(1, 15, "ENVIADA");
  const page = vi.spyOn(services.repos!.quotes, "page");
  mount();
  fireEvent.click(
    screen.getByRole("button", { name: "Importar cotizaciones" }),
  );
  await screen.findByLabelText("Seleccionar " + q.folio);
  fireEvent.click(
    screen.getByRole("button", { name: "Seleccionar todas las aceptadas" }),
  );
  await waitFor(() =>
    expect(
      (
        screen.getByRole("button", {
          name: "Importar seleccionadas",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Importar seleccionadas" }),
  );
  await screen.findByRole("button", { name: "Quitar origen " + q.folio });
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  fireEvent.change(qty(), { target: { value: "15" } });
  expect(
    within(materialRow("Parafina")).getByText("750 g", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
  fireEvent.click(
    screen.getByRole("button", { name: "Importar cotizaciones" }),
  );
  await screen.findByLabelText("Seleccionar " + q.folio);
  expect(
    (screen.getByLabelText("Seleccionar " + q.folio) as HTMLInputElement)
      .disabled,
  ).toBe(true);
  expect(page).toHaveBeenCalledTimes(1);
});
it("el respaldo temporal de transferencia no duplica al recargar ni repone una lista limpiada", async () => {
  const q = await saved(0, 10),
    transfer = prepareShoppingTransfer([
      quoteShoppingSource(q, seed.models, seed.materials),
    ]);
  const view = mount("/compras", transfer);
  expect(
    within(materialRow("Parafina")).getByText("300 g", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
  view.unmount();
  const second = mount();
  expect(readShoppingState().sources).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Limpiar todo" }));
  await waitFor(() => expect(readShoppingState().sources).toHaveLength(0));
  second.unmount();
  mount();
  expect(
    screen.getByRole("heading", { name: "Prepara tu primera lista" }),
  ).toBeDefined();
});
it("muestra errores de importación dentro del modal y evita una lista incompleta", async () => {
  const q = await saved(0, 10);
  delete q.items[0].productionSnapshot;
  q.costBreakdownSnapshot = [];
  vi.spyOn(services.repos!.quotes, "page").mockResolvedValue({ items: [q] });
  mount();
  fireEvent.click(
    screen.getByRole("button", { name: "Importar cotizaciones" }),
  );
  await screen.findByLabelText("Seleccionar " + q.folio);
  fireEvent.click(screen.getByLabelText("Seleccionar " + q.folio));
  fireEvent.click(
    screen.getByRole("button", { name: "Importar seleccionadas" }),
  );
  await waitFor(() =>
    expect(
      within(screen.getByRole("dialog")).getByRole("alert").textContent,
    ).toContain("no hay receta identificable"),
  );
  expect(readShoppingState().sources).toHaveLength(0);
});
it("Seleccionar todas las aceptadas recorre páginas sólo al solicitarlo", async () => {
  const one = await saved(0, 10),
    two = await saved(1, 15);
  const page = vi
    .spyOn(services.repos!.quotes, "page")
    .mockImplementation(async (cursor) =>
      cursor ? { items: [two] } : { items: [one], nextCursor: "siguiente" },
    );
  mount();
  expect(page).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Importar cotizaciones" }),
  );
  await screen.findByLabelText("Seleccionar " + one.folio);
  expect(page).toHaveBeenCalledTimes(1);
  fireEvent.click(
    screen.getByRole("button", { name: "Seleccionar todas las aceptadas" }),
  );
  await screen.findByLabelText("Seleccionar " + two.folio);
  await waitFor(() =>
    expect(
      (
        screen.getByRole("button", {
          name: "Importar seleccionadas",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  );
  expect(page).toHaveBeenCalledTimes(2);
  fireEvent.click(
    screen.getByRole("button", { name: "Importar seleccionadas" }),
  );
  await screen.findByRole("button", { name: "Quitar origen " + two.folio });
  expect(readShoppingState().sources).toHaveLength(2);
});
it("la acción individual del historial abre los insumos de ese folio", async () => {
  const q = await saved(0, 10);
  mount("/cotizaciones");
  await screen.findByLabelText("Seleccionar " + q.folio);
  fireEvent.click(
    screen.getByRole("button", { name: "Ver insumos por comprar" }),
  );
  await screen.findByRole("button", { name: "Quitar origen " + q.folio });
  expect(
    within(materialRow("Parafina")).getByText("300 g", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
});
it("continúa calculando si el navegador bloquea el almacenamiento local", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw Error("bloqueado");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error("bloqueado");
  });
  mount();
  await screen.findByText(/No se pudo guardar en este navegador/);
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  fireEvent.change(qty(), { target: { value: "10" } });
  expect(
    within(materialRow("Parafina")).getByText("300 g", {
      selector: ".shopping-exact",
    }),
  ).toBeDefined();
});
