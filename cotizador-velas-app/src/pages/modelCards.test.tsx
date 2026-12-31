// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { seedV4 } from "../domain/seedV4";
import { money } from "../domain/formulas";
import { calculateSaleModel } from "../domain/finalPrice";
vi.mock("../services/container", () => ({
  services: { media: { getOptimizedUrl: (url: string) => url } },
}));
import CatalogoPage from "./CatalogoPage";
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
});
afterEach(cleanup);
// Existing Cloudinary reference read from the model reported by the user; never uploaded by this test.
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
it("resume foto, nombre y precio final; oculta cifras y administración hasta abrir detalle", () => {
  const catalog = structuredClone(seedV4);
  catalog.settings!.defaultIvaPct = "0.16";
  catalog.models[0].imageUrl = photo;
  catalog.models[1] = {
    ...catalog.models[1],
    priceIsCustom: true,
    customFinalPrice: "50",
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(["catalog"], catalog);
  const { container } = render(
    <QueryClientProvider client={client}>
      <CatalogoPage />
    </QueryClientProvider>,
  );
  const cards = container.querySelectorAll("article.model-card");
  for (const [index, model] of catalog.models.entries()) {
    const card = within(cards[index] as HTMLElement);
    const c = calculateSaleModel(model, catalog.materials, catalog.settings!);
    expect(
      card.getByRole("heading", {
        name: model.name.replace(model.code + " ", ""),
      }),
    ).toBeDefined();
    expect(card.getByText(model.presentation)).toBeDefined();
    expect(card.queryByText(money(c.cost))).toBeNull();
    expect(card.queryByText("Automático")).toBeNull();
    expect(card.queryByText(/Descripción, orden y foto/)).toBeNull();
    expect(card.queryByText(money(c.calculatedPrice))).toBeNull();
    expect(card.queryByText(/Falta una fotografía/)).toBeNull();
    expect(card.getByText(money(c.price))).toBeDefined();
    fireEvent.click(
      card.getByRole("button", { name: "Ver detalle de " + model.name }),
    );
    const detail = within(
      card.getByRole("region", { name: "Detalle de " + model.name }),
    );
    expect(detail.getByText(money(c.cost))).toBeDefined();
    expect(detail.getByText(money(c.calculatedPrice))).toBeDefined();
    expect(detail.getByText(/Descripción, orden y foto/)).toBeDefined();
    fireEvent.click(
      card.getByRole("button", { name: "Ocultar detalle de " + model.name }),
    );
    expect(card.getByRole("button", { name: "Editar receta" })).toBeDefined();
    expect(
      card.getByRole("button", { name: "Más acciones de " + model.name }),
    ).toBeDefined();
  }
  const image = screen.getByRole("img", { name: catalog.models[0].name });
  expect(image.closest(".model-image")).not.toBeNull();
  expect(cards[1].querySelector(".candle-illustration")).not.toBeNull();
  for (const [index, model] of catalog.models.entries()) {
    const eye = within(cards[index] as HTMLElement).getByRole("button", {
      name: "No visible en catálogo · " + model.name,
    }) as HTMLButtonElement;
    expect(eye.disabled).toBe(false);
    expect(eye.getAttribute("aria-pressed")).toBe("false");
  }
  fireEvent.error(image);
  expect(cards[0].querySelector(".candle-illustration")).not.toBeNull();
  expect(
    within(cards[0] as HTMLElement).getByRole("button", {
      name: "Editar receta",
    }),
  ).toBeDefined();
});
