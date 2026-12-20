// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ThemeProvider, preferredTheme } from "./ThemeProvider";
import { ThemeToggle } from "./ThemeToggle";
import { DeveloperCredit } from "../components/layout/DeveloperCredit";

let systemDark = false;
let systemChange: (() => void) | undefined;
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  document.head.innerHTML = '<meta name="theme-color" content="#97482F">';
  systemDark = false;
  systemChange = undefined;
  vi.stubGlobal("matchMedia", () => ({
    matches: systemDark,
    addEventListener: (_: string, fn: () => void) => {
      systemChange = fn;
    },
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const mount = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );

it("sigue el sistema sin preferencia y conserva la elección tras recargar", () => {
  systemDark = true;
  const view = mount();
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(document.documentElement.style.colorScheme).toBe("dark");
  fireEvent.click(screen.getByRole("button", { name: "Modo claro" }));
  expect(localStorage.getItem("theme")).toBe("light");
  expect(document.documentElement.classList.contains("dark")).toBe(false);
  act(() => systemChange?.());
  expect(preferredTheme()).toBe("light");
  view.unmount();
  mount();
  expect(
    screen
      .getByRole("button", { name: "Modo oscuro" })
      .getAttribute("aria-pressed"),
  ).toBe("false");
  fireEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(localStorage.getItem("theme")).toBe("dark");
  expect(
    document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
  ).toBe("#181412");
});

it("responde al sistema y a otras pestañas sin escribir una preferencia implícita", () => {
  mount();
  systemDark = true;
  act(() => systemChange?.());
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(localStorage.getItem("theme")).toBeNull();
  localStorage.setItem("theme", "light");
  act(() =>
    window.dispatchEvent(
      new StorageEvent("storage", { key: "theme", newValue: "light" }),
    ),
  );
  expect(document.documentElement.classList.contains("dark")).toBe(false);
});

it("permite cambiar de tema aunque el navegador bloquee localStorage", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw Error("blocked");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error("blocked");
  });
  mount();
  fireEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(document.documentElement.classList.contains("dark")).toBe(true);
});

it.each([
  [null, true, true],
  [null, false, false],
  ["dark", false, true],
  ["light", true, false],
  ["invalid", true, true],
])(
  "aplica el tema antes del render: guardado=%s sistema=%s",
  (saved, system, dark) => {
    if (saved) localStorage.setItem("theme", saved);
    systemDark = system;
    const html = readFileSync(resolve("index.html"), "utf8");
    const inline = html.match(/<script>([\s\S]*?)<\/script>/)![1];
    new Function("window", "document", "localStorage", inline)(
      window,
      document,
      localStorage,
    );
    expect(document.documentElement.classList.contains("dark")).toBe(dark);
    expect(preferredTheme()).toBe(dark ? "dark" : "light");
    expect(html.indexOf(inline)).toBeLessThan(html.indexOf('<div id="root"'));
  },
);

it("muestra la firma con enlace seguro e ícono de 14 px, excluida de impresión", () => {
  render(<DeveloperCredit />);
  const link = screen.getByRole("link", { name: "Desarrollado por SamPechEk" });
  expect(link.getAttribute("href")).toBe("https://github.com/SamPechEk");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  expect(link.querySelector("svg")?.getAttribute("width")).toBe("14");
  expect(link.closest("footer")?.classList.contains("print:hidden")).toBe(true);
});

function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const rgb = hex
      .match(/[a-f\d]{2}/gi)!
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
it.each(["light", "dark"])(
  "mantiene contraste AA en los textos y superficies de %s",
  (theme) => {
    const css = readFileSync(resolve("src/theme/theme.css"), "utf8");
    const block = css.match(
      theme === "dark" ? /:root\.dark\s*\{([^}]+)\}/ : /:root\s*\{([^}]+)\}/,
    )![1];
    const tokens = Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*(#[a-f\d]{6})/gi)].map((m) => [
        m[1],
        m[2],
      ]),
    );
    const pairs = [
      ["ink", "canvas"],
      ["ink", "paper"],
      ["muted", "canvas"],
      ["muted", "paper"],
      ["ink", "input"],
      ["accent", "paper"],
      ["on-button", "button-bg"],
      ["on-button", "button-hover"],
      ["nav-ink", "nav-active"],
      ["badge-ink", "badge-bg"],
      ["reference-ink", "reference-bg"],
      ["table-ink", "table-head"],
      ["cost-medium-ink", "cost-medium"],
      ["cost-high-ink", "cost-high"],
      ["alert-ink", "alert-bg"],
      ["error-ink", "error-bg"],
      ["hero-ink", "hero"],
      ["hero-label", "hero"],
      ["hero-description", "hero"],
      ["calculated-ink", "calculated"],
      ["uploader-ink", "paper"],
      ["demo-ink", "demo-bg"],
    ];
    for (const [foreground, background] of pairs)
      expect(
        contrast(tokens[foreground], tokens[background]),
        `${theme}: ${foreground} sobre ${background}`,
      ).toBeGreaterThanOrEqual(4.5);
  },
);
