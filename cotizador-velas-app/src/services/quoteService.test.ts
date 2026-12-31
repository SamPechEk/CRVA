import { expect, it, vi } from "vitest";
vi.mock("./container", () => ({
  services: { media: { getOptimizedUrl: (url: string) => url } },
}));
import { generatePdf } from "./pdfService";
import { seedV4 as s } from "../domain/seedV4";
import {
  draftOrderQuote,
  duplicateQuote,
  type OrderItem,
} from "./quoteService";
import { quoteSchema } from "../domain/validations";
import { commercialQuote } from "./commercial";
import { whatsappText } from "./whatsappService";
const create = (items: OrderItem[], iva = "0.16") =>
  draftOrderQuote(
    items,
    s.materials,
    s.settings!,
    ".3",
    iva,
    null,
    "Pedido mixto",
    "",
    "Menudeo",
  );
it("genera un PDF con los dos modelos y el total del pedido", async () => {
  const q = create([
    {
      model: { ...s.models[0], name: "Modelo A", imageUrl: null },
      quantity: 2,
    },
    {
      model: { ...s.models[1], name: "Modelo B", imageUrl: null },
      quantity: 3,
    },
  ]);
  q.businessSnapshot.logoUrl = null;
  const pdf = (await generatePdf(q)).output();
  expect(pdf).toContain("Modelo A");
  expect(pdf).toContain("Modelo B");
  expect(pdf).toContain("185.60");
  expect(pdf).not.toContain("Parafina");
});
it("conserva la precisión del dominio al sumar modelos, IVA y costos", () => {
  const q = create([
    { model: s.models[0], quantity: 2 },
    { model: s.models[1], quantity: 3 },
  ]);
  expect(q.items.map((i) => [i.quantity, i.unitPrice, i.subtotal])).toEqual([
    [2, "35", "70"],
    [3, "30", "90"],
  ]);
  expect([q.subtotal, q.iva, q.total, q.productionCost, q.profit]).toEqual([
    "160",
    "25.6",
    "185.6",
    "106.27",
    "53.73",
  ]);
  expect(new Set(q.costBreakdownSnapshot.map((l) => l.modelId))).toEqual(
    new Set([s.models[0].id, s.models[1].id]),
  );
  expect(quoteSchema.parse(q).costBreakdownSnapshot).toEqual(
    q.costBreakdownSnapshot,
  );
  const copy = duplicateQuote(q);
  expect(copy.items.map((i) => i.quoteId)).toEqual([copy.id, copy.id]);
  expect(copy.costBreakdownSnapshot).toEqual(q.costBreakdownSnapshot);
  expect(copy.total).toBe(q.total);
  for (const output of [JSON.stringify(commercialQuote(q)), whatsappText(q)]) {
    for (const model of s.models.slice(0, 2))
      expect(output).toContain(model.name);
    expect(output).not.toMatch(
      /Parafina|productionCost|costBreakdown|106\.27|45\.54/,
    );
  }
  const old = {
    ...q,
    costBreakdownSnapshot: q.costBreakdownSnapshot.map(
      ({ modelId, modelName, quantity, ...line }) => line,
    ),
  };
  expect(quoteSchema.safeParse(old).success).toBe(true);
});
it("rechaza pedidos vacíos, modelos repetidos o inactivos y cantidades inválidas", () => {
  expect(() => create([])).toThrow();
  expect(() =>
    create([
      { model: s.models[0], quantity: 1 },
      { model: s.models[0], quantity: 2 },
    ]),
  ).toThrow();
  expect(() =>
    create([{ model: { ...s.models[0], isActive: false }, quantity: 1 }]),
  ).toThrow();
  for (const quantity of [0, -1, 1.5, NaN, Infinity])
    expect(() => create([{ model: s.models[0], quantity }])).toThrow();
});

it("suma IVA sobre el subtotal mixto sin cambiar utilidad y conserva cifras en las salidas comerciales", async () => {
  const order = [
    { model: { ...s.models[0], imageUrl: null }, quantity: 2 },
    {
      model: {
        ...s.models[1],
        priceIsCustom: true,
        customFinalPrice: "50",
        imageUrl: null,
      },
      quantity: 3,
    },
  ];
  const zero = create(order, "0"),
    taxed = create(order);
  expect(taxed.items.map((i) => [i.unitPrice, i.subtotal])).toEqual([
    ["35", "70"],
    ["50", "150"],
  ]);
  expect([taxed.subtotal, taxed.iva, taxed.total]).toEqual([
    "220",
    "35.2",
    "255.2",
  ]);
  expect([zero.subtotal, zero.iva, zero.total]).toEqual(["220", "0", "220"]);
  expect(taxed.profit).toBe(zero.profit);
  expect(taxed.productionCost).toBe(zero.productionCost);
  const commercial = commercialQuote(taxed);
  expect([commercial.subtotal, commercial.tax, commercial.total]).toEqual([
    "$220.00",
    "$35.20",
    "$255.20",
  ]);
  expect(commercial.items[1].unitPrice).toBe("$50.00");
  const text = whatsappText(taxed);
  for (const value of ["$220.00", "$35.20", "$255.20"])
    expect(text).toContain(value);
  taxed.businessSnapshot.logoUrl = null;
  const pdf = (await generatePdf(taxed)).output();
  for (const value of ["220.00", "35.20", "255.20"])
    expect(pdf).toContain(value);
});
