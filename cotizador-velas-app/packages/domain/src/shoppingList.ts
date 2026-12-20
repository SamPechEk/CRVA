import Decimal from "decimal.js";
import type {
  BatchConfig,
  Material,
  RecipeItem,
  Unit,
} from "../../../src/domain/types";

// Own Decimal constructor: the BOM cannot change pricing precision or rounding.
const N = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
const d = (value: Decimal.Value) => new N(value);
const sum = (values: Decimal.Value[]) =>
  values.reduce<Decimal>((a, b) => a.plus(b), d(0));
function nonnegative(value: Decimal.Value, label: string) {
  let result: Decimal;
  try {
    result = d(value);
  } catch {
    throw Error(`${label} debe ser un número mayor o igual a cero`);
  }
  if (!result.isFinite() || result.lt(0))
    throw Error(`${label} debe ser un número mayor o igual a cero`);
  return result;
}
export interface ProductionItem {
  modelId: string;
  modelCode: string;
  modelName: string;
  quantity: number | string;
  recipeItems: RecipeItem[];
  batchConfig: BatchConfig | null;
  /** Units frozen with the recipe; purchase presentations always come from today's catalogue. */
  materialUnits?: Record<string, Unit>;
  /** Old quotes froze effective resource doses but did not freeze batch sizes. */
  resourcePerCandle?: { laborMinutes: string; energyKwh: string };
}
export interface ShoppingOptions {
  bufferPct?: Decimal.Value;
  onHandByMaterialId?: Record<string, Decimal.Value>;
  includeConsumables?: boolean;
}
export interface ShoppingLine {
  material: Material;
  cantidad_exacta: Decimal;
  cantidad_con_colchon: Decimal;
  ya_tengo: Decimal;
  faltante_por_comprar: Decimal;
  paquetes_a_comprar: Decimal;
  cantidad_que_traen_paquetes: Decimal;
  sobrante_estimado: Decimal;
  costo_proporcional_consumido: Decimal;
  desembolso_estimado_compra: Decimal;
  origenes: {
    modelId: string;
    modelCode: string;
    modelName: string;
    cantidad: Decimal;
  }[];
}
export function convertShoppingQuantity(
  quantity: Decimal.Value,
  from: Unit,
  to: Unit,
): Decimal {
  if (from === to) return d(quantity);
  const factors: Partial<Record<Unit, [string, string]>> = {
    g: ["mass", "1"],
    kg: ["mass", "1000"],
    ml: ["volume", "1"],
    L: ["volume", "1000"],
    min: ["time", "1"],
    hr: ["time", "60"],
  };
  const a = factors[from],
    b = factors[to];
  if (!a || !b || a[0] !== b[0])
    throw Error(
      `No se puede convertir ${from} a ${to}; revisa la unidad del insumo`,
    );
  return d(quantity).times(a[1]).div(b[1]);
}
function variantKey(item: ProductionItem) {
  const b = item.batchConfig;
  return JSON.stringify([
    item.modelId,
    b
      ? [
          b.candlesPerBatch,
          d(b.meltPourMinutesBatch).toString(),
          d(b.unmoldPackMinutesBatch).toString(),
          d(b.energyKwhBatch).toString(),
          d(b.curingHoursPassive).toString(),
        ]
      : null,
    item.resourcePerCandle
      ? [
          d(item.resourcePerCandle.laborMinutes).toString(),
          d(item.resourcePerCandle.energyKwh).toString(),
        ]
      : null,
    [...item.recipeItems]
      .filter((r) => !d(r.quantityPerCandle).isZero())
      .sort((a, b) => a.materialId.localeCompare(b.materialId))
      .map((r) => [
        r.materialId,
        d(r.quantityPerCandle).toString(),
        item.materialUnits?.[r.materialId] ?? null,
      ]),
  ]);
}
export function calculateShoppingList(
  items: ProductionItem[],
  materials: Material[],
  options: ShoppingOptions = {},
) {
  const buffer = nonnegative(options.bufferPct ?? 0, "El colchón");
  if (!["0", "0.05", "0.1"].includes(buffer.toString()))
    throw Error("El colchón debe ser 0%, 5% o 10%");
  const catalog = new Map(materials.map((m) => [m.id, m]));
  if (catalog.size !== materials.length)
    throw Error("Hay insumos duplicados en la Lista Maestra");
  const variants = new Map<string, ProductionItem & { pieces: Decimal }>();
  for (const item of items) {
    const qty = nonnegative(item.quantity, "La cantidad de velas");
    if (
      !item.modelId ||
      !qty.isInteger() ||
      qty.lt(1) ||
      qty.gt(Number.MAX_SAFE_INTEGER)
    )
      throw Error("Usa cantidades enteras de velas mayores a cero");
    if (
      new Set(item.recipeItems.map((r) => r.materialId)).size !==
      item.recipeItems.length
    )
      throw Error("Hay insumos duplicados en una receta");
    const key = variantKey(item),
      prior = variants.get(key);
    if (prior) prior.pieces = prior.pieces.plus(qty);
    else variants.set(key, { ...item, pieces: qty });
  }
  const totalCandles = sum([...variants.values()].map((v) => v.pieces));
  if (totalCandles.gt(Number.MAX_SAFE_INTEGER))
    throw Error("La cantidad total de velas es demasiado grande");
  const requirements = new Map<
    string,
    { amount: Decimal; origins: Map<string, ShoppingLine["origenes"][number]> }
  >();
  const modelPlans = new Map<
    string,
    {
      modelId: string;
      modelCode: string;
      modelName: string;
      quantity: Decimal;
      lotes_estimados: Decimal | null;
      variants: number;
    }
  >();
  let laborMinutes = d(0),
    energyKwh = d(0);
  for (const item of variants.values()) {
    const b = item.batchConfig;
    if (
      b &&
      (!Number.isSafeInteger(b.candlesPerBatch) || b.candlesPerBatch < 1)
    )
      throw Error("El lote debe contener al menos una vela");
    const minutes = item.resourcePerCandle
      ? nonnegative(item.resourcePerCandle.laborMinutes, "Los minutos").times(
          item.pieces,
        )
      : b
        ? nonnegative(b.meltPourMinutesBatch, "Los minutos")
            .plus(nonnegative(b.unmoldPackMinutesBatch, "Los minutos"))
            .times(item.pieces)
            .div(b.candlesPerBatch)
        : d(0);
    const energy = item.resourcePerCandle
      ? nonnegative(item.resourcePerCandle.energyKwh, "La energía").times(
          item.pieces,
        )
      : b
        ? nonnegative(b.energyKwhBatch, "La energía")
            .times(item.pieces)
            .div(b.candlesPerBatch)
        : d(0);
    if (!b && !item.resourcePerCandle)
      throw Error(`Faltan los recursos de producción de ${item.modelName}`);
    laborMinutes = laborMinutes.plus(minutes);
    energyKwh = energyKwh.plus(energy);
    const lots = b ? item.pieces.div(b.candlesPerBatch).ceil() : null;
    const prior = modelPlans.get(item.modelId);
    if (prior) {
      prior.quantity = prior.quantity.plus(item.pieces);
      prior.variants++;
      prior.lotes_estimados =
        prior.lotes_estimados && lots ? prior.lotes_estimados.plus(lots) : null;
    } else
      modelPlans.set(item.modelId, {
        modelId: item.modelId,
        modelCode: item.modelCode,
        modelName: item.modelName,
        quantity: item.pieces,
        lotes_estimados: lots,
        variants: 1,
      });
    for (const recipe of item.recipeItems) {
      const dose = nonnegative(recipe.quantityPerCandle, "La dosis");
      if (dose.isZero()) continue;
      const material = catalog.get(recipe.materialId);
      if (!material)
        throw Error(
          `No existe el insumo ${recipe.materialId} en la Lista Maestra actual`,
        );
      if (material.systemRole !== "NONE") continue;
      const amount = convertShoppingQuantity(
        dose,
        item.materialUnits?.[material.id] ?? material.unit,
        material.unit,
      ).times(item.pieces);
      const required = requirements.get(material.id) ?? {
        amount: d(0),
        origins: new Map(),
      };
      required.amount = required.amount.plus(amount);
      const origin = required.origins.get(item.modelId);
      required.origins.set(item.modelId, {
        modelId: item.modelId,
        modelCode: item.modelCode,
        modelName: item.modelName,
        cantidad: (origin?.cantidad ?? d(0)).plus(amount),
      });
      requirements.set(material.id, required);
    }
  }
  const allLines: ShoppingLine[] = [...requirements]
    .map(([id, required]) => {
      const m = catalog.get(id)!;
      const packSize = nonnegative(
        m.quantityPurchased,
        `La presentación de ${m.name}`,
      );
      if (packSize.isZero())
        throw Error(`La cantidad comprada de ${m.name} debe ser mayor a cero`);
      const price = nonnegative(m.totalPrice, `El precio de ${m.name}`);
      const rawOnHand = d(options.onHandByMaterialId?.[id] ?? 0);
      if (!rawOnHand.isFinite()) throw Error(`Revisa Ya tengo de ${m.name}`);
      const onHand = N.max(0, rawOnHand),
        buffered = required.amount.times(d(1).plus(buffer));
      const missing = N.max(0, buffered.minus(onHand));
      const packs = missing.gt(0) ? missing.div(packSize).ceil() : d(0);
      const purchased = packs.times(packSize);
      return {
        material: m,
        cantidad_exacta: required.amount,
        cantidad_con_colchon: buffered,
        ya_tengo: onHand,
        faltante_por_comprar: missing,
        paquetes_a_comprar: packs,
        cantidad_que_traen_paquetes: purchased,
        sobrante_estimado: N.max(0, onHand.plus(purchased).minus(buffered)),
        costo_proporcional_consumido: required.amount.times(
          price.div(packSize),
        ),
        desembolso_estimado_compra: packs.times(price),
        origenes: [...required.origins.values()],
      };
    })
    .sort((a, b) => a.material.code.localeCompare(b.material.code));
  const physical = allLines.filter(
    (l) => l.material.category !== "Costos indirectos",
  );
  const consumables = allLines.filter(
    (l) => l.material.category === "Costos indirectos",
  );
  const lines = options.includeConsumables
    ? [...physical, ...consumables]
    : physical;
  const roleCost = (role: Material["systemRole"], amount: Decimal) => {
    const resource = materials.filter(
      (m) => m.isActive && m.systemRole === role,
    );
    if (resource.length > 1 || (!resource.length && amount.gt(0)))
      throw Error(`Revisa el insumo de sistema ${role} en la Lista Maestra`);
    if (!resource.length) return d(0);
    const m = resource[0],
      size = nonnegative(m.quantityPurchased, `La presentación de ${m.name}`);
    if (size.isZero())
      throw Error(`La cantidad comprada de ${m.name} debe ser mayor a cero`);
    return amount.times(
      nonnegative(m.totalPrice, `El precio de ${m.name}`).div(size),
    );
  };
  const laborCost = roleCost("LABOR", laborMinutes),
    energyCost = roleCost("ENERGY", energyKwh);
  const consumablesCost = sum(
    consumables.map((l) => l.costo_proporcional_consumido),
  );
  const plans = [...modelPlans.values()];
  return {
    lines,
    physical,
    consumables,
    models: plans,
    bufferPct: buffer,
    production: {
      minutos_activos_totales: laborMinutes,
      energia_total_kwh: energyKwh,
      costo_mano_obra: laborCost,
      costo_energia: energyCost,
      costo_consumibles: consumablesCost,
      costo_indirecto_estimado: laborCost
        .plus(energyCost)
        .plus(consumablesCost),
      lotes_estimados: plans.some((p) => p.lotes_estimados === null)
        ? null
        : sum(plans.map((p) => p.lotes_estimados!)),
      costo_reposo: d(0),
    },
    totals: {
      total_velas: totalCandles,
      total_modelos_distintos: plans.length,
      total_insumos_por_comprar: lines.filter((l) =>
        l.faltante_por_comprar.gt(0),
      ).length,
      total_paquetes: sum(lines.map((l) => l.paquetes_a_comprar)),
      total_costo_proporcional: sum(
        lines.map((l) => l.costo_proporcional_consumido),
      ),
      total_desembolso_tienda: sum(
        lines.map((l) => l.desembolso_estimado_compra),
      ),
    },
  };
}
export type ShoppingList = ReturnType<typeof calculateShoppingList>;
