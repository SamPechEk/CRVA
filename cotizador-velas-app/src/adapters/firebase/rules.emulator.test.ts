import { D } from "../../domain/formulas";
import { beforeAll, afterAll, it, expect, vi } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
  runTransaction,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
import { seedV4 } from "../../domain/seedV4";
import { draftQuote } from "../../services/quoteService";
import {
  projectPublicModel,
  projectPublicConfig,
} from "../../domain/publicCatalogProjection";
import { firestoreRepositories } from "./firestore.repositories";
const enabled = !!process.env.FIRESTORE_EMULATOR_HOST;
let env: RulesTestEnvironment;
beforeAll(async () => {
  if (enabled)
    env = await initializeTestEnvironment({
      projectId: "demo-cotizador",
      firestore: {
        host: "127.0.0.1",
        port: 8787,
        rules: readFileSync("firestore.rules", "utf8"),
      },
    });
});
afterAll(async () => {
  if (env) await env.cleanup();
});
beforeAll(async () => {
  if (!enabled) return;
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "accessUsers", "catalog-editor"), { active: true });
    await setDoc(doc(db, "settings", "global"), seedV4.settings);
    await Promise.all(
      seedV4.materials.map((material) =>
        setDoc(doc(db, "materials", material.id), material),
      ),
    );
    await Promise.all(
      seedV4.pricingTiers.map((tier) =>
        setDoc(doc(db, "pricingTiers", tier.id), tier),
      ),
    );
    await setDoc(doc(db, "models", seedV4.models[0].id), seedV4.models[0]);
  });
});
it.skipIf(!enabled)(
  "restringe correos verificados, valida insumos y congela cotizaciones",
  async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, "accessUsers", "first"), { active: true });
      await setDoc(doc(db, "accessUsers", "additional"), { active: true });
      await setDoc(doc(db, "accessUsers", "disabled"), { active: false });
      await setDoc(doc(db, "accessUsers", "unverified"), { active: true });
    });
    const a = env
      .authenticatedContext("first", {
        email: "member@example.com",
        email_verified: true,
      })
      .firestore();
    const extra = env
      .authenticatedContext("additional", {
        email: "another@example.com",
        email_verified: true,
      })
      .firestore();
    const bad = env
      .authenticatedContext("other", {
        email: "member@example.com",
        email_verified: true,
      })
      .firestore();
    const disabled = env
      .authenticatedContext("disabled", {
        email: "disabled@example.com",
        email_verified: true,
      })
      .firestore();
    const unverified = env
      .authenticatedContext("unverified", {
        email: "unverified@example.com",
        email_verified: false,
      })
      .firestore();
    await assertFails(getDoc(doc(bad, "settings", "global")));
    await assertFails(getDoc(doc(disabled, "settings", "global")));
    await assertFails(getDoc(doc(unverified, "settings", "global")));
    await assertFails(
      getDoc(
        doc(env.unauthenticatedContext().firestore(), "settings", "global"),
      ),
    );
    await assertSucceeds(getDoc(doc(a, "accessUsers", "first")));
    await assertFails(getDoc(doc(a, "accessUsers", "additional")));
    await assertFails(
      setDoc(doc(bad, "accessUsers", "other"), { active: true }),
    );
    await assertFails(
      updateDoc(doc(a, "accessUsers", "first"), { active: false }),
    );
    await assertSucceeds(setDoc(doc(a, "settings", "global"), seedV4.settings));
    await assertFails(
      setDoc(doc(a, "materials", "INS-01"), {
        ...seedV4.materials[0],
        quantityPurchased: "0",
      }),
    );
    await assertSucceeds(
      setDoc(doc(a, "materials", "INS-01"), seedV4.materials[0]),
    );
    const q = draftQuote(
      seedV4.models[0],
      seedV4.materials,
      seedV4.settings!,
      1,
      ".3",
      "0",
      null,
      "",
      "member@example.com",
      "Menudeo",
    );
    await assertSucceeds(setDoc(doc(a, "quotes", q.id), q));
    await assertFails(updateDoc(doc(a, "quotes", q.id), { total: "1" }));
    await assertSucceeds(
      updateDoc(doc(a, "quotes", q.id), {
        status: "ACEPTADA",
        updatedAt: new Date().toISOString(),
      }),
    );
    await assertFails(setDoc(doc(bad, "quotes", q.id), q));
    await assertSucceeds(getDoc(doc(extra, "settings", "global")));
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "accessUsers", "additional"), {
        active: false,
      });
    });
    await assertFails(getDoc(doc(extra, "settings", "global")));
    const ref = doc(a, "counters", "quotes");
    await setDoc(ref, { year: 2026, seq: 0 });
    const next = () =>
      runTransaction(a, async (tx) => {
        const d = await tx.get(ref);
        const seq = d.data()!.seq + 1;
        tx.set(ref, { year: 2026, seq });
        return seq;
      });
    const results = await Promise.all([next(), next()]);
    expect(new Set(results).size).toBe(2);
  },
);
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
const editor = () =>
  env
    .authenticatedContext("catalog-editor", {
      email: "editor@example.com",
      email_verified: true,
    })
    .firestore();
const publicItem = () =>
  projectPublicModel(
    { ...seedV4.models[0], imageUrl: photo, publicCatalogVisible: true },
    seedV4.materials,
    seedV4.settings!,
    new Date().toISOString(),
  );
it.skipIf(!enabled)(
  "un visitante sólo lee modelos visibles y _config; no puede leer ni listar ocultos ni datos internos",
  async () => {
    const a = editor(),
      guest = env.unauthenticatedContext().firestore(),
      visible = publicItem();
    const config = projectPublicConfig(
      seedV4.settings!,
      new Date().toISOString(),
    );
    await setDoc(doc(a, "publicCatalog", visible.modelId), visible);
    await setDoc(doc(a, "publicCatalog", "hidden-model"), {
      ...visible,
      modelId: "hidden-model",
      isVisible: false,
    });
    await setDoc(doc(a, "publicCatalog", "_config"), config);
    await assertSucceeds(getDoc(doc(guest, "publicCatalog", visible.modelId)));
    await assertSucceeds(getDoc(doc(guest, "publicCatalog", "_config")));
    await assertFails(getDoc(doc(guest, "publicCatalog", "hidden-model")));
    await assertFails(getDocs(collection(guest, "publicCatalog")));
    await assertFails(
      getDocs(
        query(
          collection(guest, "publicCatalog"),
          where("isVisible", "==", false),
        ),
      ),
    );
    const listed = await assertSucceeds(
      getDocs(
        query(
          collection(guest, "publicCatalog"),
          where("isVisible", "==", true),
        ),
      ),
    );
    expect(listed.docs.every((item) => item.data().isVisible === true)).toBe(
      true,
    );
    for (const [name, id] of [
      ["models", seedV4.models[0].id],
      ["materials", "INS-01"],
      ["quotes", "any"],
      ["settings", "global"],
      ["clients", "any"],
      ["pricingTiers", "retail"],
      ["fixedCosts", "any"],
    ]) {
      await assertFails(getDoc(doc(guest, name, id)));
      await assertFails(getDocs(collection(guest, name)));
    }
    await assertFails(
      setDoc(doc(guest, "publicCatalog", visible.modelId), visible),
    );
    await assertFails(setDoc(doc(guest, "publicCatalog", "_config"), config));
  },
);
it.skipIf(!enabled)(
  "rechaza campos privados, precio cero, tipos inválidos y confusión con _config",
  async () => {
    const a = editor(),
      item = publicItem(),
      ref = doc(a, "publicCatalog", item.modelId);
    for (const invalid of [
      { ...item, retailPrice: "0" },
      { ...item, retailPrice: "-1" },
      { ...item, retailPrice: 1 },
      { ...item, isVisible: "true" },
      { ...item, name: "" },
      { ...item, presentation: "" },
      { ...item, imageUrl: null },
      { ...item, sortOrder: "0" },
      { ...item, updatedAt: "hoy" },
      { ...item, modelId: "otro" },
      { ...item, code: 123 },
      { ...item, code: null },
    ])
      await assertFails(setDoc(ref, invalid));
    const { code, ...legacy } = item;
    expect(code).toBe(seedV4.models[0].code);
    await assertSucceeds(setDoc(ref, legacy));
    const guest = env.unauthenticatedContext().firestore();
    expect(
      (
        await assertSucceeds(getDoc(doc(guest, "publicCatalog", item.modelId)))
      ).data(),
    ).not.toHaveProperty("code");
    await assertSucceeds(setDoc(ref, item));
    expect(
      (
        await assertSucceeds(getDoc(doc(guest, "publicCatalog", item.modelId)))
      ).data()!.code,
    ).toBe(code);
    for (const key of [
      "cost",
      "recipeItems",
      "materials",
      "marginPct",
      "clients",
      "quotes",
    ])
      await assertFails(setDoc(ref, { ...item, [key]: "dato interno" }));
    const config = projectPublicConfig(
      seedV4.settings!,
      new Date().toISOString(),
    );
    await assertSucceeds(setDoc(doc(a, "publicCatalog", "_config"), config));
    await assertFails(setDoc(doc(a, "publicCatalog", "_config"), item));
    await assertFails(setDoc(ref, config));
    await assertFails(
      setDoc(doc(a, "publicCatalog", "_config"), {
        ...config,
        defaultMarginPct: ".3",
      }),
    );
    await assertFails(
      setDoc(doc(a, "publicCatalog", "_config"), {
        ...config,
        whatsappPedidos: "+525500000000",
      }),
    );
    const unauthorized = env
      .authenticatedContext("not-an-editor", { email_verified: true })
      .firestore();
    await assertFails(
      setDoc(doc(unauthorized, "publicCatalog", item.modelId), item),
    );
  },
);
it.skipIf(!enabled)(
  "sincroniza desde el repositorio real, actualiza precios y elimina modelos ocultos o desactivados",
  async () => {
    // The rules environment exposes a compat wrapper; modular Firebase functions unwrap it.
    const a = editor(),
      guest = env.unauthenticatedContext().firestore(),
      r = firestoreRepositories(
        a as unknown as import("firebase/firestore").Firestore,
      );
    await r.settings.save(seedV4.settings!);
    const model = {
      ...seedV4.models[0],
      imageUrl: photo,
      publicCatalogVisible: true,
      publicDescription: "",
      publicSortOrder: 2,
    };
    await r.models.save(model);
    const ref = doc(guest, "publicCatalog", model.id),
      first = (await getDoc(ref)).data()!;
    expect(first.code).toBe(model.code);
    expect(Object.keys(first).sort()).toEqual(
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
    const paraffin = seedV4.materials.find((m) => m.id === "INS-03")!;
    await r.materials.save({
      ...paraffin,
      totalPrice: D(paraffin.totalPrice).times(2).toString(),
    });
    expect((await getDoc(ref)).data()!.retailPrice).toBe(first.retailPrice);
    await r.publicCatalog.publishAll();
    expect((await getDoc(ref)).data()!.retailPrice).not.toBe(first.retailPrice);
    expect((await getDoc(ref)).data()!.code).toBe(model.code);
    await r.models.save({
      ...model,
      priceIsCustom: true,
      customFinalPrice: "25",
    });
    expect((await getDoc(ref)).data()!.retailPrice).toBe("25");
    await r.settings.save({ ...seedV4.settings!, finalPriceRounding: 10 });
    await r.publicCatalog.publishAll();
    expect((await getDoc(ref)).data()!.retailPrice).toBe("25");
    vi.stubGlobal("navigator", { onLine: true });
    try {
      const loss = await r.quotes.create(
        draftQuote(
          { ...model, priceIsCustom: true, customFinalPrice: "1" },
          await r.materials.list(),
          (await r.settings.get())!,
          1,
          "0.3",
          "0",
          null,
          "",
          "editor@example.com",
          "Menudeo",
        ),
      );
      expect(loss.total).toBe("1");
      expect(D(loss.profit).lt(0)).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
    await r.models.save({ ...model, publicCatalogVisible: false });
    expect((await getDoc(doc(a, "publicCatalog", model.id))).exists()).toBe(
      false,
    );
    await assertFails(getDoc(ref));
    await r.models.save(model);
    await r.models.deactivate(model.id);
    expect((await getDoc(doc(a, "publicCatalog", model.id))).exists()).toBe(
      false,
    );
    await assertFails(getDoc(ref));
    expect((await getDoc(doc(a, "models", model.id))).data()!.isActive).toBe(
      false,
    );
  },
  30000,
);
