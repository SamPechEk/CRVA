// @vitest-environment jsdom
import { beforeEach, it, expect } from "vitest";
import { localRepositories } from "./local.adapter";
import { draftQuote } from "../../services/quoteService";
import { seedV4 } from "../../domain/seedV4";
import { calculateModel } from "../../domain/formulas";
beforeEach(() => localStorage.clear());
it("bloquea desactivación y conserva snapshots al cambiar una compra", async () => {
  const r = localRepositories();
  await r.backup.seed();
  await expect(r.materials.deactivate("INS-03")).rejects.toThrow("VEL-01");
  const q = await r.quotes.create(
    draftQuote(
      seedV4.models[0],
      seedV4.materials,
      seedV4.settings!,
      1,
      ".3",
      "0",
      null,
      "",
      "",
      "Menudeo",
    ),
  );
  await r.materials.save({ ...seedV4.materials[2], totalPrice: "198" });
  const saved = (await r.quotes.page()).items[0];
  expect(saved.total).toBe(q.total);
  expect(
    calculateModel(seedV4.models[0], await r.materials.list()).price.toFixed(2),
  ).not.toBe("32.23");
  await r.quotes.setStatus(q.id, "ENVIADA");
  expect((await r.quotes.page()).items[0].status).toBe("ENVIADA");
  await expect(r.backup.seed()).rejects.toThrow();
});
it("respalda y restaura todo el conjunto con Zod", async () => {
  const r = localRepositories();
  await r.backup.seed();
  const b = await r.backup.export();
  localStorage.clear();
  await r.backup.restore(b);
  expect((await r.materials.list()).length).toBe(18);
  expect((await r.models.list()).length).toBe(4);
  expect((await r.clients.list()).length).toBe(0);
  await expect(
    r.backup.restore({ ...b, version: 2 } as never),
  ).rejects.toThrow();
});

it("restaurar no permite alterar un snapshot existente", async () => {
  const r = localRepositories();
  await r.backup.seed();
  const q = await r.quotes.create(
    draftQuote(
      seedV4.models[0],
      seedV4.materials,
      seedV4.settings!,
      1,
      ".3",
      "0",
      null,
      "",
      "",
      "Menudeo",
    ),
  );
  const b = await r.backup.export();
  b.data.quotes[0].total = "1";
  await expect(r.backup.restore(b)).rejects.toThrow("inmutable");
  expect((await r.quotes.page()).items[0].total).toBe(q.total);
});

it("guarda el nuevo IVA encima de $50 y conserva intacta una cotización anterior con desglose hacia adentro", async () => {
  const r = localRepositories();
  await r.backup.seed();
  const model = {
    ...seedV4.models[0],
    priceIsCustom: true,
    customFinalPrice: "50",
  };
  const draft = () =>
    draftQuote(
      model,
      seedV4.materials,
      seedV4.settings!,
      1,
      ".3",
      "0.16",
      null,
      "",
      "",
      "Menudeo",
    );
  const legacy = draft();
  legacy.items[0].unitPrice = "43.103448";
  legacy.items[0].subtotal = "43.1";
  legacy.subtotal = "43.1";
  legacy.iva = "6.9";
  legacy.total = "50";
  legacy.profit = "20.55";
  const old = await r.quotes.create(legacy);
  const frozen = structuredClone(old);
  const current = await r.quotes.create(draft());
  expect([
    current.items[0].unitPrice,
    current.subtotal,
    current.iva,
    current.total,
  ]).toEqual(["50", "50", "8", "58"]);
  await r.materials.save({ ...seedV4.materials[2], totalPrice: "198" });
  await r.settings.save({ ...seedV4.settings!, defaultIvaPct: "0.08" });
  const rows = (await r.quotes.page()).items;
  expect(rows.find((q) => q.id === old.id)).toEqual(frozen);
  expect(rows.find((q) => q.id === current.id)).toEqual(current);
});
