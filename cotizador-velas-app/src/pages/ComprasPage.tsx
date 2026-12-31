import {
  ArrowLeft,
  ClipboardCopy,
  Clock,
  Eraser,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { IconAction } from "../components/common/IconAction";
import { Alert, Empty, Field, Kpi, useAction } from "../components/common/UI";
import { QuoteImportModal } from "../components/shopping/QuoteImportModal";
import { ShoppingMaterialTable } from "../components/shopping/ShoppingMaterialTable";
import { D, money } from "../domain/formulas";
import {
  calculateShoppingList,
  convertShoppingQuantity,
  type ShoppingLine,
} from "../domain/shoppingList";
import type { Quote } from "../domain/types";
import { useCatalogData } from "../hooks/useCatalogData";
import {
  applyShoppingTransfer,
  emptyShoppingState,
  productionItem,
  quoteShoppingSource,
  readShoppingState,
  readShoppingTransfer,
  saveShoppingState,
  shoppingDuration,
  shoppingLineSignature,
  shoppingQuantity,
  shoppingSourceNotices,
  shoppingText,
  type ShoppingState,
} from "../services/shoppingService";

export default function ComprasPage() {
  const { data } = useCatalogData(),
    location = useLocation(),
    action = useAction();
  const [state, setState] = useState<ShoppingState>(() => {
    const saved = readShoppingState(),
      transfer = readShoppingTransfer(location.state);
    return transfer ? applyShoppingTransfer(saved, transfer) : saved;
  });
  const [importing, setImporting] = useState(false),
    [storageFailed, setStorageFailed] = useState(false);
  useEffect(() => {
    setStorageFailed(!saveShoppingState(state));
  }, [state]);
  useEffect(() => {
    const transfer = readShoppingTransfer(location.state);
    if (transfer)
      setState((current) => applyShoppingTransfer(current, transfer));
  }, [location.key, location.state]);
  if (!data) return <Empty title="Preparando tu lista de compras…" />;
  const sources = state.sources.map((source) =>
    source.kind !== "manual"
      ? {
          ...source,
          items: source.items.map((item) =>
            item.resourcePerCandle
              ? {
                  ...item,
                  batchConfig:
                    data.models.find((m) => m.id === item.modelId)
                      ?.batchConfig ?? null,
                }
              : item,
          ),
        }
      : {
          ...source,
          items: source.items.map((item) => {
            const model = data.models.find((m) => m.id === item.modelId);
            return model
              ? {
                  ...productionItem(model, 1),
                  quantity: item.quantity,
                  materialUnits: Object.fromEntries(
                    data.materials.map((m) => [m.id, m.unit]),
                  ),
                }
              : item;
          }),
        },
  );
  const allItems = sources.flatMap((s) => s.items);
  const unitNotices: string[] = [];
  const onHand = Object.fromEntries(
    Object.entries(state.onHandByMaterialId).map(([id, value]) => {
      const current = data.materials.find((m) => m.id === id),
        old = state.onHandUnitsByMaterialId[id];
      if (current && old && old !== current.unit) {
        try {
          const converted = convertShoppingQuantity(
            value || "0",
            old,
            current.unit,
          ).toString();
          unitNotices.push(
            `${current.name}: Ya tengo se convirtió de ${old} a ${current.unit}.`,
          );
          return [id, converted];
        } catch {
          unitNotices.push(
            `${current.name}: cambió a una unidad incompatible; Ya tengo se toma como 0. Vuelve a capturarlo en ${current.unit}.`,
          );
          return [id, "0"];
        }
      }
      return [id, value];
    }),
  );
  let list: ReturnType<typeof calculateShoppingList> | null = null,
    error = "";
  try {
    list = calculateShoppingList(allItems, data.materials, {
      bufferPct: state.bufferPct,
      includeConsumables: state.includeConsumables,
      onHandByMaterialId: Object.fromEntries(
        Object.entries(onHand).map(([id, value]) => [
          id,
          value === "" ? "0" : value,
        ]),
      ),
    });
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const isChecked = (line: ShoppingLine) =>
    line.faltante_por_comprar.gt(0) &&
    state.checkedByMaterialId[line.material.id] === shoppingLineSignature(line);
  const required =
      list?.lines.filter((l) => l.faltante_por_comprar.gt(0)) ?? [],
    done = required.filter(isChecked).length;
  const warnings = [
    ...shoppingSourceNotices(sources, data.models, data.materials),
    ...unitNotices,
  ];
  const inactive = list?.lines.filter((l) => !l.material.isActive) ?? [];
  function addModel() {
    const manual = state.sources.find((s) => s.kind === "manual");
    const model =
      data!.models.find(
        (m) => m.isActive && !manual?.items.some((i) => i.modelId === m.id),
      ) ??
      data!.models.find((m) => !manual?.items.some((i) => i.modelId === m.id));
    if (!model) return;
    const item = {
      ...productionItem(model, 1),
      materialUnits: Object.fromEntries(
        data!.materials.map((m) => [m.id, m.unit]),
      ),
    };
    setState((current) => ({
      ...current,
      sources: manual
        ? current.sources.map((s) =>
            s.id === manual.id ? { ...s, items: [...s.items, item] } : s,
          )
        : [
            ...current.sources,
            {
              id: "manual",
              kind: "manual",
              label: "Producción adicional",
              items: [item],
              warnings: [],
            },
          ],
    }));
  }
  function updateItem(
    sourceId: string,
    index: number,
    patch: Partial<(typeof allItems)[number]>,
  ) {
    setState((current) => ({
      ...current,
      sources: current.sources.map((s) =>
        s.id === sourceId
          ? {
              ...s,
              items: s.items.map((item, i) =>
                i === index ? { ...item, ...patch } : item,
              ),
            }
          : s,
      ),
    }));
  }
  function importQuotes(quotes: Quote[]) {
    void action.run(async () => {
      const incoming = quotes.map((q) =>
        quoteShoppingSource(q, data!.models, data!.materials),
      );
      setState((current) => ({
        ...current,
        sources: [
          ...current.sources,
          ...incoming.filter(
            (s) => !current.sources.some((existing) => existing.id === s.id),
          ),
        ],
      }));
      setImporting(false);
    }, "Cotizaciones incorporadas a tu lista");
  }
  const valid = !!list && allItems.length > 0;
  return (
    <div className="page shopping-page">
      <div className="page-heading shopping-screen-only">
        <div>
          <p className="eyebrow">DEL PEDIDO A TU MESA DE TRABAJO</p>
          <h1>Tu lista de compras.</h1>
          <p>Reúne lo que necesitas y compra presentaciones completas.</p>
        </div>
        <Link
          className="button secondary icon-action"
          aria-label="Volver al cotizador"
          title="Volver al cotizador"
          to="/"
        >
          <ArrowLeft size={17} />
        </Link>
      </div>
      <div className="shopping-actions shopping-screen-only">
        <IconAction
          label="Copiar para WhatsApp"
          disabled={!valid || action.busy}
          onClick={() =>
            action.run(
              () =>
                navigator.clipboard.writeText(
                  shoppingText(list!, state.sources),
                ),
              "Lista copiada para WhatsApp",
            )
          }
        >
          <ClipboardCopy size={18} />
        </IconAction>
        <button disabled={!valid} onClick={() => window.print()}>
          <Printer size={17} />
          Imprimir / Guardar PDF
        </button>
      </div>
      <div className="shopping-screen-only">
        {action.feedback}
        {storageFailed && (
          <Alert>
            No se pudo guardar en este navegador. La lista funciona durante esta
            sesión; permite el almacenamiento para conservarla.
          </Alert>
        )}
      </div>
      <header className="shopping-print-heading">
        <h1>Velas artesanales — Lista de compras</h1>
        <p>Precios y presentaciones actuales de Lista Maestra · MXN</p>
        <p>
          {state.sources
            .filter((s) => s.kind !== "manual")
            .map((s) => s.label)
            .join(" · ")}
        </p>
        <ul>
          {list?.models.map((m) => (
            <li key={m.modelId}>
              {m.modelCode} · {m.modelName}: {m.quantity.toString()} velas
            </li>
          ))}
        </ul>
        <p>
          Colchón extra: {D(state.bufferPct).times(100).toString()}% ·
          Desembolso estimado:{" "}
          {list ? money(list.totals.total_desembolso_tienda) : "—"}
        </p>
      </header>
      <div className="shopping-grid">
        <section
          className="panel shopping-editor shopping-screen-only"
          aria-label="Qué vas a producir"
        >
          <div className="section-heading">
            <h2>Qué vas a producir</h2>
            <span className="badge">Editable</span>
          </div>
          <div className="shopping-sources">
            {state.sources
              .filter((s) => s.kind !== "manual")
              .map((source) => (
                <span className="shopping-source badge" key={source.id}>
                  {source.label}
                  <button
                    className="icon-button"
                    aria-label={"Quitar origen " + source.label}
                    onClick={() =>
                      setState((current) => ({
                        ...current,
                        sources: current.sources.filter(
                          (s) => s.id !== source.id,
                        ),
                      }))
                    }
                    title={"Quitar origen " + source.label}
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              ))}
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => setImporting(true)}>
              Importar cotizaciones
            </button>
            <button
              className="text-button"
              disabled={!allItems.length}
              onClick={() =>
                setState((current) => ({
                  ...emptyShoppingState(),
                  handledTransfers: current.handledTransfers,
                }))
              }
              title="Limpiar todo"
            >
              <Eraser size={18} aria-hidden="true" />
              Limpiar todo
            </button>
          </div>
          <div className="shopping-models">
            {sources.map((source) => (
              <div className="shopping-source-models" key={source.id}>
                <p className="shopping-source-label">{source.label}</p>
                {source.items.map((item, index) => (
                  <article
                    className="shopping-model"
                    key={item.modelId + "-" + index}
                  >
                    {source.kind === "manual" ? (
                      <Field label={"Modelo adicional " + (index + 1)}>
                        <select
                          value={item.modelId}
                          onChange={(e) => {
                            const model = data.models.find(
                              (m) => m.id === e.target.value,
                            )!;
                            updateItem(source.id, index, {
                              ...productionItem(model, Number(item.quantity)),
                              materialUnits: Object.fromEntries(
                                data.materials.map((m) => [m.id, m.unit]),
                              ),
                            });
                          }}
                        >
                          {data.models.map((m) => (
                            <option
                              key={m.id}
                              value={m.id}
                              disabled={source.items.some(
                                (i, k) => k !== index && i.modelId === m.id,
                              )}
                            >
                              {m.name}
                              {!m.isActive ? " · Archivado" : ""}
                            </option>
                          ))}
                        </select>
                      </Field>
                    ) : (
                      <div className="shopping-model-name">
                        <b>{item.modelName}</b>
                        <small>Receta conservada del origen</small>
                      </div>
                    )}
                    <div className="shopping-model-controls">
                      <Field
                        label={`Velas a fabricar · ${source.label} · ${item.modelCode}`}
                      >
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(source.id, index, {
                              quantity: e.target.value,
                            })
                          }
                        />
                      </Field>
                      <button
                        className="text-button"
                        aria-label={`Quitar ${item.modelName} de ${source.label}`}
                        onClick={() =>
                          setState((current) => ({
                            ...current,
                            sources: current.sources
                              .map((s) =>
                                s.id === source.id
                                  ? {
                                      ...s,
                                      items: s.items.filter(
                                        (_, i) => i !== index,
                                      ),
                                    }
                                  : s,
                              )
                              .filter((s) => s.items.length),
                          }))
                        }
                        title={`Quitar ${item.modelName} de ${source.label}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
          <IconAction
            label="Agregar modelo"
            disabled={
              !data.models.some(
                (m) =>
                  !state.sources
                    .find((s) => s.kind === "manual")
                    ?.items.some((i) => i.modelId === m.id),
              )
            }
            onClick={addModel}
          >
            <Plus size={18} />
          </IconAction>
          {!allItems.length && (
            <p className="shopping-hint">
              Agrega un modelo o importa cotizaciones. Puedes combinar pedidos
              con velas extra para stock o bazar.
            </p>
          )}
          <div className="shopping-options">
            <Field label="Colchón extra de material">
              <select
                value={state.bufferPct}
                onChange={(e) =>
                  setState((current) => ({
                    ...current,
                    bufferPct: e.target.value as ShoppingState["bufferPct"],
                  }))
                }
              >
                <option value="0">Sin colchón (0%)</option>
                <option value="0.05">+5%</option>
                <option value="0.1">+10%</option>
              </select>
            </Field>
            <label className="checkbox">
              <input
                type="checkbox"
                role="switch"
                checked={state.includeConsumables}
                onChange={(e) =>
                  setState((current) => ({
                    ...current,
                    includeConsumables: e.target.checked,
                  }))
                }
              />
              Incluir consumibles y merma en la lista
            </label>
            <p className="shopping-hint">
              Se guarda sólo en este navegador. No modifica cotizaciones ni
              lleva inventario compartido.
            </p>
          </div>
        </section>
        <div className="shopping-results">
          <div className="shopping-screen-only">
            <article className="hero-price shopping-hero">
              <div>
                <span>DESEMBOLSO ESTIMADO EN TIENDA</span>
                <strong>
                  {list ? money(list.totals.total_desembolso_tienda) : "—"}{" "}
                  <small>MXN</small>
                </strong>
                <p>
                  Costo proporcional consumido:{" "}
                  {list ? money(list.totals.total_costo_proporcional) : "—"} ·{" "}
                  {list?.totals.total_paquetes.toString() ?? "—"} paquetes en
                  total
                </p>
                <div className="price-divider" />
                <p>
                  Total a producir: {list?.totals.total_velas.toString() ?? "—"}{" "}
                  velas · {list?.totals.total_modelos_distintos ?? "—"} modelos
                </p>
              </div>
              <ShoppingBag className="hero-flame" size={100} />
            </article>
            <div className="kpi-grid shopping-kpis">
              <Kpi
                label="Insumos por comprar"
                value={`${required.length - done} de ${list?.lines.length ?? 0}`}
                detail={`${required.length} con faltante · ${done} tachados`}
              />
              <Kpi
                label="Paquetes a comprar"
                value={list?.totals.total_paquetes.toString() ?? "—"}
              />
              <Kpi
                label="Tiempo activo estimado"
                value={
                  list
                    ? shoppingDuration(list.production.minutos_activos_totales)
                    : "—"
                }
                detail={`${list?.production.lotes_estimados?.toString() ?? "Lotes no disponibles"}${list?.production.lotes_estimados ? " lotes" : ""} · Reposo 24 h sin costo`}
              />
              <article className="kpi">
                <span>Progreso de compra</span>
                <strong>
                  {done} / {required.length} tachados
                </strong>
                <progress
                  aria-label="Progreso de compra"
                  max={required.length || 1}
                  value={done}
                />
              </article>
            </div>
            {error && <Alert error>{error}</Alert>}
            {warnings.length > 0 && (
              <details className="shopping-notices">
                <summary>
                  Notas sobre las recetas importadas ({warnings.length})
                </summary>
                <ul>
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
            {inactive.length > 0 && (
              <Alert>
                Hay insumos inactivos en la receta guardada:{" "}
                {inactive.map((l) => l.material.name).join(", ")}. Se usa su
                última compra del catálogo; confirma disponibilidad y precio.
              </Alert>
            )}
            {list?.models.some((m) => m.variants > 1) && (
              <Alert>
                Un modelo tiene varias versiones de receta o lote. Las piezas se
                suman por modelo y cada versión conserva sus dosis; los lotes se
                estiman por versión.
              </Alert>
            )}
          </div>
          {list && valid ? (
            <section
              className="panel shopping-list-panel"
              aria-label="Lista consolidada de insumos"
            >
              <h2>Insumos por comprar</h2>
              <p className="shopping-hint">
                Cantidades en su unidad original. Precios y presentaciones
                actuales de Lista Maestra. Marcar el carrito no cambia los
                importes; al cambiar cantidades o existencias se revisa la
                marca.
              </p>
              {[
                "Insumos directos",
                "Empaque",
                ...(state.includeConsumables ? ["Costos indirectos"] : []),
              ].map((category) => (
                <ShoppingMaterialTable
                  key={category}
                  title={
                    category === "Costos indirectos"
                      ? "Consumibles y merma · sección opcional"
                      : category
                  }
                  lines={list!.lines.filter(
                    (l) => l.material.category === category,
                  )}
                  onHand={onHand}
                  checked={isChecked}
                  onStock={(id, value) =>
                    setState((current) => ({
                      ...current,
                      onHandByMaterialId: {
                        ...current.onHandByMaterialId,
                        [id]: value,
                      },
                      onHandUnitsByMaterialId: {
                        ...current.onHandUnitsByMaterialId,
                        [id]: data.materials.find((m) => m.id === id)!.unit,
                      },
                    }))
                  }
                  onCheck={(line, value) =>
                    setState((current) => ({
                      ...current,
                      checkedByMaterialId: {
                        ...current.checkedByMaterialId,
                        [line.material.id]: value
                          ? shoppingLineSignature(line)
                          : "",
                      },
                    }))
                  }
                />
              ))}
              <p className="shopping-hint shopping-screen-only">
                Los costos proporcionales indican lo consumido, no el dinero
                necesario para comprar paquetes. El colchón afecta compras; no
                modifica recetas, precios de venta ni tiempos.
              </p>
            </section>
          ) : (
            !error && (
              <div className="shopping-screen-only">
                <Empty title="Prepara tu primera lista">
                  <p>
                    Los insumos aparecerán cuando elijas qué vas a producir.
                  </p>
                </Empty>
              </div>
            )
          )}
          {list && valid && (
            <details className="panel shopping-production shopping-screen-only">
              <summary>
                Plan de producción (Costos indirectos no comprables)
              </summary>
              <div className="shopping-production-resources">
                <div>
                  <Clock size={18} />
                  <b>Mano de obra directa</b>
                  <p>
                    {shoppingDuration(list.production.minutos_activos_totales)}{" "}
                    ·{" "}
                    {shoppingQuantity(list.production.minutos_activos_totales)}{" "}
                    min · {money(list.production.costo_mano_obra)}
                  </p>
                </div>
                <div>
                  <Zap size={18} />
                  <b>Energía eléctrica / gas</b>
                  <p>
                    {shoppingQuantity(list.production.energia_total_kwh)} kWh ·{" "}
                    {money(list.production.costo_energia)}
                  </p>
                </div>
              </div>
              <p>
                Consumibles y merma consumidos:{" "}
                {money(list.production.costo_consumibles)} · Costo indirecto
                estimado: {money(list.production.costo_indirecto_estimado)}
              </p>
              <h3>Lotes sugeridos</h3>
              <ul>
                {list.models.map((m) => (
                  <li key={m.modelId}>
                    {m.modelCode}: {m.quantity.toString()} velas ·{" "}
                    {m.lotes_estimados?.toString() ?? "No disponible"}
                    {m.lotes_estimados ? " lotes" : ""}
                  </li>
                ))}
              </ul>
              <small>
                Trabajo y energía se prorratean por vela, sin cobrar lotes
                completos ni aplicar colchón. Reposo/curado: 24 h pasivas, costo
                $0. El tiempo se redondea hacia arriba sólo para mostrar horas y
                minutos.
              </small>
            </details>
          )}
        </div>
      </div>
      {importing && (
        <QuoteImportModal
          error={action.error}
          existingIds={state.sources
            .filter((s) => s.kind === "quote")
            .map((s) => s.id.slice(6))}
          onImport={importQuotes}
          onClose={() => setImporting(false)}
        />
      )}
    </div>
  );
}
