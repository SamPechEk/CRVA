import { calculateSaleModel } from "../domain/finalPrice";
// @vitest-environment jsdom
import { beforeEach, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { WorkspaceProvider } from "../hooks/useWorkspace";
import { seedV4 } from "../domain/seedV4";
import { D, money, pct, sum } from "../domain/formulas";
import { localRepositories } from "../adapters/local/local.adapter";
vi.mock("../components/charts/Charts", () => ({
  Bars: () => null,
  Donut: () => null,
}));
vi.mock("../services/container", () => ({
  services: {
    repos: null,
    demo: true,
    media: { getOptimizedUrl: (u: string) => u },
  },
}));
import { services } from "../services/container";
import CotizadorPage from "./CotizadorPage";
import MayoreoPePage from "./MayoreoPePage";
beforeEach(async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  localStorage.clear();
  sessionStorage.clear();
  services.repos = localRepositories();
  await services.repos.backup.seed();
});
afterEach(cleanup);
function mount(children: React.ReactNode, catalog = seedV4) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 300000 } },
  });
  client.setQueryData(["catalog"], structuredClone(catalog));
  return render(
    <QueryClientProvider client={client}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <WorkspaceProvider settings={catalog.settings!}>
          {children}
        </WorkspaceProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  );
}
it("sugiere volumen sin cambiar el margen y guarda snapshot", async () => {
  mount(<CotizadorPage />);
  await screen.findByText("Cada vela, bien cotizada.");
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "35" },
  });
  expect(
    (screen.getByLabelText("Margen bruto") as HTMLSelectElement).value,
  ).toBe("0.3");
  fireEvent.click(
    screen.getByRole("button", { name: "Aplicar tarifa Mayoreo" }),
  );
  expect(
    (screen.getByLabelText("Margen bruto") as HTMLSelectElement).value,
  ).toBe("0.2");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cotización" }));
  await screen.findByText("Cotización guardada");
  expect((await services.repos!.quotes.page()).items[0].marginPct).toBe("0.2");
  expect(
    screen
      .getByRole("button", { name: "Guardar cotización" })
      .hasAttribute("disabled"),
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Vista cliente" }));
  await screen.findByRole("dialog");
  expect(screen.getByRole("dialog").textContent).not.toMatch(
    /Parafina|Costo por vela|Utilidad por vela/,
  );
});

it("suma IVA encima de $50 y del pedido mixto sin disminuir los KPI de rentabilidad", async () => {
  const catalog = structuredClone(seedV4);
  catalog.models[0] = {
    ...catalog.models[0],
    priceIsCustom: true,
    customFinalPrice: "50",
  };
  mount(<CotizadorPage />, catalog);
  const indicators = screen.getByRole("group", {
    name: "Indicadores de la cotización",
  });
  const kpi = (label: string) =>
    within(indicators).getByText(label).closest("article")!.textContent;
  expect(kpi("Precio sin IVA")).toContain("$50.00");
  const unitProfit = kpi("Utilidad por vela");
  fireEvent.change(screen.getByLabelText("IVA"), { target: { value: "0.16" } });
  expect(kpi("Precio sin IVA")).toContain("$50.00");
  expect(kpi("IVA por vela")).toContain("$8.00");
  expect(kpi("Utilidad por vela")).toBe(unitProfit);
  expect(
    screen.getByRole("article", { name: "Resumen del pedido" }).textContent,
  ).toContain("$58.00");
  expect(screen.queryByText(/conservan su precio final con IVA/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 2"), {
    target: { value: "3" },
  });
  expect(kpi("Precio sin IVA")).toContain("$30.00");
  expect(kpi("IVA por vela")).toContain("$4.80");
  expect(kpi("Subtotal del pedido")).toContain("$140.00");
  expect(kpi("IVA del pedido")).toContain("$22.40");
  expect(
    screen.getByRole("article", { name: "Resumen del pedido" }).textContent,
  ).toContain("$162.40");
  const profit = kpi("Utilidad del pedido"),
    markup = kpi("Recargo sobre costo"),
    automaticProfit = kpi("Utilidad por vela");
  fireEvent.change(screen.getByLabelText("IVA"), { target: { value: "0" } });
  expect(kpi("IVA del pedido")).toContain("$0.00");
  expect(
    screen.getByRole("article", { name: "Resumen del pedido" }).textContent,
  ).toContain("$140.00");
  expect(kpi("Utilidad del pedido")).toBe(profit);
  expect(kpi("Recargo sobre costo")).toBe(markup);
  expect(kpi("Utilidad por vela")).toBe(automaticProfit);
  fireEvent.change(screen.getByLabelText("IVA"), { target: { value: "0.16" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cotización" }));
  await screen.findByText("Cotización guardada");
  const saved = (await services.repos!.quotes.page()).items[0];
  expect([saved.subtotal, saved.iva, saved.total]).toEqual([
    "140",
    "22.4",
    "162.4",
  ]);
  expect(saved.items.map((item) => item.unitPrice)).toEqual(["50", "30"]);
  fireEvent.click(screen.getByRole("button", { name: "Vista cliente" }));
  const dialog = await screen.findByRole("dialog");
  for (const amount of ["$50.00", "$140.00", "$22.40", "$162.40"])
    expect(dialog.textContent).toContain(amount);
  expect(dialog.textContent).not.toContain("$43.10");
});
it("cotiza varios modelos, sugiere tarifa por el total y conserva el pedido guardado", async () => {
  mount(<CotizadorPage />);
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "20" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  expect(
    (screen.getByLabelText("Modelo de vela 2") as HTMLSelectElement).value,
  ).toBe(seedV4.models[1].id);
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 2"), {
    target: { value: "15" },
  });
  expect(screen.getByText("35 piezas en el pedido · 2 modelos")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Aplicar tarifa Mayoreo" }),
  ).toBeTruthy();
  expect(
    (screen.getByLabelText("Margen bruto") as HTMLSelectElement).value,
  ).toBe("0.3");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cotización" }));
  await screen.findByText("Cotización guardada");
  const saved = (await services.repos!.quotes.page()).items[0];
  expect(saved.items.map((i) => [i.modelId, i.quantity])).toEqual([
    [seedV4.models[0].id, 20],
    [seedV4.models[1].id, 15],
  ]);
  expect(saved.subtotal).toBe("1150");
  fireEvent.click(screen.getByRole("button", { name: "Vista cliente" }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain(seedV4.models[0].name);
  expect(dialog.textContent).toContain(seedV4.models[1].name);
  expect(dialog.textContent).not.toMatch(/Parafina|Costo por vela|Utilidad/);
  fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
  fireEvent.click(screen.getByRole("button", { name: "Quitar modelo 2" }));
  expect(screen.queryByLabelText("Modelo de vela 2")).toBeNull();
  expect(
    screen
      .getByRole("button", { name: "Guardar cotización" })
      .hasAttribute("disabled"),
  ).toBe(false);
  expect((await services.repos!.quotes.page()).items[0]).toEqual(saved);
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "0" },
  });
  expect(
    screen
      .getByRole("button", { name: "Guardar cotización" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(
    screen
      .getByRole("button", { name: "Vista cliente" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(
    screen.getByRole("button", { name: "PDF" }).hasAttribute("disabled"),
  ).toBe(true);
});
it("sincroniza el acordeón, los diez KPI y el desglose sin duplicar insumos compartidos", () => {
  mount(<CotizadorPage />);
  const indicators = screen.getByRole("group", {
    name: "Indicadores de la cotización",
  });
  const kpi = (label: string) =>
    within(indicators).getByText(label).closest("article")!;
  const labels = [
    "Costo por vela",
    "Utilidad por vela",
    "Precio sin IVA",
    "IVA por vela",
    "Inversión del pedido",
    "Utilidad del pedido",
    "Subtotal del pedido",
    "IVA del pedido",
    "Recargo sobre costo",
    "Insumos activos",
  ];
  labels.forEach((label) => expect(kpi(label)).toBeTruthy());
  expect(within(indicators).getAllByRole("article")).toHaveLength(10);
  expect(screen.getByText("PRECIO FINAL POR VELA")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText("IVA"), { target: { value: "0.16" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
  expect(screen.queryByLabelText("Cantidad del modelo 1")).toBeNull();
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 2"), {
    target: { value: "3" },
  });
  const first = calculateSaleModel(
    seedV4.models[0],
    seedV4.materials,
    seedV4.settings!,
    "0.3",
    "0.16",
    2,
  );
  const second = calculateSaleModel(
    seedV4.models[1],
    seedV4.materials,
    seedV4.settings!,
    "0.3",
    "0.16",
    3,
  );
  expect(kpi("Costo por vela").textContent).toContain(money(second.cost));
  expect(kpi("Utilidad por vela").textContent).toContain(money(second.profit));
  expect(kpi("Precio sin IVA").textContent).toContain(money(second.price));
  expect(kpi("IVA por vela").textContent).toContain(money(second.tax));
  const investment = first.orderCost.plus(second.orderCost);
  const profit = first.orderProfit.plus(second.orderProfit);
  expect(kpi("Inversión del pedido").textContent).toContain(money(investment));
  expect(kpi("Utilidad del pedido").textContent).toContain(money(profit));
  expect(kpi("Subtotal del pedido").textContent).toContain(
    money(first.subtotal.plus(second.subtotal)),
  );
  expect(kpi("IVA del pedido").textContent).toContain(
    money(first.iva.plus(second.iva)),
  );
  expect(kpi("Recargo sobre costo").textContent).toContain(
    pct(profit.div(investment)),
  );
  expect(profit.div(investment).gt(D("0.3").div("0.7"))).toBe(true);
  const ids = new Set(
    [...first.lines, ...second.lines]
      .filter((line) => D(line.quantityPerCandle).gt(0))
      .map((line) => line.materialId),
  );
  const uniqueInvestment = sum(
    seedV4.materials.filter((m) => ids.has(m.id)).map((m) => m.totalPrice),
  );
  expect(kpi("Insumos activos").querySelector("strong")?.textContent).toBe(
    String(ids.size),
  );
  expect(kpi("Insumos activos").textContent).toContain(
    "Desembolso inicial " + money(uniqueInvestment),
  );
  expect(
    uniqueInvestment.lt(first.initialInvestment.plus(second.initialInvestment)),
  ).toBe(true);
  expect(
    (screen.getByLabelText("Modelo del desglose") as HTMLSelectElement).value,
  ).toBe(seedV4.models[1].id);
  fireEvent.click(screen.getByRole("button", { name: "Expandir modelo 1" }));
  expect(screen.queryByLabelText("Cantidad del modelo 2")).toBeNull();
  expect(kpi("Costo por vela").textContent).toContain(money(first.cost));
  expect(kpi("Costo por vela").textContent).toContain("VEL-01");
  expect(
    (screen.getByLabelText("Modelo del desglose") as HTMLSelectElement).value,
  ).toBe(seedV4.models[0].id);
  expect(
    screen.getByText("Detalle unitario: VEL-01 · Totales: pedido completo"),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Contraer modelo 1" }));
  expect(screen.queryByRole("region", { name: /Editar modelo/ })).toBeNull();
  expect(kpi("Costo por vela").textContent).toContain(money(first.cost));
  fireEvent.change(screen.getByLabelText("Modelo del desglose"), {
    target: { value: seedV4.models[1].id },
  });
  expect(screen.getByRole("region", { name: "Editar modelo 2" })).toBeTruthy();
});
it("mantiene los totales exactos de diez velas y evita NaN en un pedido sin costo", () => {
  const catalog = structuredClone(seedV4);
  catalog.materials = catalog.materials.map((m) => ({ ...m, totalPrice: "0" }));
  mount(<CotizadorPage />, catalog);
  const indicators = screen.getByRole("group", {
    name: "Indicadores de la cotización",
  });
  const markup = within(indicators)
    .getByText("Recargo sobre costo")
    .closest("article")!;
  expect(markup.querySelector("strong")?.textContent).toBe("0%");
  cleanup();
  mount(<CotizadorPage />);
  fireEvent.change(screen.getByLabelText("Cantidad del modelo 1"), {
    target: { value: "10" },
  });
  expect(
    screen.getByRole("article", { name: "Resumen del pedido" }).textContent,
  ).toContain("$350.00");
});
it("limita la lista al cuarto modelo y conserva la selección al eliminar otro renglón", () => {
  mount(<CotizadorPage />);
  for (let count = 2; count <= 4; count++) {
    fireEvent.click(screen.getByRole("button", { name: "Agregar modelo" }));
    expect(
      screen.getAllByRole("region", { name: /Editar modelo/ }),
    ).toHaveLength(1);
    expect(
      screen
        .getByRole("button", { name: "Contraer modelo " + count })
        .getAttribute("aria-expanded"),
    ).toBe("true");
  }
  expect(screen.getByLabelText("Modelos del pedido").className).toContain(
    "quote-items-scroll",
  );
  fireEvent.click(screen.getByRole("button", { name: "Quitar modelo 2" }));
  expect(
    (screen.getByLabelText("Modelo de vela 3") as HTMLSelectElement).value,
  ).toBe(seedV4.models[3].id);
  expect(screen.getByLabelText("Modelos del pedido").className).not.toContain(
    "quote-items-scroll",
  );
  fireEvent.click(screen.getByRole("button", { name: "Quitar modelo 3" }));
  expect(screen.getByRole("region", { name: "Editar modelo 2" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Quitar modelo 2" }));
  expect(
    screen
      .getByRole("button", { name: "Quitar modelo 1" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(screen.getByText("PRECIO FINAL POR VELA")).toBeTruthy();
});
it("bloquea márgenes invertidos y mezcla incompleta sin romper el formulario", async () => {
  mount(<MayoreoPePage />);
  await screen.findByText("Volumen y equilibrio.");
  fireEvent.change(screen.getByLabelText("Margen Medio Mayoreo"), {
    target: { value: "35" },
  });
  expect(
    screen
      .getByRole("button", { name: "Guardar ajustes" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(screen.getByRole("alert").textContent).toMatch(
    /márgenes deben disminuir/,
  );
  fireEvent.change(screen.getByLabelText("Margen Medio Mayoreo"), {
    target: { value: "25" },
  });
  fireEvent.change(screen.getByLabelText("Mezcla VEL-01"), {
    target: { value: "20" },
  });
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toMatch(/100%/),
  );
  fireEvent.change(screen.getByLabelText("Margen Menudeo"), {
    target: { value: "100" },
  });
  expect(
    screen
      .getByRole("button", { name: "Guardar ajustes" })
      .hasAttribute("disabled"),
  ).toBe(true);
});
