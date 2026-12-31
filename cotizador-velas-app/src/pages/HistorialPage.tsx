import { Download } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ClipboardList,
  Copy,
  FileSearch,
  Filter,
  ListX,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClientPreview } from "../components/common/ClientPreviewModal";
import { IconAction } from "../components/common/IconAction";
import { Alert, Field, Modal, Table, useAction } from "../components/common/UI";
import { money, pct, sum } from "../domain/formulas";
import { statuses, type Quote } from "../domain/types";
import { useCatalogData } from "../hooks/useCatalogData";
import { useClients } from "../hooks/useClients";
import { useQuotes } from "../hooks/useQuotes";
import { services } from "../services/container";
import { duplicateQuote } from "../services/quoteService";
import {
  prepareShoppingTransfer,
  quoteShoppingSource,
} from "../services/shoppingService";
export default function HistorialPage() {
  const navigate = useNavigate(),
    { data: catalog } = useCatalogData();
  const [selection, setSelection] = useState<Record<string, Quote>>({});
  const [params] = useSearchParams(),
    [filter, setFilter] = useState({
      status: "",
      clientId: params.get("cliente") ?? "",
      folio: "",
    }),
    [draft, setDraft] = useState(filter),
    [selected, setSelected] = useState<Quote | null>(null),
    [clientView, setClientView] = useState<Quote | null>(null);
  const { data: clients = [] } = useClients(),
    q = useQuotes(filter),
    a = useAction(),
    cache = useQueryClient(),
    items = q.data?.pages.flatMap((p) => p.items) ?? [];
  function openShopping(quotes: Quote[]) {
    void a.run(async () => {
      const sources = quotes.map((quote) =>
        quoteShoppingSource(quote, catalog!.models, catalog!.materials),
      );
      navigate("/compras", { state: prepareShoppingTransfer(sources) });
    }, "Lista preparada");
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">EL REGISTRO DE TUS PROPUESTAS</p>
          <h1>Cotizaciones con memoria.</h1>
          <p>
            Los costos y precios guardados se conservan aunque cambie tu
            catálogo.
          </p>
        </div>
      </div>
      <section className="panel">
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter(draft);
            setSelection({});
          }}
        >
          <Field label="Folio exacto">
            <input
              placeholder="COT-2026-0001"
              value={draft.folio}
              onChange={(e) => setDraft({ ...draft, folio: e.target.value })}
            />
          </Field>
          <Field label="Estado">
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
            >
              <option value="">Todos</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Cliente">
            <select
              value={draft.clientId}
              onChange={(e) => setDraft({ ...draft, clientId: e.target.value })}
            >
              <option value="">Todos</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <IconAction type="submit" label="Filtrar">
            <Filter size={18} />
          </IconAction>
        </form>
        {a.feedback}
        {q.error && <Alert error>{q.error.message}</Alert>}
        <Table
          heads={[
            <input
              type="checkbox"
              aria-label="Seleccionar visibles"
              checked={
                items.length > 0 && items.every((item) => !!selection[item.id])
              }
              ref={(input) => {
                if (input)
                  input.indeterminate =
                    items.some((item) => !!selection[item.id]) &&
                    !items.every((item) => !!selection[item.id]);
              }}
              disabled={!items.length}
              onChange={(e) => {
                const checked = e.target.checked;
                setSelection((current) => {
                  const next = { ...current };
                  for (const item of items) {
                    if (checked) next[item.id] = item;
                    else delete next[item.id];
                  }
                  return next;
                });
              }}
            />,
            "Folio / fecha",
            "Cliente",
            "Modelo",
            "Total MXN",
            "Estado",
            "Acciones",
          ]}
        >
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <input
                  type="checkbox"
                  aria-label={"Seleccionar " + item.folio}
                  checked={!!selection[item.id]}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSelection((current) => {
                      const next = { ...current };
                      if (checked) next[item.id] = item;
                      else delete next[item.id];
                      return next;
                    });
                  }}
                />
              </td>
              <td>
                <b>{item.folio}</b>
                <small>
                  {new Date(item.createdAt).toLocaleDateString("es-MX")}
                </small>
              </td>
              <td>{item.clientSnapshot?.name || "Sin cliente"}</td>
              <td>
                {item.items
                  .map((i) => i.modelName + " · " + i.quantity + " pzas")
                  .join(", ")}
              </td>
              <td>{money(item.total)}</td>
              <td>
                <select
                  aria-label={"Estado " + item.folio}
                  disabled={a.busy}
                  value={item.status}
                  onChange={(e) =>
                    a.run(async () => {
                      await services.repos!.quotes.setStatus(
                        item.id,
                        e.target.value as Quote["status"],
                      );
                      await cache.invalidateQueries({ queryKey: ["quotes"] });
                    })
                  }
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </td>
              <td>
                <div className="actions">
                  <button
                    className="text-button"
                    disabled={!catalog || a.busy}
                    onClick={() => openShopping([item])}
                  >
                    <ShoppingBag size={16} />
                    Ver insumos por comprar
                  </button>
                  <IconAction
                    label="Inspeccionar"
                    onClick={() => setSelected(item)}
                  >
                    <ClipboardList size={18} />
                  </IconAction>
                  <button
                    className="text-button"
                    onClick={() => setClientView(item)}
                    title="Vista cliente"
                  >
                    <FileSearch size={18} aria-hidden="true" />
                    Vista cliente
                  </button>
                  <button
                    className="text-button"
                    disabled={a.busy}
                    onClick={() =>
                      a.run(
                        async () =>
                          (await import("../services/pdfService")).downloadPdf(
                            item,
                          ),
                        "PDF descargado",
                      )
                    }
                    title="Descargar PDF"
                  >
                    <Download size={18} aria-hidden="true" />
                    PDF
                  </button>
                  <IconAction
                    label="Duplicar"
                    disabled={a.busy}
                    onClick={() =>
                      a.run(async () => {
                        const copy = duplicateQuote(item);
                        await services.repos!.quotes.create(copy);
                        await cache.invalidateQueries({ queryKey: ["quotes"] });
                      }, "Copia guardada con nuevo folio")
                    }
                  >
                    <Copy size={18} />
                  </IconAction>
                </div>
              </td>
            </tr>
          ))}
        </Table>
        {q.isPending ? (
          <p>Cargando historial…</p>
        ) : (
          !items.length && (
            <div className="empty">
              No hay cotizaciones con estos filtros. Guarda tu primera propuesta
              desde el cotizador.
            </div>
          )
        )}
        {q.hasNextPage && (
          <button
            className="secondary"
            disabled={q.isFetchingNextPage}
            onClick={() => q.fetchNextPage()}
            title="Cargar siguientes 25"
          >
            <ArrowDown size={18} aria-hidden="true" />
            Cargar siguientes 25
          </button>
        )}
      </section>
      {Object.keys(selection).length > 0 && (
        <aside
          className="shopping-history-selection print:hidden"
          aria-label="Cotizaciones seleccionadas"
        >
          <p>
            <b>{Object.keys(selection).length} cotizaciones seleccionadas</b> ·{" "}
            {sum(
              Object.values(selection).flatMap((q) =>
                q.items.map((i) => i.quantity),
              ),
            ).toString()}{" "}
            velas en total
          </p>
          <div className="actions">
            <button
              disabled={!catalog || a.busy}
              onClick={() => openShopping(Object.values(selection))}
            >
              <ShoppingBag size={17} />
              Calcular insumos a comprar
            </button>
            <button
              className="secondary"
              onClick={() => setSelection({})}
              title="Limpiar selección"
            >
              <ListX size={18} aria-hidden="true" />
              Limpiar selección
            </button>
          </div>
        </aside>
      )}
      {selected && (
        <Modal
          title={"Snapshot interno · " + selected.folio}
          onClose={() => setSelected(null)}
        >
          <Alert>
            Información interna. El PDF y la vista cliente sólo muestran tu
            propuesta comercial.
          </Alert>
          <p>
            Margen: {pct(selected.marginPct)} · Costo del pedido:{" "}
            {money(selected.productionCost)} · Utilidad:{" "}
            {money(selected.profit)}
          </p>
          <Table
            heads={[
              "Modelo",
              "Piezas",
              "Insumo",
              "Cantidad / vela",
              "Costo / vela",
            ]}
          >
            {selected.costBreakdownSnapshot.map((l, index) => (
              <tr key={`${l.modelId ?? "original"}-${l.materialId}-${index}`}>
                <td>{l.modelName ?? selected.items[0]?.modelName ?? "—"}</td>
                <td>{l.quantity ?? selected.items[0]?.quantity ?? "—"}</td>
                <td>{l.name}</td>
                <td>
                  {l.quantityPerCandle} {l.unit}
                </td>
                <td>{money(l.cost)}</td>
              </tr>
            ))}
          </Table>
          <p>
            Creada por {selected.createdByEmail || "prueba local"} ·{" "}
            {selected.createdAt}
          </p>
        </Modal>
      )}
      {clientView && (
        <ClientPreview quote={clientView} onClose={() => setClientView(null)} />
      )}
    </div>
  );
}
