import { expect, it } from "vitest";
import { calculateSaleModel, roundFinalPrice } from "./finalPrice";
import { calculateModel, D } from "./formulas";
import { seedV4 as s } from "./seedV4";
import { modelSchema, settingsSchema, quoteSchema } from "./validations";
import { draftQuote, duplicateQuote } from "../services/quoteService";
import { projectPublicModel } from "./publicCatalogProjection";

it.each([
  [1, "22"],
  [5, "25"],
  [10, "30"],
] as const)("redondea 21.27 hacia arriba a múltiplos de %s", (step, result) => {
  expect(roundFinalPrice("21.27", step).toString()).toBe(result);
  expect(roundFinalPrice(result, step).toString()).toBe(result);
  expect(roundFinalPrice("0", step).toString()).toBe("0");
  expect(roundFinalPrice("25.0000000000000000001", 5).toString()).toBe("30");
});
it("lee modelos antiguos como automáticos a $5 sin tocar la fórmula calculada", () => {
  const model = modelSchema.parse(s.models[0]);
  const settings = settingsSchema.parse(s.settings!);
  const a = calculateSaleModel(model, s.materials, settings);
  expect(
    a.calculatedPrice.eq(
      calculateModel(
        model,
        s.materials,
        settings.defaultMarginPct,
        settings.defaultIvaPct,
      ).final,
    ),
  ).toBe(true);
  expect(a.priceIsCustom).toBe(false);
  expect(a.final.toString()).toBe("35");
  const mats = s.materials.map((m) => ({
    ...m,
    totalPrice: D(m.totalPrice).times(2).toString(),
  }));
  const b = calculateSaleModel(model, mats, settings);
  expect(b.calculatedPrice.gt(a.calculatedPrice)).toBe(true);
  expect(b.final.gt(a.final)).toBe(true);
  expect(b.cost.minus(a.cost.times(2)).abs().lt("1e-35")).toBe(true);
});
it("conserva el personalizado al cambiar receta, costos, margen y modo; volver a automático lo libera", () => {
  const model = { ...s.models[0], priceIsCustom: true, customFinalPrice: "25" };
  const original = calculateSaleModel(model, s.materials, s.settings!);
  const recipe = {
    ...model,
    recipeItems: model.recipeItems.map((r) => ({
      ...r,
      quantityPerCandle: D(r.quantityPerCandle).times(2).toString(),
    })),
  };
  const changed = calculateSaleModel(
    recipe,
    s.materials,
    { ...s.settings!, finalPriceRounding: 10 },
    "0.4",
  );
  expect(changed.final.toString()).toBe("25");
  expect(changed.calculatedPrice.gt(original.calculatedPrice)).toBe(true);
  expect(changed.difference.eq(D(25).minus(changed.calculatedPrice))).toBe(
    true,
  );
  expect(
    calculateSaleModel({ ...recipe, priceIsCustom: false }, s.materials, {
      ...s.settings!,
      finalPriceRounding: 10,
    }).final.eq(roundFinalPrice(calculateModel(recipe, s.materials).final, 10)),
  ).toBe(true);
  for (const step of [1, 5, 10] as const) {
    expect(
      calculateSaleModel(model, s.materials, {
        ...s.settings!,
        finalPriceRounding: step,
      }).final.toString(),
    ).toBe("25");
    expect(
      calculateSaleModel(s.models[0], s.materials, {
        ...s.settings!,
        finalPriceRounding: step,
      }).final.eq(roundFinalPrice(original.calculatedPrice, step)),
    ).toBe(true);
  }
});
it("advierte bajo costo sin impedir guardar o cotizar pérdidas y no altera snapshots anteriores", () => {
  const model = { ...s.models[0], priceIsCustom: true, customFinalPrice: "1" };
  expect(modelSchema.safeParse(model).success).toBe(true);
  expect(calculateSaleModel(model, s.materials, s.settings!).belowCost).toBe(
    true,
  );
  const quote = draftQuote(
    model,
    s.materials,
    s.settings!,
    3,
    "0.3",
    "0.16",
    null,
    "",
    "",
    "Menudeo",
  );
  expect(quote.total).toBe("3");
  expect(D(quote.profit).lt(0)).toBe(true);
  expect(quoteSchema.safeParse(quote).success).toBe(true);
  const frozen = JSON.stringify(quote);
  calculateSaleModel(
    model,
    s.materials,
    { ...s.settings!, finalPriceRounding: 10 },
    "0.5",
  );
  expect(JSON.stringify(quote)).toBe(frozen);
  expect(duplicateQuote(quote).items.map((i) => i.unitPrice)).toEqual(
    quote.items.map((i) => i.unitPrice),
  );
  expect(
    modelSchema.safeParse({ ...model, customFinalPrice: undefined }).success,
  ).toBe(false);
});
it("usa Margen inicial como mínimo para advertir incluso si el personalizado cubre el costo", () => {
  const sale = calculateSaleModel(
    { ...s.models[0], priceIsCustom: true, customFinalPrice: "25" },
    s.materials,
    s.settings!,
  );
  expect(sale.belowCost).toBe(false);
  expect(sale.belowMinimumMargin).toBe(true);
  expect(
    calculateSaleModel(
      { ...s.models[0], priceIsCustom: true, customFinalPrice: "25" },
      s.materials,
      { ...s.settings!, defaultMarginPct: "0.05" },
    ).belowMinimumMargin,
  ).toBe(false);
});
it("publica únicamente el precio de venta con IVA, sin precio calculado, costo, margen ni bandera", () => {
  const model = {
    ...s.models[0],
    imageUrl:
      "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp",
    publicCatalogVisible: true,
  };
  const settings = { ...s.settings!, defaultIvaPct: "0.16" };
  const automatic = projectPublicModel(
    model,
    s.materials,
    settings,
    new Date().toISOString(),
  );
  expect(automatic.retailPrice).toBe("40");
  const custom = projectPublicModel(
    { ...model, priceIsCustom: true, customFinalPrice: "25" },
    s.materials,
    settings,
    new Date().toISOString(),
  );
  expect(custom.retailPrice).toBe("25");
  for (const key of [
    "calculatedPrice",
    "cost",
    "marginPct",
    "priceIsCustom",
    "customFinalPrice",
    "recipeItems",
  ])
    expect(custom).not.toHaveProperty(key);
});
