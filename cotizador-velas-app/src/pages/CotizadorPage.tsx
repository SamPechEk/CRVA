import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileSearch,
  Flame,
  MessageCircle,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClientPreview } from "../components/common/ClientPreviewModal";
import { IconAction } from "../components/common/IconAction";
import {
  Alert,
  Empty,
  Field,
  Kpi,
  NumberInput,
  Table,
  useAction,
} from "../components/common/UI";
import { calculateSaleModel } from "../domain/finalPrice";
import { D, effectiveTiers, money, pct, sum } from "../domain/formulas";
import type { Quote } from "../domain/types";
import { useCatalogData } from "../hooks/useCatalogData";
import { useClients } from "../hooks/useClients";
import { useWorkspace } from "../hooks/useWorkspace";
import { services } from "../services/container";
import { draftOrderQuote } from "../services/quoteService";
import {
  draftShoppingSource,
  prepareShoppingTransfer,
  readQuoteDraft,
  saveQuoteDraft,
} from "../services/shoppingService";
import { whatsappUrl } from "../services/whatsappService";
export default function CotizadorPage() {
  const navigate = useNavigate();
  const restored = useMemo(() => readQuoteDraft(), []);
  const { data } = useCatalogData(),
    { data: clients = [] } = useClients(),
    w = useWorkspace(),
    a = useAction(),
    cache = useQueryClient();
  const itemsRef = useRef<HTMLDivElement>(null);
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(0);
  const [inspectedItemIndex, setInspectedItemIndex] = useState(0);
  const [rows, setRows] = useState(
      () =>
        restored?.rows ?? [
          {
            key: crypto.randomUUID(),
            modelId:
              data!.models.find((m) => m.isActive && m.id === w.modelId)?.id ??
              data!.models.find((m) => m.isActive)?.id ??
              "",
            quantity: 1,
          },
        ],
    ),
    [clientId, setClientId] = useState(restored?.clientId ?? ""),
    [notes, setNotes] = useState(
      restored?.notes ?? data?.settings?.quoteDefaultNotes ?? "",
    ),
    [hide, setHide] = useState(true),
    [preview, setPreview] = useState(false),
    [saved, setSaved] = useState<{ signature: string; quote: Quote } | null>(
      restored?.saved ?? null,
    );
  useLayoutEffect(() => {
    if (restored) {
      w.setMargin(restored.margin);
      w.setIva(restored.iva);
    }
  }, []);
  useEffect(() => {
    saveQuoteDraft({
      version: 1,
      rows,
      clientId,
      notes,
      margin: w.margin,
      iva: w.iva,
      saved,
    });
  }, [rows, clientId, notes, w.margin, w.iva, saved]);
  const models = data!.models.filter((m) => m.isActive),
    selectedModels = rows.map((row) =>
      models.find((m) => m.id === row.modelId),
    ),
    inspectionIndex = activeItemIndex ?? inspectedItemIndex,
    model = selectedModels[inspectionIndex],
    quantity = rows.reduce((total, row) => total + row.quantity, 0);
  const valid =
    rows.length > 0 &&
    selectedModels.every(Boolean) &&
    new Set(rows.map((row) => row.modelId)).size === rows.length &&
    rows.every(
      (row) => Number.isSafeInteger(row.quantity) && row.quantity > 0,
    ) &&
    Number.isSafeInteger(quantity);
  const calculations = useMemo(
    () =>
      selectedModels.map((selected, index) =>
        selected
          ? calculateSaleModel(
              selected,
              data!.materials,
              data!.settings!,
              w.margin,
              w.iva,
              Number.isSafeInteger(rows[index].quantity) &&
                rows[index].quantity > 0
                ? rows[index].quantity
                : 1,
            )
          : null,
      ),
    [selectedModels, rows, data, w.margin, w.iva],
  );
  const q = calculations[inspectionIndex];
  const totals = useMemo(() => {
    if (!valid) return null;
    const values = calculations.map((value) => value!);
    const investment = sum(values.map((value) => value.orderCost));
    const profit = sum(values.map((value) => value.orderProfit));
    const uniqueMaterials = new Map(
      values
        .flatMap((value) => value.lines)
        .filter((line) => D(line.quantityPerCandle).gt(0))
        .map((line) => [line.materialId, line]),
    );
    return {
      investment,
      profit,
      subtotal: sum(values.map((value) => value.subtotal)),
      tax: sum(values.map((value) => value.iva)),
      total: sum(values.map((value) => value.total)),
      markup: investment.gt(0) ? profit.div(investment) : D(0),
      activeCount: uniqueMaterials.size,
      initialInvestment: sum(
        [...uniqueMaterials.values()].map((line) => line.totalPrice),
      ),
    };
  }, [calculations, valid]);
  useEffect(() => {
    const container = itemsRef.current;
    if (!container || rows.length <= 3 || activeItemIndex === null) return;
    const item = container.children[activeItemIndex] as HTMLElement | undefined;
    const first = container.firstElementChild as HTMLElement | null;
    if (item && first)
      container.scrollTo?.({ top: item.offsetTop - first.offsetTop });
  }, [activeItemIndex, rows.length]);
  function inspectItem(index: number) {
    setActiveItemIndex(index);
    setInspectedItemIndex(index);
    if (selectedModels[index]) w.setModelId(selectedModels[index]!.id);
  }
  function removeItem(index: number) {
    if (rows.length === 1) return;
    const nextIndex = (current: number) =>
      current > index
        ? current - 1
        : current === index
          ? Math.min(index, rows.length - 2)
          : current;
    setRows((current) => current.filter((_, i) => i !== index));
    setActiveItemIndex((current) =>
      current === null ? null : nextIndex(current),
    );
    setInspectedItemIndex(nextIndex);
  }
  const draft = useMemo(
    () =>
      valid
        ? draftOrderQuote(
            rows.map((row, index) => ({
              model: selectedModels[index]!,
              quantity: row.quantity,
            })),
            data!.materials,
            data!.settings!,
            w.margin,
            w.iva,
            clients.find((c) => c.id === clientId) ?? null,
            notes,
            "",
            effectiveTiers(
              data!.pricingTiers,
              data!.settings!.defaultMarginPct,
            ).find((t) => D(t.marginPct).eq(w.margin))?.name ?? "Personalizada",
          )
        : null,
    [
      rows,
      selectedModels,
      valid,
      data,
      w.margin,
      w.iva,
      clientId,
      notes,
      clients,
    ],
  );
  if (!models.length) return <Empty title="Agrega un modelo para cotizar" />;
  const signature = draft
      ? JSON.stringify({
          ...draft,
          id: "",
          createdAt: "",
          updatedAt: "",
          items: draft.items.map((i) => ({ ...i, id: "", quoteId: "" })),
        })
      : "",
    quote = saved?.signature === signature ? saved.quote : draft;
  const tier = effectiveTiers(
    data!.pricingTiers,
    data!.settings!.defaultMarginPct,
  ).find(
    (t) => quantity >= t.minQty && (t.maxQty === null || quantity <= t.maxQty),
  );
  return (
    <div className="page quote-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">DE TU TALLER A TUS CLIENTES</p>
          <h1>Cada vela, bien cotizada.</h1>
          <p>Conoce lo que inviertes y el valor de tu trabajo.</p>
        </div>
        <button
          className="secondary"
          onClick={() => setPreview(true)}
          disabled={!valid}
          title="Vista cliente"
        >
          <FileSearch size={18} aria-hidden="true" />
          Vista cliente
        </button>
      </div>
      <div className="quote-grid">
        <section className="panel configuration">
          <div className="section-heading">
            <h2>Prepara tu cotización</h2>
            <span className="badge">Editable</span>
          </div>
          <div
            className={
              "quote-items" + (rows.length > 3 ? " quote-items-scroll" : "")
            }
            ref={itemsRef}
            aria-label="Modelos del pedido"
          >
            {rows.map((row, index) => {
              const selected = selectedModels[index];
              const itemCalculation = calculations[index];
              const expanded = activeItemIndex === index;
              return (
                <article
                  className={"quote-item" + (expanded ? " expanded" : "")}
                  key={row.key}
                >
                  <div className="quote-item-header">
                    <button
                      className="quote-item-toggle"
                      aria-label={
                        (expanded ? "Contraer modelo " : "Expandir modelo ") +
                        (index + 1)
                      }
                      aria-expanded={expanded}
                      aria-controls={"quote-item-" + row.key}
                      onClick={() =>
                        expanded ? setActiveItemIndex(null) : inspectItem(index)
                      }
                      title={
                        (expanded ? "Contraer modelo " : "Expandir modelo ") +
                        (index + 1)
                      }
                    >
                      <span className="quote-item-name">
                        {selected?.name ?? "Modelo no disponible"}
                      </span>
                      <small>
                        {Number.isSafeInteger(row.quantity) && row.quantity > 0
                          ? row.quantity
                          : "—"}{" "}
                        pzas ·{" "}
                        {itemCalculation &&
                        Number.isSafeInteger(row.quantity) &&
                        row.quantity > 0
                          ? money(itemCalculation.subtotal)
                          : "—"}{" "}
                        sin IVA
                      </small>
                      {expanded ? (
                        <ChevronUp size={17} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={17} aria-hidden="true" />
                      )}
                    </button>
                    {!expanded && (
                      <button
                        className="text-button quote-item-remove"
                        disabled={rows.length === 1}
                        aria-label={"Quitar modelo " + (index + 1)}
                        onClick={() => removeItem(index)}
                        title="Quitar modelo"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {expanded && (
                    <div
                      id={"quote-item-" + row.key}
                      className="quote-item-body"
                      role="region"
                      aria-label={"Editar modelo " + (index + 1)}
                    >
                      <Field label={"Modelo de vela " + (index + 1)}>
                        <select
                          value={row.modelId}
                          onChange={(e) => {
                            const modelId = e.target.value;
                            setRows((current) =>
                              current.map((r) =>
                                r.key === row.key ? { ...r, modelId } : r,
                              ),
                            );
                            w.setModelId(modelId);
                          }}
                        >
                          {!selected && (
                            <option value={row.modelId}>
                              Modelo no disponible
                            </option>
                          )}
                          {models.map((m) => (
                            <option
                              key={m.id}
                              value={m.id}
                              disabled={rows.some(
                                (r) => r.key !== row.key && r.modelId === m.id,
                              )}
                            >
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      {selected && (
                        <div className="model-caption">
                          <div className="model-art">
                            {selected.imageUrl ? (
                              <img
                                src={services.media.getOptimizedUrl(
                                  selected.imageUrl,
                                )}
                                alt={selected.name}
                              />
                            ) : (
                              <Flame size={28} />
                            )}
                          </div>
                          <div>
                            <b>{selected.code}</b>
                            <small>{selected.presentation}</small>
                          </div>
                        </div>
                      )}
                      <Field label={"Cantidad del modelo " + (index + 1)}>
                        <NumberInput
                          step="1"
                          min="1"
                          value={Number.isNaN(row.quantity) ? "" : row.quantity}
                          onChange={(e) => {
                            const quantity = e.target.valueAsNumber;
                            setRows((current) =>
                              current.map((r) =>
                                r.key === row.key ? { ...r, quantity } : r,
                              ),
                            );
                          }}
                        />
                      </Field>
                      <div className="quote-item-prices">
                        <span>
                          Unitario sin IVA{" "}
                          <b>
                            {itemCalculation
                              ? money(itemCalculation.price)
                              : "—"}
                          </b>
                        </span>
                        <span>
                          Importe sin IVA{" "}
                          <b>
                            {itemCalculation &&
                            Number.isSafeInteger(row.quantity) &&
                            row.quantity > 0
                              ? money(itemCalculation.subtotal)
                              : "—"}
                          </b>
                        </span>
                      </div>
                      <IconAction
                        label={"Quitar modelo " + (index + 1)}
                        disabled={rows.length === 1}
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 size={18} />
                      </IconAction>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <IconAction
            label="Agregar modelo"
            disabled={rows.length >= models.length}
            onClick={() => {
              const next = models.find(
                (m) => !rows.some((row) => row.modelId === m.id),
              );
              if (next) {
                setActiveItemIndex(rows.length);
                setInspectedItemIndex(rows.length);
                w.setModelId(next.id);
                setRows((current) => [
                  ...current,
                  { key: crypto.randomUUID(), modelId: next.id, quantity: 1 },
                ]);
              }
            }}
          >
            <Plus size={18} />
          </IconAction>
          <p className="quote-order-count">
            {valid ? quantity : "—"} piezas en el pedido · {rows.length}{" "}
            {rows.length === 1 ? "modelo" : "modelos"}
          </p>
          <div className="fields two">
            <Field label="Margen bruto">
              <select
                value={w.margin}
                onChange={(e) => w.setMargin(e.target.value)}
              >
                {Array.from({ length: 13 }, (_, i) =>
                  D(10 + i * 5)
                    .div(100)
                    .toString(),
                )
                  .concat(["0.25", "0.2", "0.15"])
                  .filter((v, i, ar) => ar.indexOf(v) === i)
                  .map((v) => (
                    <option key={v} value={v}>
                      {pct(v)}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="IVA">
              <select value={w.iva} onChange={(e) => w.setIva(e.target.value)}>
                {["0", "0.08", "0.16"].map((v) => (
                  <option key={v} value={v}>
                    {pct(v)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Cliente (opcional)">
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              >
                <option value="">Sin cliente asignado</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {!valid && (
            <Alert error>
              Selecciona modelos disponibles y cantidades enteras mayores a
              cero.
            </Alert>
          )}
          {tier && !D(tier.marginPct).eq(w.margin) && valid && (
            <Alert>
              Este pedido corresponde a {tier.name} ({pct(tier.marginPct)}).
              <button
                className="text-button"
                onClick={() => w.setMargin(tier.marginPct)}
              >
                Aplicar tarifa {tier.name}
              </button>
            </Alert>
          )}
          {selectedModels.some((model) => model?.priceIsCustom) && (
            <Alert>
              El precio final de cada modelo es sin IVA; el impuesto se suma
              encima sólo si seleccionas una tasa mayor que 0%. El margen
              seleccionado se aplica a los automáticos; los KPI muestran el
              margen efectivo de venta.
            </Alert>
          )}
          <Field label="Notas para el cliente">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalles de tu propuesta…"
            />
          </Field>
        </section>
        <div className="quote-results">
          <article className="hero-price" aria-label="Resumen del pedido">
            <div>
              <span>
                {rows.length === 1
                  ? "PRECIO FINAL POR VELA"
                  : "TOTAL DEL PEDIDO"}
              </span>
              <strong>
                {rows.length === 1
                  ? q
                    ? money(q.final)
                    : "—"
                  : totals
                    ? money(totals.total)
                    : "—"}{" "}
                <small>MXN</small>
              </strong>
              <p>
                {rows.length === 1
                  ? q
                    ? money(q.price)
                    : "—"
                  : totals
                    ? money(totals.subtotal)
                    : "—"}{" "}
                sin IVA · {pct(w.iva)} de IVA
              </p>
            </div>
            <div className="price-divider" />
            <div className="order-total">
              <span>
                {rows.length === 1 ? "TOTAL DEL PEDIDO · " : ""}
                {valid ? quantity : "—"} PZAS
                {rows.length > 1 ? " · " + rows.length + " MODELOS" : ""}
              </span>
              {rows.length === 1 ? (
                <b>{totals ? money(totals.total) : "—"}</b>
              ) : (
                <b className="active-unit-price">
                  {model?.code ?? "—"}: {q ? money(q.final) : "—"} / vela
                </b>
              )}
            </div>
            <Flame className="hero-flame" size={160} />
          </article>
          {rows.length > 1 && (
            <p className="quote-kpi-context">
              Detalle unitario: {model?.code ?? "—"} · Totales: pedido completo
            </p>
          )}
          <div
            className="kpi-grid quote-kpis"
            role="group"
            aria-label="Indicadores de la cotización"
          >
            <Kpi
              label="Costo por vela"
              value={q ? money(q.cost) : "—"}
              detail="Materiales + empaque + trabajo"
              badge={rows.length > 1 ? model?.code : undefined}
            />
            <Kpi
              label="Utilidad por vela"
              value={q ? money(q.profit) : "—"}
              detail={"Margen efectivo de " + (q ? pct(q.actualMargin) : "—")}
            />
            <Kpi label="Precio sin IVA" value={q ? money(q.price) : "—"} />
            <Kpi label="IVA por vela" value={q ? money(q.tax) : "—"} />
            <Kpi
              label="Inversión del pedido"
              value={totals ? money(totals.investment) : "—"}
            />
            <Kpi
              label="Utilidad del pedido"
              value={totals ? money(totals.profit) : "—"}
            />
            <Kpi
              label="Subtotal del pedido"
              value={totals ? money(totals.subtotal) : "—"}
            />
            <Kpi
              label="IVA del pedido"
              value={totals ? money(totals.tax) : "—"}
            />
            <Kpi
              label="Recargo sobre costo"
              value={totals ? pct(totals.markup) : "—"}
            />
            <Kpi
              label="Insumos activos"
              value={totals ? totals.activeCount : "—"}
              detail={
                "Desembolso inicial " +
                (totals ? money(totals.initialInvestment) : "—")
              }
            />
          </div>
        </div>
      </div>
      {a.feedback}
      <div className="action-bar">
        <span>
          <b>{quote?.folio ?? "SIN GUARDAR"}</b>
          <small>
            {!quote || quote.folio === "SIN GUARDAR"
              ? "Guarda para asignar un folio"
              : "Snapshot guardado en historial"}
          </small>
        </span>
        <div className="actions">
          <button
            className="secondary"
            disabled={!valid || a.busy}
            onClick={() =>
              a.run(
                async () =>
                  (await import("../services/pdfService")).downloadPdf(quote!),
                "PDF descargado",
              )
            }
          >
            <Download size={17} />
            PDF
          </button>
          <a
            className={"button secondary " + (!valid ? "disabled" : "")}
            aria-disabled={!valid}
            href={quote ? whatsappUrl(quote) : undefined}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={17} />
            WhatsApp
          </a>
          <button
            className="secondary"
            disabled={!valid}
            onClick={() => {
              const transfer = prepareShoppingTransfer([
                draftShoppingSource(
                  rows.map((row, index) => ({
                    model: selectedModels[index]!,
                    quantity: row.quantity,
                  })),
                  data!.materials,
                ),
              ]);
              navigate("/compras", { state: transfer });
            }}
          >
            <ShoppingBag size={17} />
            Insumos a comprar
          </button>
          <button
            disabled={!valid || a.busy || quote?.folio !== "SIN GUARDAR"}
            onClick={() =>
              a.run(async () => {
                if (!draft) return;
                const auth = services.demo
                  ? ""
                  : await new Promise<string>((resolve) => {
                      let done = false;
                      const stop = services.auth!.observe((u) => {
                        if (u && !done) {
                          done = true;
                          resolve(u.email);
                          queueMicrotask(() => stop());
                        }
                      });
                    });
                const result = await services.repos!.quotes.create({
                  ...draft,
                  createdByEmail: auth,
                });
                setSaved({ signature, quote: result });
                await cache.invalidateQueries({ queryKey: ["quotes"] });
              }, "Cotización guardada")
            }
          >
            <Save size={17} />
            {a.busy ? "Guardando…" : "Guardar cotización"}
          </button>
        </div>
      </div>
      {model && q && (
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Desglose por modelo</h2>
              <p>Desglose interno · no se comparte con el cliente</p>
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={hide}
                onChange={(e) => setHide(e.target.checked)}
              />
              Ocultar insumos en 0
            </label>
          </div>
          <Field label="Modelo del desglose">
            <select
              value={model.id}
              onChange={(e) =>
                inspectItem(
                  rows.findIndex((row) => row.modelId === e.target.value),
                )
              }
            >
              {selectedModels
                .filter((m) => m !== undefined)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </Field>
          <Table
            heads={[
              "Insumo",
              "Categoría",
              "Unidad",
              "Compra",
              "Precio paquete",
              "Por vela",
              "Unitario",
              "Costo por vela",
              "Utilidad calculada (receta)",
            ]}
          >
            {q.lines
              .filter((l) => !hide || D(l.quantityPerCandle).gt(0))
              .map((l) => (
                <tr
                  key={l.materialId}
                  className={D(l.quantityPerCandle).eq(0) ? "muted-row" : ""}
                >
                  <td>{l.name}</td>
                  <td>
                    <span className="category">{l.category}</span>
                  </td>
                  <td>{l.unit}</td>
                  <td>{l.quantityPurchased}</td>
                  <td>{money(l.totalPrice)}</td>
                  <td>
                    {D(l.quantityPerCandle).toDecimalPlaces(6).toString()}
                  </td>
                  <td>${D(l.unitCost).toFixed(4)}</td>
                  <td>
                    <span
                      className={
                        "cost-level " +
                        (D(l.cost).gte(5)
                          ? "high"
                          : D(l.cost).gte(1)
                            ? "medium"
                            : "low")
                      }
                    >
                      {money(l.cost)}
                    </span>
                  </td>
                  <td>{money(l.profit)}</td>
                </tr>
              ))}
            <tr className="total-row">
              <td>TOTAL POR VELA</td>
              <td colSpan={5}>{q.activeCount} insumos activos</td>
              <td />
              <td>{money(q.cost)}</td>
              <td>{money(q.profit)}</td>
            </tr>
          </Table>
        </section>
      )}
      {preview && quote && (
        <ClientPreview quote={quote} onClose={() => setPreview(false)} />
      )}
    </div>
  );
}
