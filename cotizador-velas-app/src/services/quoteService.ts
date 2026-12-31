import { calculateSaleModel } from "../domain/finalPrice";
import type {
  Quote,
  CandleModel,
  Material,
  Settings,
  Client,
} from "../domain/types";
import { controlled, sum } from "../domain/formulas";
export interface OrderItem {
  model: CandleModel;
  quantity: number;
}
export function draftQuote(
  model: CandleModel,
  materials: Material[],
  settings: Settings,
  quantity: number,
  margin: string,
  iva: string,
  client: Client | null,
  notes: string,
  email: string,
  tier: string,
): Quote {
  return draftOrderQuote(
    [{ model, quantity }],
    materials,
    settings,
    margin,
    iva,
    client,
    notes,
    email,
    tier,
  );
}
export function draftOrderQuote(
  order: OrderItem[],
  materials: Material[],
  settings: Settings,
  margin: string,
  iva: string,
  client: Client | null,
  notes: string,
  email: string,
  tier: string,
): Quote {
  if (!order.length) throw Error("Agrega al menos un modelo al pedido");
  if (new Set(order.map((i) => i.model.id)).size !== order.length)
    throw Error("Cada modelo debe aparecer una sola vez en el pedido");
  if (
    order.some(
      (i) =>
        !i.model.isActive ||
        !Number.isSafeInteger(i.quantity) ||
        i.quantity < 1,
    ) ||
    !Number.isSafeInteger(order.reduce((total, i) => total + i.quantity, 0))
  )
    throw Error(
      "Selecciona modelos activos y cantidades enteras mayores a cero",
    );
  const calculations = order.map(({ model, quantity }) =>
    calculateSaleModel(model, materials, settings, margin, iva, quantity),
  );
  const unitPrices = calculations.map((q) => controlled(q.price));
  const itemSubtotals = calculations.map((q) => q.subtotal);
  const subtotal = sum(itemSubtotals),
    tax = sum(calculations.map((q) => q.iva)),
    total = sum(calculations.map((q) => q.total)),
    productionCost = sum(calculations.map((q) => q.orderCost)),
    profit = sum(calculations.map((q) => q.orderProfit)),
    id = crypto.randomUUID(),
    now = new Date().toISOString();
  return {
    id,
    folio: "SIN GUARDAR",
    status: "BORRADOR",
    clientId: client?.id ?? null,
    clientSnapshot: client ? structuredClone(client) : null,
    pricingTierName: tier,
    marginPct: controlled(margin, 4),
    ivaPct: iva,
    items: order.map(({ model, quantity }, index) => ({
      id: crypto.randomUUID(),
      quoteId: id,
      modelId: model.id,
      modelName: model.name,
      presentation: model.presentation,
      imageUrl: model.imageUrl,
      quantity,
      unitPrice: unitPrices[index],
      subtotal: controlled(itemSubtotals[index], 2),
      productionSnapshot: {
        modelCode: model.code,
        recipeItems: structuredClone(model.recipeItems),
        batchConfig: structuredClone(model.batchConfig),
        materialUnits: Object.fromEntries(materials.map((m) => [m.id, m.unit])),
      },
    })),
    costBreakdownSnapshot: order.flatMap(({ model, quantity }, index) =>
      calculations[index].lines.map((l) => ({
        ...l,
        modelId: model.id,
        modelName: model.name,
        quantity,
        unitCost: controlled(l.unitCost),
        quantityPerCandle: controlled(l.quantityPerCandle),
        cost: controlled(l.cost),
        profit: controlled(l.profit),
      })),
    ),
    subtotal: controlled(subtotal, 2),
    iva: controlled(tax, 2),
    total: controlled(total, 2),
    productionCost: controlled(productionCost, 2),
    profit: controlled(profit, 2),
    businessSnapshot: {
      name: settings.businessName,
      logoUrl: settings.businessLogoUrl,
    },
    notes,
    createdAt: now,
    updatedAt: now,
    createdByEmail: email,
  };
}
export function duplicateQuote(q: Quote): Quote {
  const id = crypto.randomUUID(),
    now = new Date().toISOString();
  return {
    ...structuredClone(q),
    id,
    folio: "SIN GUARDAR",
    status: "BORRADOR",
    items: q.items.map((i) => ({ ...i, id: crypto.randomUUID(), quoteId: id })),
    createdAt: now,
    updatedAt: now,
  };
}
