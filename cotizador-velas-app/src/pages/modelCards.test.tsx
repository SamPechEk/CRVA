// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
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
afterEach(cleanup);
// Existing Cloudinary reference read from the model reported by the user; never uploaded by this test.
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
it("renderiza foto y placeholder junto con nombre, presentación, costos, precio y acciones", () => {
  const catalog = structuredClone(seedV4);
  catalog.models[0].imageUrl = photo;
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
    expect(card.getByText(money(c.cost))).toBeDefined();
    expect(card.getByText(money(c.final))).toBeDefined();
    expect(card.getByText(money(c.calculatedPrice))).toBeDefined();
    expect(card.getByRole("button", { name: "Editar receta" })).toBeDefined();
    expect(card.getByRole("button", { name: "Desactivar" })).toBeDefined();
    expect(
      cards[index]
        .querySelector(".model-image")
        ?.nextElementSibling?.classList.contains("model-card-body"),
    ).toBe(true);
  }
  const image = screen.getByRole("img", { name: catalog.models[0].name });
  expect(image.closest(".model-image")).not.toBeNull();
  expect(cards[1].querySelector(".candle-illustration")).not.toBeNull();
  expect(
    (within(cards[0] as HTMLElement).getByRole("switch") as HTMLInputElement)
      .disabled,
  ).toBe(false);
  expect(
    (within(cards[1] as HTMLElement).getByRole("switch") as HTMLInputElement)
      .disabled,
  ).toBe(true);
  expect(
    within(cards[1] as HTMLElement).getByText(/Falta una fotografía válida/),
  ).toBeDefined();
  fireEvent.error(image);
  expect(cards[0].querySelector(".candle-illustration")).not.toBeNull();
  expect(
    within(cards[0] as HTMLElement).getByRole("button", {
      name: "Editar receta",
    }),
  ).toBeDefined();
});
