// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { localRepositories } from "./local.adapter";
import {
  localPublicCatalogReader,
  publicCatalogLocalKey,
} from "./publicCatalog.adapter";
import { seedV4 as s } from "../../domain/seedV4";
import { calculateModel } from "../../domain/formulas";
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
beforeEach(() => localStorage.clear());
it("el visitante local sólo lee la proyección pública y no escribe ni expone la semilla privada", async () => {
  const read = vi.spyOn(Storage.prototype, "getItem"),
    write = vi.spyOn(Storage.prototype, "setItem");
  const result = await localPublicCatalogReader.load();
  expect(result.items).toEqual([]); // The real seed has no photographs: the publication guards also apply to demo.
  expect(read.mock.calls.every(([key]) => key === publicCatalogLocalKey)).toBe(
    true,
  );
  expect(write).not.toHaveBeenCalled();
  expect(JSON.stringify(result)).not.toMatch(
    /recipeItems|totalPrice|marginPct|materials|clients|quotes/,
  );
  vi.restoreAllMocks();
});
it("sincroniza foto, texto y orden; recalcula al actualizar y elimina al ocultar o desactivar", async () => {
  const r = localRepositories();
  await r.backup.seed();
  const model = {
    ...s.models[0],
    imageUrl: photo,
    publicCatalogVisible: true,
    publicDescription: "",
    publicSortOrder: 3,
  };
  await r.models.save(model);
  let data = await localPublicCatalogReader.load();
  expect(data.items).toHaveLength(1);
  expect(data.items[0].sortOrder).toBe(3);
  expect(data.items[0].code).toBe(model.code);
  const previous = data.items[0].retailPrice;
  const paraffin = s.materials.find((m) => m.id === "INS-03")!;
  await r.materials.save({
    ...paraffin,
    totalPrice: s.materials[0].totalPrice,
  });
  expect((await localPublicCatalogReader.load()).items[0].retailPrice).toBe(
    previous,
  );
  await r.publicCatalog.publishAll();
  data = await localPublicCatalogReader.load();
  expect(data.items[0].retailPrice).toBe(
    calculateModel(
      model,
      await r.materials.list(),
      s.settings!.defaultMarginPct,
      s.settings!.defaultIvaPct,
    )
      .final.toDecimalPlaces(6)
      .toFixed(),
  );
  expect(data.items[0].retailPrice).not.toBe(previous);
  await r.models.save({ ...model, publicCatalogVisible: false });
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
  await r.models.save(model);
  await r.models.deactivate(model.id);
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
});
it("rechaza publicación incompleta sin dejar el modelo privado marcado como visible", async () => {
  const r = localRepositories();
  await r.backup.seed();
  await expect(
    r.models.save({ ...s.models[0], publicCatalogVisible: true }),
  ).rejects.toThrow(/fotografía/);
  expect(
    (await r.models.list()).find((m) => m.id === s.models[0].id)
      ?.publicCatalogVisible,
  ).toBe(false);
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
});
it("retira al republicar modelos que ahora cuestan cero y copia sólo configuración pública", async () => {
  const r = localRepositories();
  await r.backup.seed();
  await r.models.save({
    ...s.models[0],
    imageUrl: photo,
    publicCatalogVisible: true,
  });
  for (const m of await r.materials.list())
    await r.materials.save({ ...m, totalPrice: "0" });
  const result = await r.publicCatalog.publishAll();
  expect(result.publishedCount).toBe(0);
  expect(result.skipped?.length).toBe(1);
  expect((await localPublicCatalogReader.load()).items).toHaveLength(0);
  await r.settings.save({ ...s.settings!, whatsappPedidos: "525500000000" });
  const config = (await localPublicCatalogReader.load()).config!;
  expect(config.whatsappPedidos).toBe("525500000000");
  expect(Object.keys(config).sort()).toEqual(
    ["businessName", "businessLogoUrl", "whatsappPedidos", "updatedAt"].sort(),
  );
});
