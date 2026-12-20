import { expect, it } from "vitest";
import { seedV4 as s } from "../domain/seedV4";
import { quoteSchema } from "../domain/validations";
import { calculateShoppingList } from "../domain/shoppingList";
import { draftOrderQuote, duplicateQuote } from "./quoteService";
import {
  quoteShoppingSource,
  shoppingQuantity,
  shoppingDuration,
} from "./shoppingService";
const quote = () =>
  draftOrderQuote(
    [{ model: s.models[0], quantity: 10 }],
    s.materials,
    s.settings!,
    ".3",
    "0",
    null,
    "",
    "",
    "Menudeo",
  );
it("congela receta y lote nuevos sin cambiar la cotización ni adoptar la receta actual", () => {
  const q = quote(),
    snapshot = JSON.stringify(q);
  const changed = s.models.map((m) =>
    m.id === s.models[0].id
      ? {
          ...m,
          isActive: false,
          recipeItems: [],
          batchConfig: { ...m.batchConfig, candlesPerBatch: 1 },
        }
      : m,
  );
  const source = quoteShoppingSource(q, changed, s.materials);
  const result = calculateShoppingList(source.items, s.materials);
  expect(
    result.lines
      .find((l) => l.material.id === "INS-03")
      ?.cantidad_exacta.toString(),
  ).toBe("300");
  expect(result.models[0].lotes_estimados?.toString()).toBe("4");
  expect(source.warnings.join(" ")).toMatch(/archivado.*versión guardada/);
  expect(JSON.stringify(q)).toBe(snapshot);
  expect(quoteSchema.parse(q).items[0].productionSnapshot).toEqual(
    q.items[0].productionSnapshot,
  );
  expect(duplicateQuote(q).items[0].productionSnapshot).toEqual(
    q.items[0].productionSnapshot,
  );
});
it("lee snapshots antiguos sin modificar sus dosis, minutos o energía", () => {
  const q = quote();
  delete q.items[0].productionSnapshot;
  q.costBreakdownSnapshot = q.costBreakdownSnapshot.map(
    ({ modelId, modelName, quantity, ...line }) => line,
  );
  const source = quoteShoppingSource(
    q,
    s.models.map((m) => ({
      ...m,
      batchConfig: {
        ...m.batchConfig,
        candlesPerBatch: 1,
        meltPourMinutesBatch: "0",
      },
    })),
    s.materials,
  );
  expect(source.items[0].resourcePerCandle?.laborMinutes).toBe("5.333333");
  expect(
    source.items[0].recipeItems.find((r) => r.materialId === "INS-03")
      ?.quantityPerCandle,
  ).toBe("30");
  expect(source.warnings.join(" ")).toContain("sin lote congelado");
  expect(quoteSchema.safeParse(q).success).toBe(true);
});
it("un modelo antiguo eliminado conserva dosis y señala lotes desconocidos", () => {
  const q = quote();
  delete q.items[0].productionSnapshot;
  const source = quoteShoppingSource(q, [], s.materials);
  expect(source.items[0].batchConfig).toBeNull();
  expect(
    calculateShoppingList(source.items, s.materials).production.lotes_estimados,
  ).toBeNull();
});
it("bloquea un snapshot ambiguo o un insumo ausente sin sustituirlo por la receta actual", () => {
  const q = quote();
  delete q.items[0].productionSnapshot;
  q.costBreakdownSnapshot = [];
  expect(() => quoteShoppingSource(q, s.models, s.materials)).toThrow(
    /no hay receta identificable/,
  );
  expect(() =>
    quoteShoppingSource(
      quote(),
      s.models,
      s.materials.filter((m) => m.id !== "INS-03"),
    ),
  ).toThrow(/No existe/);
});
it("formatea decimales sin insertar separadores en la fracción", () => {
  expect(shoppingQuantity("1000.333333")).toBe("1,000.333333");
  expect(shoppingQuantity("0.033333")).toBe("0.033333");
  expect(shoppingDuration("160")).toBe("2 h 40 min");
});
