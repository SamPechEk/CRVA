import { browserStorage } from "../adapters/local/browserStorage.adapter";
// Composition root for the browser-only adapter. No repositories or remote writes.
export const planningStorage = browserStorage("localStorage");
export const temporaryStorage = browserStorage("sessionStorage");
