import type { BrowserStorage } from "../../ports/browserStorage.port";
export function browserStorage(
  scope: "localStorage" | "sessionStorage",
): BrowserStorage {
  return {
    get(key) {
      try {
        return window[scope].getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window[scope].setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        window[scope].removeItem(key);
      } catch {
        /* Storage may be unavailable. */
      }
    },
  };
}
