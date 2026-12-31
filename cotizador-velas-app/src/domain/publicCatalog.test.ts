import { roundFinalPrice } from "./finalPrice";
import { expect, it } from "vitest";
import { seedV4 as s } from "./seedV4";
import { calculateModel } from "./formulas";
import {
  projectPublicModel,
  projectPublicConfig,
  publicPublicationIssues,
} from "./publicCatalogProjection";
import {
  publicCatalogItemSchema,
  publicCatalogConfigSchema,
  orderWhatsappSchema,
  publicOrderUrl,
  parsePublicCatalogConfig,
} from "./publicCatalog";
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
const now = new Date().toISOString();
const model = { ...s.models[0], imageUrl: photo, publicCatalogVisible: true };
it("proyecta exclusivamente campos permitidos con precio final de menudeo del dominio", () => {
  const settings = { ...s.settings!, defaultIvaPct: "0.16" };
  const projected = projectPublicModel(
    { ...model, publicDescription: "" },
    s.materials,
    settings,
    now,
  );
  expect(Object.keys(projected).sort()).toEqual(
    [
      "modelId",
      "code",
      "name",
      "presentation",
      "description",
      "imageUrl",
      "retailPrice",
      "isVisible",
      "sortOrder",
      "updatedAt",
    ].sort(),
  );
  expect(projected.retailPrice).toBe(
    roundFinalPrice(
      calculateModel(
        model,
        s.materials,
        settings.defaultMarginPct,
        settings.defaultIvaPct,
      ).price,
    )
      .toDecimalPlaces(6)
      .toFixed(),
  );
  expect(projected.description).toBe("");
  expect(projected.code).toBe(model.code);
  expect(
    publicCatalogItemSchema.safeParse({ ...projected, cost: "1" }).success,
  ).toBe(false);
  expect(projected).not.toHaveProperty("recipeItems");
});
it("lee publicaciones antiguas sin código y valida el tipo cuando existe", () => {
  const item = projectPublicModel(model, s.materials, s.settings!, now);
  const { code, ...legacy } = item;
  expect(code).toBe(model.code);
  expect(publicCatalogItemSchema.parse(legacy)).not.toHaveProperty("code");
  for (const invalid of [null, 1, false])
    expect(
      publicCatalogItemSchema.safeParse({ ...item, code: invalid }).success,
    ).toBe(false);
});
it("bloquea precios de cero, foto ausente y presentación vacía antes de publicar", () => {
  const cases = [
    { ...model, imageUrl: null },
    { ...model, presentation: " " },
    {
      ...model,
      recipeItems: [],
      batchConfig: {
        ...model.batchConfig,
        meltPourMinutesBatch: "0",
        unmoldPackMinutesBatch: "0",
        energyKwhBatch: "0",
      },
    },
  ];
  for (const invalid of cases) {
    expect(
      publicPublicationIssues(invalid, s.materials, s.settings!).length,
    ).toBeGreaterThan(0);
    expect(() =>
      projectPublicModel(invalid, s.materials, s.settings!, now),
    ).toThrow();
  }
  expect(publicPublicationIssues(model, s.materials, s.settings!)).toEqual([]);
});
it("valida la configuración separada y sólo permite dígitos en WhatsApp", () => {
  for (const invalid of [
    "+525500000000",
    "52 5500000000",
    "abc",
    "00000000",
    "123",
  ])
    expect(orderWhatsappSchema.safeParse(invalid).success).toBe(false);
  const config = projectPublicConfig(
    { ...s.settings!, whatsappPedidos: "525500000000" },
    now,
  );
  expect(Object.keys(config).sort()).toEqual(
    ["businessName", "businessLogoUrl", "whatsappPedidos", "updatedAt"].sort(),
  );
  expect(
    publicCatalogConfigSchema.safeParse({ ...config, defaultMarginPct: ".3" })
      .success,
  ).toBe(false);
  expect(
    parsePublicCatalogConfig({ ...config, whatsappPedidos: "inválido" })
      .whatsappPedidos,
  ).toBe("");
});
it("genera sólo el enlace y mensaje solicitados, y omite pedidos sin teléfono válido", () => {
  const item = projectPublicModel(model, s.materials, s.settings!, now);
  const url = new URL(publicOrderUrl(item, "525500000000")!);
  expect(url.hostname).toBe("wa.me");
  expect(url.pathname).toBe("/525500000000");
  expect(url.searchParams.get("text")).toBe(
    `Hola, me interesa la vela ${model.name} (${model.presentation}) de $35.00. ¿Está disponible?`,
  );
  expect(publicOrderUrl(item, "")).toBeNull();
  expect(publicOrderUrl(item, "+525500000000")).toBeNull();
});
