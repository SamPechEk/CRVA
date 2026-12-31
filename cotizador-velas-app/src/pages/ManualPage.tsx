import {
  BookOpen,
  Calculator,
  ChartNoAxesCombined,
  ChartPie,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Flame,
  History,
  LogOut,
  MessageCircle,
  Moon,
  Package,
  Plus,
  Printer,
  Save,
  Search,
  Settings,
  Shapes,
  ShoppingBag,
  Sun,
  Trash2,
  Upload,
  Users,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Table } from "../components/common/UI";
import {
  flattenManualSections,
  manualDiagrams,
  manualSections,
  manualSubtitle,
  manualTitle,
} from "../manual/content";
import type { ManualBlock, ManualSection } from "../manual/model";
import { ProcessDiagram } from "../manual/ProcessDiagram";
const icons = {
  Calculator,
  Shapes,
  Package,
  ChartNoAxesCombined,
  ChartPie,
  History,
  Users,
  Settings,
  BookOpen,
  Sun,
  Moon,
  WifiOff,
  LogOut,
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  Download,
  MessageCircle,
  Save,
  Copy,
  Upload,
  Search,
  ShoppingBag,
};
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function Block({ block }: { block: ManualBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text}</p>;
    case "heading":
      return <h4>{block.text}</h4>;
    case "formula":
      return (
        <p className="manual-formula">
          <code>{block.text}</code>
        </p>
      );
    case "callout":
      return (
        <aside className={"manual-callout" + (block.tone ? " warning" : "")}>
          <h3>{block.title}</h3>
          <p>{block.text}</p>
        </aside>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List>
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </List>
      );
    }
    case "diagram":
      return (
        <ProcessDiagram
          diagram={manualDiagrams.find((diagram) => diagram.id === block.id)!}
        />
      );
    case "table":
      return (
        <Table heads={block.heads}>
          {block.rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, col) => {
                const Icon =
                  col === 0 && block.icons
                    ? icons[cell as keyof typeof icons]
                    : undefined;
                return (
                  <td key={col}>
                    {Icon ? (
                      <span className="manual-symbol">
                        <Icon size={20} aria-hidden="true" />
                        <span>{cell}</span>
                      </span>
                    ) : (
                      cell
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </Table>
      );
  }
}
function Section({
  section,
  nested = false,
}: {
  section: ManualSection;
  nested?: boolean;
}) {
  const Heading = nested ? "h3" : "h2";
  return (
    <section
      id={section.id}
      className={"manual-section" + (nested ? " manual-module" : " panel")}
      aria-labelledby={section.id + "-heading"}
    >
      <Heading id={section.id + "-heading"}>{section.title}</Heading>
      {section.blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
      {section.children?.map((child) => (
        <Section key={child.id} section={child} nested />
      ))}
    </section>
  );
}
export default function ManualPage() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("introduccion");
  const all = useMemo(() => flattenManualSections(), []);
  const matches = all.filter((section) =>
    normalize(section.title + " " + JSON.stringify(section.blocks)).includes(
      normalize(query.trim()),
    ),
  );
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (first) setActive(first.target.id);
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    all.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [all]);
  return (
    <div className="page manual-page">
      <header className="manual-hero">
        <span className="brand-icon">
          <Flame size={30} aria-hidden="true" />
        </span>
        <p className="eyebrow">TU TALLER, CON NÚMEROS CLAROS</p>
        <h1>{manualTitle}</h1>
        <p className="manual-subtitle">{manualSubtitle}</p>
        <div className="manual-controls print:hidden">
          <button
            onClick={() => window.print()}
            title="Imprimir / Guardar como PDF"
          >
            <Printer size={18} />
            Imprimir / Guardar como PDF
          </button>
          <small>Consulta a tu ritmo. Imprime sólo cuando lo necesites.</small>
        </div>
      </header>
      <div className="manual-layout">
        <aside
          className="manual-toc print:hidden"
          aria-label="Índice del manual"
        >
          <h2>En esta guía</h2>
          <label className="field">
            <span>Buscar un tema del manual</span>
            <span className="manual-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Esencia, respaldo, mayoreo…"
              />
            </span>
          </label>
          <p role="status" aria-live="polite" className="manual-search-status">
            {query
              ? `${matches.length} temas encontrados`
              : "Elige una sección para ir directamente."}
          </p>
          <nav aria-label="Secciones del manual">
            {matches.map((section) => (
              <a
                key={section.id}
                href={"#" + section.id}
                aria-current={active === section.id ? "location" : undefined}
                onClick={() => setActive(section.id)}
              >
                {section.title}
              </a>
            ))}
          </nav>
          {!matches.length && (
            <p>Prueba otra palabra, como receta o respaldo.</p>
          )}
        </aside>
        <article className="manual-document" aria-label="Manual completo">
          {manualSections.map((section) => (
            <Section key={section.id} section={section} />
          ))}
        </article>
      </div>
    </div>
  );
}
