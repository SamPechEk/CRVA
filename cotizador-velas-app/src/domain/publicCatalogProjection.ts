import { calculateModel } from "./formulas";
import type { CandleModel, Material, Settings } from "./types";
import {
  publicCatalogItemSchema,
  publicCatalogConfigSchema,
  orderWhatsappSchema,
} from "./publicCatalog";

/** Explicit allowlist: internal records are never spread into a public document. */
export function publicPublicationIssues(
  model: CandleModel,
  materials: Material[],
  settings: Settings,
): string[] {
  const issues: string[] = [];
  if (!model.name.trim()) issues.push("Falta el nombre");
  if (!model.presentation.trim()) issues.push("Falta la presentación");
  if (!model.imageUrl || !/^https?:\/\//i.test(model.imageUrl))
    issues.push("Falta una fotografía válida");
  try {
    const value = calculateModel(
      model,
      materials,
      settings.defaultMarginPct,
      settings.defaultIvaPct,
    ).final;
    if (!value.isFinite() || value.toDecimalPlaces(2).lte(0))
      issues.push("El precio de menudeo debe ser mayor que $0.00");
  } catch {
    issues.push("Revisa la receta y el lote antes de calcular el precio");
  }
  return issues;
}
export function projectPublicModel(
  model: CandleModel,
  materials: Material[],
  settings: Settings,
  updatedAt: string,
) {
  const issues = publicPublicationIssues(model, materials, settings);
  if (issues.length) throw Error(`${model.name}: ${issues.join(". ")}`);
  const price = calculateModel(
    model,
    materials,
    settings.defaultMarginPct,
    settings.defaultIvaPct,
  ).final;
  return publicCatalogItemSchema.parse({
    modelId: model.id,
    code: model.code,
    name: model.name,
    presentation: model.presentation,
    description: model.publicDescription ?? "",
    imageUrl: model.imageUrl,
    retailPrice: price.toDecimalPlaces(6).toFixed(),
    isVisible: !!model.isActive && !!model.publicCatalogVisible,
    sortOrder: model.publicSortOrder ?? 0,
    updatedAt,
  });
}
export function projectPublicConfig(settings: Settings, updatedAt: string) {
  return publicCatalogConfigSchema.parse({
    businessName: settings.businessName,
    businessLogoUrl: settings.businessLogoUrl,
    whatsappPedidos: orderWhatsappSchema.parse(settings.whatsappPedidos ?? ""),
    updatedAt,
  });
}
