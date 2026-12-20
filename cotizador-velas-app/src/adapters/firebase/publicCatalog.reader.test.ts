import { beforeEach, expect, it, vi } from "vitest";
import { seedV4 as s } from "../../domain/seedV4";
import {
  projectPublicModel,
  projectPublicConfig,
} from "../../domain/publicCatalogProjection";
const { paths, getDocs, getDoc } = vi.hoisted(() => ({
  paths: [] as string[],
  getDocs: vi.fn(),
  getDoc: vi.fn(),
}));
vi.mock("../../config/env", () => ({
  env: {
    VITE_FIREBASE_API_KEY: "demo",
    VITE_FIREBASE_AUTH_DOMAIN: "demo.invalid",
    VITE_FIREBASE_PROJECT_ID: "demo-cotizador",
    VITE_FIREBASE_APP_ID: "demo",
    VITE_USE_FIREBASE_EMULATORS: "false",
  },
}));
vi.mock("firebase/app", () => ({
  getApps: () => [],
  initializeApp: (_: unknown, name: string) => ({ name }),
}));
vi.mock("firebase/firestore", () => ({
  getFirestore: () => ({}),
  connectFirestoreEmulator: vi.fn(),
  collection: (_: unknown, name: string) => {
    paths.push(name);
    return name;
  },
  doc: (_: unknown, ...names: string[]) => {
    paths.push(names.join("/"));
    return names.join("/");
  },
  query: (ref: unknown, filter: unknown) => ({ ref, filter }),
  where: (field: string, op: string, value: unknown) => ({ field, op, value }),
  getDocs,
  getDoc,
}));
import { firebasePublicCatalogReader } from "./publicCatalog.reader";
beforeEach(() => {
  paths.length = 0;
  getDocs.mockReset();
  getDoc.mockReset();
});
const photo =
  "https://res.cloudinary.com/a7eswewo/image/upload/v1797789186/fanxrwuxcwq2wtd1ktw3.webp";
it("solicita únicamente publicCatalog visible y _config, sin consultas a colecciones internas", async () => {
  const now = new Date().toISOString(),
    item = projectPublicModel(
      { ...s.models[0], imageUrl: photo, publicCatalogVisible: true },
      s.materials,
      s.settings!,
      now,
    );
  const config = projectPublicConfig(s.settings!, now);
  getDocs.mockResolvedValue({ docs: [{ data: () => item }] });
  getDoc.mockResolvedValue({ exists: () => true, data: () => config });
  expect(await firebasePublicCatalogReader().load()).toEqual({
    items: [item],
    config,
  });
  expect(paths).toEqual(["publicCatalog", "publicCatalog/_config"]);
  expect(getDocs).toHaveBeenCalledWith({
    ref: "publicCatalog",
    filter: { field: "isVisible", op: "==", value: true },
  });
});
it("rechaza un documento con campos extra y no habilita WhatsApp con una configuración inválida", async () => {
  const now = new Date().toISOString(),
    item = projectPublicModel(
      { ...s.models[0], imageUrl: photo, publicCatalogVisible: true },
      s.materials,
      s.settings!,
      now,
    );
  getDocs.mockResolvedValue({
    docs: [{ data: () => ({ ...item, cost: "1" }) }],
  });
  getDoc.mockResolvedValue({ exists: () => false });
  await expect(firebasePublicCatalogReader().load()).rejects.toThrow();
  getDocs.mockResolvedValue({ docs: [{ data: () => item }] });
  getDoc.mockResolvedValue({
    exists: () => true,
    data: () => ({
      ...projectPublicConfig(s.settings!, now),
      whatsappPedidos: "+525500000000",
    }),
  });
  expect(
    (await firebasePublicCatalogReader().load()).config!.whatsappPedidos,
  ).toBe("");
});
