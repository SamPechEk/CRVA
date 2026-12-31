import { money } from "../domain/formulas";
import { first, type ManualDiagram } from "./model";
export const manualDiagrams: ManualDiagram[] = [
  {
    id: "informacion",
    title: "Diagrama 1 — Arquitectura del flujo de información",
    description:
      "Las compras alimentan recetas y lotes. El cotizador congela la propuesta al guardarla. Lista de compras recibe el borrador o agrupa cotizaciones: conserva sus recetas y toma precios y presentaciones actuales de Lista Maestra.",
    nodes: [
      {
        id: "insumos",
        title: "Insumos · Lista Maestra",
        lines: ["Compra, unidad y precio total"],
      },
      {
        id: "modelos",
        title: "Modelos",
        lines: ["Recetas + Calculadora de lote"],
      },
      {
        id: "cotizador",
        title: "Cotizador",
        lines: ["Pedido con uno o varios modelos"],
      },
      {
        id: "historial",
        title: "Cotizaciones",
        lines: ["Snapshot congelado + folio"],
      },
      {
        id: "salidas",
        title: "Salidas para cliente",
        lines: ["PDF sin costos / WhatsApp"],
      },
      {
        id: "compras",
        title: "Lista de compras",
        lines: [
          "Borrador o varias cotizaciones",
          "Receta guardada + compra actual",
        ],
      },
    ],
    edges: [
      ["insumos", "modelos"],
      ["modelos", "cotizador"],
      ["cotizador", "historial"],
      ["historial", "salidas"],
      ["cotizador", "compras"],
      ["historial", "compras"],
    ],
  },
  {
    id: "cotizacion",
    title: "Diagrama 2 — Ciclo de cotización multi-modelo",
    description:
      "Cada modelo nuevo queda abierto en el acordeón. Cuatro KPI siguen al modelo inspeccionado; los otros seis resumen el pedido.",
    nodes: [
      {
        id: "elegir",
        title: "Seleccionar Modelo 1",
        lines: ["Elegir modelo y cantidad"],
      },
      {
        id: "agregar",
        title: "+ Agregar modelo",
        lines: ["Colapsa el anterior; abre el nuevo"],
      },
      {
        id: "condiciones",
        title: "Margen bruto e IVA",
        lines: ["La tarifa sugerida se aplica a mano"],
      },
      {
        id: "revisar",
        title: "Revisar los 10 KPI",
        lines: ["4 unitarios + 6 del pedido"],
      },
      {
        id: "guardar",
        title: "Guardar cotización",
        lines: ["Asigna folio y congela la propuesta"],
      },
      {
        id: "compartir",
        title: "PDF / WhatsApp",
        lines: ["Revisar primero Vista cliente"],
      },
    ],
    edges: [
      ["elegir", "agregar"],
      ["agregar", "condiciones"],
      ["condiciones", "revisar"],
      ["revisar", "guardar"],
      ["guardar", "compartir"],
    ],
  },
  {
    id: "precio",
    title: "Diagrama 3 — Cómo se construye el precio",
    description:
      "Se suman materiales, empaque y costos indirectos; se aplica el margen, se obtiene el precio final sin IVA y sólo después se suma la tasa elegida.",
    nodes: [
      {
        id: "directos",
        title: "Insumos directos",
        lines: ["Cera, esencia, colorante, pabilo"],
      },
      {
        id: "empaque",
        title: "Empaque",
        lines: ["Tarjeta, caja, etiqueta o recipiente"],
      },
      {
        id: "indirectos",
        title: "Costos indirectos",
        lines: ["Trabajo y energía por lote; merma"],
      },
      {
        id: "costo",
        title: "Costo por vela",
        lines: ["Suma de los tres bloques"],
      },
      {
        id: "precio",
        title: "Precio calculado sin IVA",
        lines: ["Costo ÷ (1 − Margen)"],
      },
      {
        id: "venta",
        title: "Precio final sin IVA",
        lines: ["Redondeo hacia arriba o personalizado"],
      },
      {
        id: "impuesto",
        title: "+ IVA",
        lines: [
          "Precio final sin IVA × tasa elegida",
          "Con 0% no se suma nada",
        ],
      },
      {
        id: "final",
        title: "Total a pagar por vela",
        lines: ["Precio final sin IVA + IVA"],
      },
    ],
    edges: [
      ["directos", "costo"],
      ["empaque", "costo"],
      ["indirectos", "costo"],
      ["costo", "precio"],
      ["precio", "venta"],
      ["venta", "impuesto"],
      ["impuesto", "final"],
    ],
    comparison: `VEL-01: ${money(first.cost)} de costo con margen del 30% da ${money(first.price)} sin IVA. Costo × 1.30 da ${money(first.cost.times("1.3"))}: es recargo del 30%, no margen del 30%. El motor usa precisión completa y redondea al mostrar.`,
  },
  {
    id: "lote",
    title: "Diagrama 4 — Producción por lote",
    description:
      "El reposo ocurre entre vaciado y desmolde, pero no se cobra. Sólo se reparten los minutos de trabajo activo y el consumo del lote.",
    nodes: [
      {
        id: "vaciado",
        title: "Derretido y vaciado",
        lines: ["6 minutos activos · lote VEL-01"],
      },
      {
        id: "reposo",
        title: "Reposo / curado",
        lines: ["24 horas pasivas · costo $0"],
        passive: true,
      },
      {
        id: "empaque",
        title: "Desmolde y empaque",
        lines: ["10 minutos activos"],
      },
      {
        id: "reparto",
        title: "Dividir entre 3 velas",
        lines: [
          "(6 + 10) ÷ 3 = 5.333333 min / vela",
          "0.10 kWh ÷ 3 = 0.033333 kWh / vela",
        ],
      },
    ],
    edges: [
      ["vaciado", "reposo"],
      ["reposo", "empaque"],
      ["empaque", "reparto"],
    ],
  },
];
export function diagramMermaid(item: ManualDiagram): string {
  const clean = (text: string) => text.replaceAll('"', "'");
  return [
    "flowchart TD",
    ...item.nodes.map(
      (node) =>
        `  ${node.id}["${clean([node.title, ...node.lines].join(" · "))}"]`,
    ),
    ...item.edges.map(([from, to]) => `  ${from} --> ${to}`),
    ...item.nodes
      .filter((node) => node.passive)
      .map((node) => `  style ${node.id} stroke-dasharray: 5 4`),
  ].join("\n");
}
