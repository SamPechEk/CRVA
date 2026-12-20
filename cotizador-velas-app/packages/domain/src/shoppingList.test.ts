import { describe, expect, it } from "vitest";
import { seedV4 as seed } from "../../../src/domain/seedV4";
import { calculateModel, D } from "../../../src/domain/formulas";
import { calculateShoppingList, type ProductionItem } from "./shoppingList";
const item = (index: number, quantity: number): ProductionItem => ({
  modelId: seed.models[index].id,
  modelCode: seed.models[index].code,
  modelName: seed.models[index].name,
  quantity,
  recipeItems: seed.models[index].recipeItems,
  batchConfig: seed.models[index].batchConfig,
});
const line = (result: ReturnType<typeof calculateShoppingList>, id: string) =>
  result.lines.find((l) => l.material.id === id)!;
describe("Lista de compras con datos reales v4", () => {
  it("10 VEL-01: explota dosis exactas, redondea paquetes y excluye trabajo y energía", () => {
    const result = calculateShoppingList([item(0, 10)], seed.materials);
    for (const [id, exact, packs, cost, left] of [
      ["INS-03", "300", "1", "98", "700"],
      ["INS-05", "1.5", "1", "80", "18.5"],
      ["EMP-07", "10", "1", "50", "2"],
      ["EMP-02", "10", "1", "50", "40"],
      ["INS-07", "10", "1", "99", "90"],
      ["INS-06", "1", "1", "70", "7"],
    ]) {
      const row = line(result, id);
      expect(row, `Insumo ${id}`).toBeDefined();
      expect(
        [
          row.cantidad_exacta,
          row.paquetes_a_comprar,
          row.desembolso_estimado_compra,
          row.sobrante_estimado,
        ].map((v) => v.toString()),
      ).toEqual([exact, packs, cost, left]);
    }
    expect(result.lines.every((l) => l.material.systemRole === "NONE")).toBe(
      true,
    );
    expect(
      result.lines.every((l) => l.material.category !== "Costos indirectos"),
    ).toBe(true);
    expect(result.totals.total_velas.toString()).toBe("10");
    expect(result.totals.total_modelos_distintos).toBe(1);
    expect(result.production.costo_reposo.toString()).toBe("0");
  });
  it("10 VEL-01 + 15 VEL-02: deduplica insumos y conserva su trazabilidad", () => {
    const result = calculateShoppingList(
      [item(0, 10), item(1, 15)],
      seed.materials,
    );
    for (const id of ["EMP-02", "INS-07"]) {
      expect(line(result, id).cantidad_exacta.toString()).toBe("25");
      expect(line(result, id).paquetes_a_comprar.toString()).toBe("1");
    }
    const essence = line(result, "INS-05");
    expect(essence.cantidad_exacta.toString()).toBe("3");
    expect(essence.paquetes_a_comprar.toString()).toBe("1");
    expect(
      essence.origenes.map((o) => [o.modelCode, o.cantidad.toString()]),
    ).toEqual([
      ["VEL-01", "1.5"],
      ["VEL-02", "1.5"],
    ]);
    expect(result.totals.total_velas.toString()).toBe("25");
    expect(result.totals.total_modelos_distintos).toBe(2);
  });
  it("Ya tengo reduce faltantes, llega a cero paquetes y conserva sobrantes previos", () => {
    const result = calculateShoppingList([item(0, 10)], seed.materials, {
      onHandByMaterialId: { "INS-03": 1000, "INS-05": "1", "EMP-07": -1 },
    });
    expect(line(result, "INS-03").faltante_por_comprar.toString()).toBe("0");
    expect(line(result, "INS-03").paquetes_a_comprar.toString()).toBe("0");
    expect(line(result, "INS-03").sobrante_estimado.toString()).toBe("700");
    expect(line(result, "INS-05").faltante_por_comprar.toString()).toBe("0.5");
    expect(line(result, "EMP-07").ya_tengo.toString()).toBe("0");
    expect(result.totals.total_insumos_por_comprar).toBe(
      result.lines.length - 1,
    );
  });
  it("colchón 10% es exacto y redondea paquetes sin alterar consumo ni recursos", () => {
    const original = calculateShoppingList([item(0, 12)], seed.materials);
    const result = calculateShoppingList([item(0, 12)], seed.materials, {
      bufferPct: 0.1,
    });
    expect(line(result, "INS-03").cantidad_con_colchon.toString()).toBe("396");
    expect(line(result, "EMP-07").paquetes_a_comprar.toString()).toBe("2");
    expect(line(result, "EMP-07").cantidad_con_colchon.toString()).toBe("13.2");
    expect(result.totals.total_costo_proporcional.toString()).toBe(
      original.totals.total_costo_proporcional.toString(),
    );
    expect(result.production.minutos_activos_totales.toString()).toBe(
      original.production.minutos_activos_totales.toString(),
    );
    expect(
      calculateShoppingList([item(0, 10)], seed.materials, {
        bufferPct: "0.05",
      }).lines[0].cantidad_con_colchon.toString(),
    ).toBe(
      calculateShoppingList([item(0, 10)], seed.materials)
        .lines[0].cantidad_exacta.times("1.05")
        .toString(),
    );
  });
  it("suma piezas repetidas antes de estimar lotes", () => {
    const reordered = item(0, 2);
    reordered.batchConfig = Object.fromEntries(
      Object.entries(reordered.batchConfig!).reverse(),
    ) as unknown as NonNullable<ProductionItem["batchConfig"]>;
    const result = calculateShoppingList(
      [item(0, 1), reordered],
      seed.materials,
    );
    expect(result.models).toHaveLength(1);
    expect(result.models[0].quantity.toString()).toBe("3");
    expect(result.models[0].lotes_estimados?.toString()).toBe("1");
    expect(result.production.minutos_activos_totales.toString()).toBe("16");
    expect(result.production.energia_total_kwh.toString()).toBe("0.1");
    expect(line(result, "INS-03").cantidad_exacta.toString()).toBe("90");
  });
  it("incluye merma sólo al solicitarla y reconcilia el costo con el dominio de cotización", () => {
    const result = calculateShoppingList([item(0, 3)], seed.materials, {
      includeConsumables: true,
    });
    expect(line(result, "IND-03").cantidad_exacta.toString()).toBe("0.75");
    const full = result.totals.total_costo_proporcional
      .plus(result.production.costo_mano_obra)
      .plus(result.production.costo_energia);
    expect(
      full
        .minus(calculateModel(seed.models[0], seed.materials).cost.times(3))
        .abs()
        .lt("0.000000000000000000000000000000001"),
    ).toBe(true);
    expect(result.production.costo_indirecto_estimado.toString()).toBe(
      result.production.costo_mano_obra
        .plus(result.production.costo_energia)
        .plus(result.production.costo_consumibles)
        .toString(),
    );
  });
  it("conserva las recetas distintas de un mismo modelo al consolidar", () => {
    const version = item(0, 10);
    const altered = {
      ...version,
      recipeItems: version.recipeItems.map((r) =>
        r.materialId === "INS-03" ? { ...r, quantityPerCandle: "20" } : r,
      ),
    };
    const result = calculateShoppingList([version, altered], seed.materials);
    expect(line(result, "INS-03").cantidad_exacta.toString()).toBe("500");
    expect(result.models[0].quantity.toString()).toBe("20");
    expect(result.models[0].variants).toBe(2);
    expect(line(result, "INS-03").origenes).toHaveLength(1);
  });
  it("convierte g/kg con la presentación actual y bloquea unidades incompatibles", () => {
    const source = {
      ...item(0, 10),
      materialUnits: { "INS-03": "g" as const },
    };
    const catalog = seed.materials.map((m) =>
      m.id === "INS-03"
        ? { ...m, unit: "kg" as const, quantityPurchased: "1" }
        : m,
    );
    expect(
      line(
        calculateShoppingList([source], catalog),
        "INS-03",
      ).cantidad_exacta.toString(),
    ).toBe("0.3");
    expect(() =>
      calculateShoppingList(
        [{ ...source, materialUnits: { "INS-03": "pza" } }],
        catalog,
      ),
    ).toThrow(/convertir/);
  });
  it("mantiene recursos antiguos por vela aunque se estime con un lote actual", () => {
    const source = {
      ...item(0, 3),
      resourcePerCandle: { laborMinutes: "6", energyKwh: "0.1" },
      batchConfig: null,
    };
    const result = calculateShoppingList([source], seed.materials);
    expect(result.production.minutos_activos_totales.toString()).toBe("18");
    expect(result.production.energia_total_kwh.toString()).toBe("0.3");
    expect(result.production.lotes_estimados).toBeNull();
  });
  it("usa precios actuales y no muta datos ni la configuración Decimal del cotizador", () => {
    const initial = JSON.stringify(seed);
    const result = calculateShoppingList([item(0, 10)], seed.materials);
    const catalog = seed.materials.map((m) =>
      m.id === "INS-03"
        ? {
            ...m,
            totalPrice: seed.materials.find((m) => m.id === "INS-01")!
              .totalPrice,
          }
        : m,
    );
    expect(
      line(
        calculateShoppingList([item(0, 10)], catalog),
        "INS-03",
      ).desembolso_estimado_compra.toString(),
    ).toBe("139");
    expect(line(result, "INS-03").desembolso_estimado_compra.toString()).toBe(
      "98",
    );
    expect(JSON.stringify(seed)).toBe(initial);
    expect(D(1).div(3).toString().length).toBe(42);
  });
  it("rechaza datos inválidos y nunca da un total parcial con un material ausente", () => {
    for (const qty of [0, -1, 1.5, NaN, Infinity])
      expect(() =>
        calculateShoppingList([item(0, qty)], seed.materials),
      ).toThrow();
    expect(() =>
      calculateShoppingList([item(0, 10)], seed.materials, {
        bufferPct: "0.15",
      }),
    ).toThrow(/colchón/);
    expect(() =>
      calculateShoppingList(
        [item(0, 10)],
        seed.materials.filter((m) => m.id !== "INS-03"),
      ),
    ).toThrow(/No existe/);
    expect(() =>
      calculateShoppingList(
        [item(0, 10)],
        seed.materials.map((m) =>
          m.id === "INS-03" ? { ...m, quantityPurchased: "0" } : m,
        ),
      ),
    ).toThrow(/mayor a cero/);
    expect(
      calculateShoppingList(
        [],
        seed.materials,
      ).totals.total_desembolso_tienda.toString(),
    ).toBe("0");
  });
});
