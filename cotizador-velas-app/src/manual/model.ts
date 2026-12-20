import { seedV4 } from "../domain/seedV4";
import { calculateModel, mixture, sum } from "../domain/formulas";
export interface DiagramNode {
  id: string;
  title: string;
  lines: string[];
  passive?: boolean;
}
export interface ManualDiagram {
  id: string;
  title: string;
  description: string;
  nodes: DiagramNode[];
  edges: [string, string][];
  comparison?: string;
}
export type ManualBlock =
  | { type: "paragraph" | "heading" | "formula"; text: string }
  | { type: "callout"; title: string; text: string; tone?: "warning" }
  | { type: "list"; items: string[]; ordered: boolean }
  | { type: "table"; heads: string[]; rows: string[][]; icons?: boolean }
  | { type: "diagram"; id: string };
export interface ManualSection {
  id: string;
  title: string;
  blocks: ManualBlock[];
  children?: ManualSection[];
}
export const p = (text: string): ManualBlock => ({ type: "paragraph", text });
export const h = (text: string): ManualBlock => ({ type: "heading", text });
export const f = (text: string): ManualBlock => ({ type: "formula", text });
export const callout = (
  title: string,
  text: string,
  tone?: "warning",
): ManualBlock => ({ type: "callout", title, text, tone });
export const list = (...items: string[]): ManualBlock => ({
  type: "list",
  items,
  ordered: false,
});
export const steps = (...items: string[]): ManualBlock => ({
  type: "list",
  items,
  ordered: true,
});
export const table = (
  heads: string[],
  rows: string[][],
  icons = false,
): ManualBlock => ({ type: "table", heads, rows, icons });
export const diagram = (id: string): ManualBlock => ({ type: "diagram", id });
export const settings = seedV4.settings!;
export const first = calculateModel(
  seedV4.models[0],
  seedV4.materials,
  settings.defaultMarginPct,
  settings.defaultIvaPct,
);
export const second = calculateModel(
  seedV4.models[1],
  seedV4.materials,
  settings.defaultMarginPct,
  settings.defaultIvaPct,
);
export const fixed = sum(seedV4.fixedCosts.map((item) => item.monthlyAmount));
export const mix = mixture(
  seedV4.models,
  seedV4.materials,
  settings.defaultMarginPct,
  fixed,
  settings.monthlyTargetProfit,
);
export const mixedSubtotal = first.price.times(10).plus(second.price.times(5));
export function moduleSection(
  id: string,
  title: string,
  purpose: string,
  capture: string,
  automatic: string,
  instructions: string[],
  example: string,
  extra: ManualBlock[] = [],
): ManualSection {
  return {
    id,
    title,
    blocks: [
      h("¿Para qué sirve?"),
      p(purpose),
      h("Qué capturas tú"),
      p(capture),
      h("Qué calcula sola la app"),
      p(automatic),
      h("Paso a paso"),
      steps(...instructions),
      h("Ejemplo con los datos iniciales v4"),
      p(example),
      ...extra,
    ],
  };
}
