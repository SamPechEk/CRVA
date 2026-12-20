// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
  within,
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
    items: s.models.slice(0, 2).map((model, index) =>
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

it("compone portada y contraportada con datos públicos, fecha real y referencias numeradas según el orden", async () => {
  const data = payload();
  const original = JSON.stringify(data);
  load.mockResolvedValue(data);
  const { container } = mount();
  await screen.findByRole("heading", { name: s.models[0].name });
  const business = data.config!.businessName || "Velas artesanales";
  const cover = screen.getByRole("region", { name: business });
  const back = screen.getByRole("region", { name: "Contraportada" });
  const edition = new Intl.DateTimeFormat("es-MX", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(data.config!.updatedAt));
  expect(within(cover).getByRole("heading", { level: 1 }).textContent).toBe(
    business,
  );
  expect(
    within(cover)
      .getByText(`Actualizado · ${edition}`)
      .getAttribute("datetime"),
  ).toBe(data.config!.updatedAt);
  expect(within(back).getByText(business)).toBeDefined();
  expect(within(back).getByText(`Actualizado · ${edition}`)).toBeDefined();
  expect(
    screen.getByRole("region", { name: "Índice del catálogo" }),
  ).toBeDefined();
  expect(
    screen.getByRole("link", { name: "Ir a las velas" }).getAttribute("href"),
  ).toBe("#catalogo-fichas");
  const first = () =>
    within(container.querySelector("article.model-card") as HTMLElement);
  expect(first().getByLabelText("Ficha 01")).toBeDefined();
  expect(first().getByText(`Ref. ${data.items[1].code}`)).toBeDefined();
  fireEvent.change(screen.getByLabelText("Ordenar"), {
    target: { value: "price-down" },
  });
  expect(first().getByRole("heading").textContent).toBe(data.items[0].name);
  expect(first().getByLabelText("Ficha 01")).toBeDefined();
  expect(first().getByText(`Ref. ${data.items[0].code}`)).toBeDefined();
  fireEvent.change(screen.getByLabelText("Buscar por nombre"), {
    target: { value: "chica" },
  });
  expect(first().getByRole("heading").textContent).toBe(data.items[1].name);
  expect(first().getByLabelText("Ficha 01")).toBeDefined();
  expect(JSON.stringify(data)).toBe(original);
  expect(load).toHaveBeenCalledTimes(1);
});

it("conserva el tema, el contacto válido y los enlaces de pedido; no inventa fechas ni teléfonos", async () => {
  const data = payload();
  data.config!.whatsappPedidos = "525500000000";
  load.mockResolvedValue(data);
  const first = mount();
  await screen.findByRole("heading", { name: s.models[0].name });
  expect(
    screen.getAllByText(
      `WhatsApp de pedidos · +${data.config!.whatsappPedidos}`,
    ),
  ).toHaveLength(2);
  const links = screen.getAllByRole("link", { name: "Pedir por WhatsApp" });
  expect(links).toHaveLength(data.items.length);
  const url = new URL(links[0].getAttribute("href")!);
  expect(url.pathname).toBe(`/${data.config!.whatsappPedidos}`);
  expect(url.searchParams.get("text")).toContain(data.items[1].name);
  fireEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(screen.getByRole("button", { name: "Modo claro" })).toBeDefined();
  expect(
    screen
      .getAllByRole("link", { name: "Pedir por WhatsApp" })[0]
      .getAttribute("href"),
  ).toBe(links[0].getAttribute("href"));
  first.unmount();
  load.mockResolvedValue({ items: data.items, config: null });
  const second = mount();
  await screen.findByRole("heading", { name: s.models[0].name });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Velas artesanales",
  );
  expect(second.container.querySelector("time")).toBeNull();
  expect(screen.queryByText(/WhatsApp de pedidos/)).toBeNull();
  expect(screen.queryByRole("link", { name: "Pedir por WhatsApp" })).toBeNull();
});

it("muestra el código y nunca el UUID; conserva documentos antiguos sin referencia y una sola portada", async () => {
  const data = payload();
  // Identificador de un modelo existente: nunca debe imprimirse en la ficha.
  const uuid = "487d8cd0-d0c7-493c-ae8a-20eff872f377";
  data.items[0].modelId = uuid;
  const legacy = { ...data.items[1] };
  delete legacy.code;
  data.items[1] = legacy;
  load.mockResolvedValue(data);
  const { container } = mount();
  await screen.findByRole("heading", { name: data.items[0].name });
  const cards = container.querySelectorAll("article.model-card");
  expect(
    within(cards[1] as HTMLElement).getByText(`Ref. ${data.items[0].code}`),
  ).toBeDefined();
  expect(within(cards[0] as HTMLElement).queryByText(/^Ref\./)).toBeNull();
  expect(container.textContent).not.toContain(uuid);
  expect(container.querySelector(".public-catalog-header")).toBeNull();
  expect(container.querySelectorAll(".public-catalog-cover")).toHaveLength(1);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(
    within(screen.getByRole("region", { name: "Velas artesanales" })).getByRole(
      "button",
      { name: "Modo oscuro" },
    ),
  ).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(screen.getAllByRole("button", { name: "Modo claro" })).toHaveLength(1);
});

it.each(["light", "dark"])(
  "eleva el contraste de los textos secundarios públicos en modo %s",
  (theme) => {
    const publicCSS = readFileSync("src/publicCatalog.css", "utf8");
    const themeCSS = readFileSync("src/theme/theme.css", "utf8");
    const publicBlock = publicCSS.match(
      theme === "dark"
        ? /\.dark \.public-catalog\s*\{([^}]+)\}/
        : /(?:^|\n)\.public-catalog\s*\{([^}]+)\}/,
    )![1];
    const themeBlock = themeCSS.match(
      theme === "dark" ? /:root\.dark\s*\{([^}]+)\}/ : /:root\s*\{([^}]+)\}/,
    )![1];
    const secondary = publicBlock.match(/--muted:\s*(#[a-f\d]{6})/i)![1];
    const luminance = (hex: string) => {
      const rgb = hex
        .match(/[a-f\d]{2}/gi)!
        .map((v) => parseInt(v, 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    };
    for (const surface of ["paper", "canvas"]) {
      const background = themeBlock.match(
        new RegExp(`--${surface}:\\s*(#[a-f\\d]{6})`, "i"),
      )![1];
      const values = [luminance(secondary), luminance(background)].sort(
        (a, b) => a - b,
      );
      expect((values[1] + 0.05) / (values[0] + 0.05)).toBeGreaterThanOrEqual(7);
    }
  },
);
