import type Decimal from "decimal.js";
import { calculateModel, D } from "./formulas";
import type { CandleModel, Material, Settings } from "./types";

export const defaultFinalPriceRounding = 5;
export function roundFinalPrice(
  value: Decimal.Value,
  multiple: 1 | 5 | 10 = defaultFinalPriceRounding,
) {
  if (![1, 5, 10].includes(multiple))
    throw Error("El redondeo debe ser a $1, $5 o $10");
  const price = D(value);
  if (!price.isFinite() || price.lt(0))
    throw Error("Precio calculado inválido");
  return price.div(multiple).ceil().times(multiple);
}

/** Adds the selling layer. Recipe cost and gross-margin calculations remain untouched. */
export function calculateSaleModel(
  model: CandleModel,
  materials: Material[],
  settings: Settings,
  margin = settings.defaultMarginPct,
  iva = settings.defaultIvaPct,
  quantity = 1,
) {
  const calculated = calculateModel(model, materials, margin, iva, quantity);
  const custom = model.priceIsCustom === true;
  if (
    custom &&
    (model.customFinalPrice == null ||
      !D(model.customFinalPrice).isFinite() ||
      D(model.customFinalPrice).lt(0) ||
      D(model.customFinalPrice).decimalPlaces() > 2)
  )
    throw Error(
      "Captura un precio final personalizado válido, con hasta dos decimales",
    );
  const final = custom
    ? D(model.customFinalPrice!)
    : roundFinalPrice(
        calculated.final,
        settings.finalPriceRounding ?? defaultFinalPriceRounding,
      );
  const price = final.div(D(1).plus(iva));
  const profit = price.minus(calculated.cost);
  const tax = final.minus(price);
  const actualMargin = price.gt(0) ? profit.div(price) : D(0);
  return {
    ...calculated,
    calculatedPrice: calculated.final,
    priceIsCustom: custom,
    final,
    price,
    profit,
    tax,
    actualMargin,
    difference: final.minus(calculated.final),
    belowCost: price.lt(calculated.cost),
    belowMinimumMargin: actualMargin.lt(settings.defaultMarginPct),
    markup: calculated.cost.gt(0) ? profit.div(calculated.cost) : D(0),
    subtotal: price.times(quantity),
    iva: tax.times(quantity),
    total: final.times(quantity),
    orderProfit: profit.times(quantity),
  };
}
