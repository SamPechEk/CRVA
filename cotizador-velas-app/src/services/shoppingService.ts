import { z } from "zod";
import type Decimal from "decimal.js";
import {
  modelRecipeSchema,
  modelBatchSchema,
  numeric,
  quoteSchema,
} from "../domain/validations";
import {
  units,
  type CandleModel,
  type Material,
  type Quote,
} from "../domain/types";
import { D, money } from "../domain/formulas";
import {
  calculateShoppingList,
  type ProductionItem,
  type ShoppingList,
} from "../domain/shoppingList";
import { planningStorage, temporaryStorage } from "./browserState";

const productionSchema = z.object({
  modelId: z.string().min(1),
  modelCode: z.string().min(1),
  modelName: z.string().min(1),
  quantity: z.union([z.number(), z.string()]),
  recipeItems: modelRecipeSchema,
  batchConfig: modelBatchSchema.nullable(),
  materialUnits: z.record(z.enum(units)).optional(),
  resourcePerCandle: z
    .object({ laborMinutes: numeric, energyKwh: numeric })
    .optional(),
});
export const sourceSchema = z.object({
  id: z.string(),
  kind: z.enum(["quote", "draft", "manual"]),
  label: z.string(),
  items: z.array(productionSchema),
  warnings: z.array(z.string()).default([]),
});
export type ShoppingSource = z.infer<typeof sourceSchema>;
const stateSchema = z.object({
  version: z.literal(1),
  sources: z.array(sourceSchema),
  bufferPct: z.enum(["0", "0.05", "0.1"]),
  includeConsumables: z.boolean(),
  onHandByMaterialId: z.record(z.string()),
  checkedByMaterialId: z.record(z.string()),
  handledTransfers: z.array(z.string()),
  onHandUnitsByMaterialId: z.record(z.enum(units)).default({}),
});
export type ShoppingState = z.infer<typeof stateSchema>;
export const shoppingStateKey = "velas_shopping_list_state_v1";
export const shoppingTransferKey = "velas_shopping_transfer_v1";
export const quoteDraftKey = "velas_quote_draft_v1";
export function emptyShoppingState(): ShoppingState {
  return {
    version: 1,
    sources: [],
    bufferPct: "0",
    includeConsumables: false,
    onHandByMaterialId: {},
    onHandUnitsByMaterialId: {},
    checkedByMaterialId: {},
    handledTransfers: [],
  };
}
export function readShoppingState(): ShoppingState {
  try {
    return stateSchema.parse(
      JSON.parse(planningStorage.get(shoppingStateKey) ?? "null"),
    );
  } catch {
    return emptyShoppingState();
  }
}
export const saveShoppingState = (state: ShoppingState) =>
  planningStorage.set(shoppingStateKey, JSON.stringify(state));
const transferSchema = z.object({
  id: z.string(),
  sources: z.array(sourceSchema),
});
export type ShoppingTransfer = z.infer<typeof transferSchema>;
export function prepareShoppingTransfer(
  sources: ShoppingSource[],
): ShoppingTransfer {
  const transfer = transferSchema.parse({ id: crypto.randomUUID(), sources });
  temporaryStorage.set(shoppingTransferKey, JSON.stringify(transfer));
  return transfer;
}
export function readShoppingTransfer(
  routeState: unknown,
): ShoppingTransfer | null {
  try {
    const result = transferSchema.safeParse(routeState);
    return result.success
      ? result.data
      : transferSchema.parse(
          JSON.parse(temporaryStorage.get(shoppingTransferKey) ?? "null"),
        );
  } catch {
    return null;
  }
}
export function applyShoppingTransfer(
  state: ShoppingState,
  transfer: ShoppingTransfer,
): ShoppingState {
  if (state.handledTransfers.includes(transfer.id)) return state;
  const sources = [...state.sources];
  for (const source of transfer.sources) {
    const index = sources.findIndex((s) => s.id === source.id);
    if (index < 0) sources.push(source);
    else if (source.kind === "draft") sources[index] = source;
  }
  return {
    ...state,
    sources,
    handledTransfers: [...state.handledTransfers, transfer.id].slice(-100),
  };
}
export function productionItem(
  model: CandleModel,
  quantity: number,
): ProductionItem {
  return {
    modelId: model.id,
    modelCode: model.code,
    modelName: model.name,
    quantity,
    recipeItems: structuredClone(model.recipeItems),
    batchConfig: structuredClone(model.batchConfig),
  };
}
export function draftShoppingSource(
  order: { model: CandleModel; quantity: number }[],
  materials: Material[],
): ShoppingSource {
  return {
    id: "current-draft",
    kind: "draft",
    label: "Desde cotizador actual",
    warnings: [],
    items: order.map(({ model, quantity }) => ({
      ...productionItem(model, quantity),
      materialUnits: Object.fromEntries(materials.map((m) => [m.id, m.unit])),
    })),
  };
}
const recipeKey = (items: ProductionItem["recipeItems"]) =>
  JSON.stringify(
    items
      .filter((i) => D(i.quantityPerCandle).gt(0))
      .map((i) => [i.materialId, D(i.quantityPerCandle).toString()])
      .sort((a, b) => a[0].localeCompare(b[0])),
  );
export function shoppingSourceNotices(
  sources: ShoppingSource[],
  models: CandleModel[],
  materials: Material[],
): string[] {
  const notices = sources.flatMap((s) => s.warnings);
  for (const source of sources)
    for (const item of source.items) {
      const current = models.find((m) => m.id === item.modelId);
      if (!current?.isActive)
        notices.push(
          `${item.modelName}: modelo archivado o ausente; revisa que puedas producirlo.`,
        );
      if (source.kind !== "manual" && current) {
        const physical = (recipe: ProductionItem["recipeItems"]) =>
          recipe.filter(
            (r) =>
              materials.find((m) => m.id === r.materialId)?.systemRole ===
              "NONE",
          );
        if (
          recipeKey(physical(current.recipeItems)) !==
            recipeKey(physical(item.recipeItems)) ||
          (!item.resourcePerCandle &&
            JSON.stringify(current.batchConfig) !==
              JSON.stringify(item.batchConfig))
        )
          notices.push(
            `${item.modelName}: la receta o lote actual cambió; se conserva el del origen ${source.label}.`,
          );
      }
    }
  return [...new Set(notices)];
}
export function quoteShoppingSource(
  quote: Quote,
  models: CandleModel[],
  materials: Material[],
): ShoppingSource {
  const warnings: string[] = [];
  const items: ProductionItem[] = quote.items.map((item) => {
    const current = models.find((m) => m.id === item.modelId);
    const snapshot = item.productionSnapshot;
    if (!current?.isActive)
      warnings.push(
        `${item.modelName}: modelo archivado o ausente; se conserva la receta guardada.`,
      );
    let result: ProductionItem;
    if (snapshot) {
      result = {
        modelId: item.modelId,
        modelCode: snapshot.modelCode,
        modelName: item.modelName,
        quantity: item.quantity,
        recipeItems: structuredClone(snapshot.recipeItems),
        batchConfig: structuredClone(snapshot.batchConfig),
        materialUnits: { ...snapshot.materialUnits },
      };
    } else {
      const lines = quote.costBreakdownSnapshot.filter(
        (l) =>
          l.modelId === item.modelId ||
          (!l.modelId && quote.items.length === 1),
      );
      if (!lines.length)
        throw Error(
          `${quote.folio}: no hay receta identificable para ${item.modelName}. Revisa esa cotización antes de planear su compra.`,
        );
      const dose = (role: Material["systemRole"]) => {
        const candidates = lines.filter(
          (l) =>
            materials.find((m) => m.id === l.materialId)?.systemRole === role,
        );
        return candidates
          .reduce((sum, l) => sum.plus(l.quantityPerCandle), D(0))
          .toString();
      };
      result = {
        modelId: item.modelId,
        modelCode: current?.code ?? item.modelId,
        modelName: item.modelName,
        quantity: item.quantity,
        recipeItems: lines.map((l) => ({
          modelId: item.modelId,
          materialId: l.materialId,
          quantityPerCandle: l.quantityPerCandle,
        })),
        materialUnits: Object.fromEntries(
          lines.map((l) => [l.materialId, l.unit]),
        ),
        batchConfig: current ? structuredClone(current.batchConfig) : null,
        resourcePerCandle: {
          laborMinutes: dose("LABOR"),
          energyKwh: dose("ENERGY"),
        },
      };
      warnings.push(
        `${item.modelName}: cotización anterior sin lote congelado. Las dosis, minutos y energía son los guardados; ${current ? "los lotes sugeridos usan el tamaño actual" : "no se puede determinar el número de lotes"}.`,
      );
    }
    const comparable = result.recipeItems.filter(
      (r) =>
        materials.find((m) => m.id === r.materialId)?.systemRole === "NONE",
    );
    if (
      current &&
      (recipeKey(comparable) !==
        recipeKey(
          current.recipeItems.filter(
            (r) =>
              materials.find((m) => m.id === r.materialId)?.systemRole ===
              "NONE",
          ),
        ) ||
        (snapshot &&
          JSON.stringify(current.batchConfig) !==
            JSON.stringify(snapshot.batchConfig)))
    )
      warnings.push(
        `${item.modelName}: receta o lote editado después de cotizar; se usa la versión guardada.`,
      );
    return result;
  });
  // Reject missing materials or incompatible units before importing a partial list.
  calculateShoppingList(items, materials);
  return {
    id: "quote:" + quote.id,
    kind: "quote",
    label: quote.folio,
    items,
    warnings: [...new Set(warnings)],
  };
}
export function shoppingLineSignature(line: ShoppingList["lines"][number]) {
  return JSON.stringify([
    line.material.unit,
    line.material.quantityPurchased,
    line.material.totalPrice,
    line.cantidad_con_colchon.toString(),
    line.ya_tengo.toString(),
    line.paquetes_a_comprar.toString(),
  ]);
}
export function shoppingQuantity(value: Decimal.Value): string {
  const [whole, fraction] = D(value).toDecimalPlaces(6).toFixed().split(".");
  return (
    whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
    (fraction ? "." + fraction : "")
  );
}
// Rounded only for the human-readable duration, never used by the calculation.
export function shoppingDuration(minutes: Decimal.Value): string {
  const rounded = D(minutes).ceil();
  return `${rounded.div(60).floor()} h ${rounded.mod(60)} min`;
}
export function shoppingText(
  list: ShoppingList,
  sources: ShoppingSource[],
): string {
  const groups = ["Insumos directos", "Empaque", "Costos indirectos"];
  return [
    "LISTA DE COMPRAS · Velas artesanales",
    `Total a producir: ${list.totals.total_velas} velas · ${list.totals.total_modelos_distintos} modelos`,
    ...sources.filter((s) => s.kind !== "manual").map((s) => s.label),
    ...list.models.map((m) => `${m.modelCode}: ${m.quantity} velas`),
    `Colchón: ${list.bufferPct.times(100)}%`,
    ...groups.flatMap((category) => {
      const rows = list.lines.filter((l) => l.material.category === category);
      return rows.length
        ? [
            "",
            category,
            ...rows.map(
              (l) =>
                `${l.material.name}: exacto ${shoppingQuantity(l.cantidad_exacta)} ${l.material.unit}; ya tengo ${shoppingQuantity(l.ya_tengo)}; faltan ${shoppingQuantity(l.faltante_por_comprar)}; ${l.paquetes_a_comprar} pqt de ${shoppingQuantity(l.material.quantityPurchased)} ${l.material.unit} · ${money(l.desembolso_estimado_compra)}`,
            ),
          ]
        : [];
    }),
    "",
    `Desembolso estimado en tienda: ${money(list.totals.total_desembolso_tienda)} MXN`,
    "Precios y presentaciones actuales de Lista Maestra. Estimación interna de compras; no es la propuesta para el cliente.",
  ].join("\n");
}
const draftSchema = z.object({
  version: z.literal(1),
  rows: z
    .array(
      z.object({ key: z.string(), modelId: z.string(), quantity: z.number() }),
    )
    .min(1),
  clientId: z.string(),
  notes: z.string(),
  margin: z.string(),
  iva: z.string(),
  saved: z.object({ signature: z.string(), quote: quoteSchema }).nullable(),
});
export type StoredQuoteDraft = Omit<z.infer<typeof draftSchema>, "saved"> & {
  saved: { signature: string; quote: Quote } | null;
};
export function readQuoteDraft(): StoredQuoteDraft | null {
  try {
    return draftSchema.parse(
      JSON.parse(temporaryStorage.get(quoteDraftKey) ?? "null"),
    );
  } catch {
    return null;
  }
}
export function saveQuoteDraft(draft: StoredQuoteDraft) {
  if (draft.rows.every((r) => Number.isFinite(r.quantity)))
    temporaryStorage.set(quoteDraftKey, JSON.stringify(draft));
}
