import { ArrowDown } from "lucide-react";
import { useEffect, useState } from "react";
import { sum } from "../../domain/formulas";
import type { Quote } from "../../domain/types";
import { useQuotes } from "../../hooks/useQuotes";
import { Alert, Field, Modal } from "../common/UI";
export function QuoteImportModal({
  existingIds,
  onImport,
  onClose,
  error,
}: {
  existingIds: string[];
  onImport: (quotes: Quote[]) => void;
  onClose: () => void;
  error?: string;
}) {
  const [status, setStatus] = useState("ACEPTADA");
  const [chosen, setChosen] = useState<Map<string, Quote>>(new Map());
  const [allAccepted, setAllAccepted] = useState(false);
  const q = useQuotes({ status });
  const quotes = q.data?.pages.flatMap((p) => p.items) ?? [];
  useEffect(() => {
    if (!allAccepted || status !== "ACEPTADA" || q.isFetching) return;
    if (q.error) {
      setAllAccepted(false);
      return;
    }
    if (!q.data) return;
    setChosen(
      (current) =>
        new Map([
          ...current,
          ...q
            .data!.pages.flatMap((p) => p.items)
            .filter((item) => !existingIds.includes(item.id))
            .map((item) => [item.id, item] as const),
        ]),
    );
    if (q.hasNextPage) void q.fetchNextPage();
    else setAllAccepted(false);
  }, [
    allAccepted,
    status,
    q.data,
    q.isFetching,
    q.hasNextPage,
    q.error,
    q.fetchNextPage,
  ]);
  return (
    <Modal title="Importar cotizaciones" onClose={onClose}>
      <p>
        Selecciona propuestas guardadas. No se modifican sus datos ni su estado.
      </p>
      <div className="toolbar">
        <Field label="Filtrar cotizaciones por estado">
          <select
            value={status}
            disabled={allAccepted}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todos</option>
            <option value="ACEPTADA">Aceptada</option>
            <option value="ENVIADA">Enviada</option>
            <option value="BORRADOR">Borrador</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </Field>
        <button
          className="secondary"
          disabled={allAccepted}
          onClick={() => {
            setStatus("ACEPTADA");
            setAllAccepted(true);
          }}
        >
          Seleccionar todas las aceptadas
        </button>
      </div>
      {allAccepted && (
        <Alert>
          Seleccionando aceptadas de 25 en 25…{" "}
          <button className="text-button" onClick={() => setAllAccepted(false)}>
            Detener selección automática
          </button>
        </Alert>
      )}
      {q.error && <Alert error>{q.error.message}</Alert>}
      {error && <Alert error>{error}</Alert>}
      <div
        className="shopping-import-list"
        aria-label="Cotizaciones disponibles"
      >
        {quotes.map((quote) => {
          const included = existingIds.includes(quote.id);
          return (
            <label className="shopping-import-item" key={quote.id}>
              <input
                type="checkbox"
                aria-label={"Seleccionar " + quote.folio}
                disabled={included || allAccepted}
                checked={included || chosen.has(quote.id)}
                onChange={(e) =>
                  setChosen((current) => {
                    const next = new Map(current);
                    e.target.checked
                      ? next.set(quote.id, quote)
                      : next.delete(quote.id);
                    return next;
                  })
                }
              />
              <span>
                <b>{quote.folio}</b>
                <small>
                  {quote.items
                    .map((i) => `${i.modelName} · ${i.quantity} pzas`)
                    .join(" / ")}
                </small>
              </span>
              <span className="badge">
                {included ? "Ya incluida" : quote.status}
              </span>
            </label>
          );
        })}
        {q.isPending && <p>Cargando cotizaciones…</p>}
        {!q.isPending && !quotes.length && (
          <p>No hay cotizaciones con este estado.</p>
        )}
      </div>
      {q.hasNextPage && !allAccepted && (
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
      <div className="shopping-import-footer">
        <p>
          {chosen.size} seleccionadas ·{" "}
          {sum(
            [...chosen.values()].flatMap((q) => q.items.map((i) => i.quantity)),
          ).toString()}{" "}
          velas
        </p>
        <button
          disabled={!chosen.size || allAccepted}
          onClick={() => onImport([...chosen.values()])}
        >
          Importar seleccionadas
        </button>
      </div>
    </Modal>
  );
}
