import { calculateSaleModel } from "../domain/finalPrice";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Copy, RefreshCw, ExternalLink } from "lucide-react";
import { CandleMedia } from "../components/common/CandleMedia";
import { useCatalogData, useRefresh } from "../hooks/useCatalogData";
import {
  calculateModel,
  batch,
  suggestedDose,
  D,
  money,
  pct,
  sum,
  controlled,
} from "../domain/formulas";
import { modelSchema } from "../domain/validations";
import { publicPublicationIssues } from "../domain/publicCatalogProjection";
import type { CandleModel, Material, Settings } from "../domain/types";
import { services } from "../services/container";
import {
  Field,
  NumberInput,
  Table,
  Modal,
  ImageUploader,
  Alert,
  useAction,
} from "../components/common/UI";
export default function CatalogoPage() {
  const cache = useQueryClient();
  const publication = useQuery({
    queryKey: ["public-catalog-status"],
    queryFn: () => services.repos!.publicCatalog.status(),
    enabled: !!services.repos?.publicCatalog,
    staleTime: 300000,
  });
  const { data } = useCatalogData(),
    refresh = useRefresh(),
    a = useAction();
  const [edit, setEdit] = useState<CandleModel | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const models = data!.models.filter((m) => m.isActive),
    s = data!.settings!;
  function create() {
    const id = crypto.randomUUID();
    setEdit({
      id,
      code: "",
      name: "",
      presentation: "",
      batchConfig: {
        candlesPerBatch: 1,
        meltPourMinutesBatch: "0",
        unmoldPackMinutesBatch: "0",
        curingHoursPassive: "24",
        energyKwhBatch: "0",
      },
      recipeItems: [],
      salesMixPct: "0",
      imageUrl: null,
      imagePublicId: null,
      isActive: true,
      isReferenceTemplate: false,
      publicCatalogVisible: false,
      publicDescription: "",
      publicSortOrder: 0,
    });
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PIEZAS CON IDENTIDAD</p>
          <h1>Tu catálogo de velas.</h1>
          <p>Recetas, lotes y presentaciones en un solo lugar.</p>
        </div>
        <button onClick={create}>
          <Plus size={18} />
          Nuevo modelo
        </button>
      </div>
      {a.feedback}
      <section
        className="panel public-catalog-toolbar"
        aria-label="Publicación del catálogo"
      >
        <div className="section-heading">
          <div>
            <h2>Catálogo público</h2>
            <p>
              Última actualización:{" "}
              {publication.data?.updatedAt
                ? new Date(publication.data.updatedAt).toLocaleString("es-MX")
                : "Sin publicación registrada"}
            </p>
          </div>
          <a
            className="button secondary"
            href="/catalogo"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} />
            Ver catálogo público
          </a>
        </div>
        <p>
          Si cambias insumos, lotes, margen o IVA inicial, actualiza los precios
          públicos. Sólo se publican los modelos que marques como visibles.
        </p>
        {publication.error && <Alert error>{publication.error.message}</Alert>}
        <button
          className="secondary"
          disabled={a.busy}
          onClick={() =>
            a.run(async () => {
              const result = await services.repos!.publicCatalog.publishAll();
              setSkipped(result.skipped ?? []);
              await cache.invalidateQueries({
                queryKey: ["public-catalog-status"],
              });
              await cache.invalidateQueries({ queryKey: ["public-catalog"] });
              return result;
            }, "Catálogo público actualizado")
          }
        >
          <RefreshCw size={17} />
          Actualizar catálogo público
        </button>
        {skipped.length > 0 && (
          <Alert error>
            Se retiraron o no se publicaron estos modelos hasta completar sus
            datos:
            <ul>
              {skipped.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </Alert>
        )}
      </section>
      <div className="model-cards">
        {models.map((m) => {
          const publicationIssues = publicPublicationIssues(
            m,
            data!.materials,
            s,
          );
          const c = calculateSaleModel(m, data!.materials, s);
          return (
            <article key={m.id} className="model-card">
              <CandleMedia
                src={
                  m.imageUrl ? services.media.getOptimizedUrl(m.imageUrl) : null
                }
                name={m.name}
                code={m.code}
              />
              <div className="model-card-body">
                {m.isReferenceTemplate && (
                  <span className="badge reference">Referencia editable</span>
                )}
                <h2>{m.name.replace(m.code + " ", "")}</h2>
                <p>{m.presentation}</p>
                <div className="model-prices" style={{ flexWrap: "wrap" }}>
                  <span>
                    Costo <b>{money(c.cost)}</b>
                  </span>
                  <span>
                    Precio calculado <b>{money(c.calculatedPrice)}</b>
                  </span>
                  <span>
                    Precio final <b>{money(c.final)}</b>
                  </span>
                </div>
                <span className="badge">
                  {c.priceIsCustom ? "Personalizado" : "Automático"}
                </span>
                {c.priceIsCustom && <small>{priceComparison(c)}</small>}
                <div className="actions">
                  <button
                    className="secondary"
                    onClick={() => setEdit(structuredClone(m))}
                  >
                    Editar receta
                  </button>
                  <button
                    className="icon-button"
                    aria-label={"Duplicar " + m.name}
                    onClick={() => {
                      const id = crypto.randomUUID();
                      setEdit({
                        ...structuredClone(m),
                        id,
                        code: "",
                        name: m.name + " (copia)",
                        salesMixPct: "0",
                        publicCatalogVisible: false,
                        recipeItems: m.recipeItems.map((r) => ({
                          ...r,
                          modelId: id,
                        })),
                      });
                    }}
                  >
                    <Copy size={18} />
                  </button>
                  <button
                    className="text-button danger"
                    disabled={a.busy}
                    onClick={() => {
                      if (
                        confirm(
                          "¿Desactivar " +
                            m.name +
                            "? Revisa después la mezcla de ventas.",
                        )
                      )
                        void a.run(async () => {
                          await services.repos!.models.deactivate(m.id);
                          await refresh();
                          await cache.invalidateQueries({
                            queryKey: ["public-catalog-status"],
                          });
                          await cache.invalidateQueries({
                            queryKey: ["public-catalog"],
                          });
                        });
                    }}
                  >
                    Desactivar
                  </button>
                </div>
                <div className="public-publication">
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label={"Visible en catálogo público · " + m.name}
                      checked={!!m.publicCatalogVisible}
                      disabled={
                        a.busy ||
                        (!m.publicCatalogVisible &&
                          publicationIssues.length > 0)
                      }
                      onChange={(event) => {
                        const publicCatalogVisible = event.target.checked;
                        void a.run(
                          async () => {
                            await services.repos!.models.save({
                              ...m,
                              publicCatalogVisible,
                            });
                            await refresh();
                            await cache.invalidateQueries({
                              queryKey: ["public-catalog-status"],
                            });
                            await cache.invalidateQueries({
                              queryKey: ["public-catalog"],
                            });
                          },
                          publicCatalogVisible
                            ? "Modelo publicado"
                            : "Modelo oculto en el catálogo público",
                        );
                      }}
                    />
                    Visible en catálogo público
                  </label>
                  {publicationIssues.length > 0 && (
                    <small>
                      Para publicar: {publicationIssues.join(". ")}.
                    </small>
                  )}
                  <small>
                    Orden: {m.publicSortOrder ?? 0}. Descripción, orden y foto
                    en Editar receta → Datos y foto.
                  </small>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <section className="panel">
        <h2>Comparativa del catálogo</h2>
        <Table
          heads={[
            "Modelo",
            "Cera (g)",
            "Directos",
            "Empaque",
            "Indirectos",
            "Costo",
            "Precio final",
          ]}
        >
          {models.map((m) => {
            const c = calculateSaleModel(m, data!.materials, s);
            return (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{c.wax.toString()}</td>
                {Object.values(c.categories).map((v, i) => (
                  <td key={i}>{money(v)}</td>
                ))}
                <td>{money(c.cost)}</td>
                <td>{money(c.final)}</td>
              </tr>
            );
          })}
          {models.length > 0 && (
            <tr className="total-row">
              <td>Promedio</td>
              {[
                "wax",
                "Insumos directos",
                "Empaque",
                "Costos indirectos",
                "cost",
                "final",
              ].map((k) => (
                <td key={k}>
                  {k === "wax"
                    ? sum(
                        models.map(
                          (m) =>
                            calculateModel(
                              m,
                              data!.materials,
                              s.defaultMarginPct,
                              s.defaultIvaPct,
                            ).wax,
                        ),
                      )
                        .div(models.length)
                        .toFixed(2)
                    : money(
                        sum(
                          models.map((m) => {
                            const c = calculateModel(
                              m,
                              data!.materials,
                              s.defaultMarginPct,
                              s.defaultIvaPct,
                            );
                            return k === "cost"
                              ? c.cost
                              : k === "final"
                                ? calculateSaleModel(m, data!.materials, s)
                                    .final
                                : c.categories[k as keyof typeof c.categories];
                          }),
                        ).div(models.length),
                      )}
                </td>
              ))}
            </tr>
          )}
        </Table>
      </section>
      {edit && (
        <ModelEditor
          value={edit}
          materials={data!.materials.filter((m) => m.isActive)}
          settings={s}
          onClose={() => setEdit(null)}
          onSave={async (m) => {
            await services.repos!.models.save(m);
            await refresh();
            await cache.invalidateQueries({
              queryKey: ["public-catalog-status"],
            });
            await cache.invalidateQueries({ queryKey: ["public-catalog"] });
            setEdit(null);
          }}
        />
      )}
    </div>
  );
}
function ModelEditor({
  value,
  materials,
  settings,
  onClose,
  onSave,
}: {
  value: CandleModel;
  materials: Material[];
  settings: Settings;
  onClose: () => void;
  onSave: (m: CandleModel) => Promise<void>;
}) {
  const [m, setM] = useState(value),
    [tab, setTab] = useState("Datos y foto"),
    a = useAction();
  const publicationIssues = publicPublicationIssues(m, materials, settings);
  const [essence, setEssence] = useState(
    materials.find(
      (x) =>
        x.unit === "ml" &&
        D(
          m.recipeItems.find((r) => r.materialId === x.id)?.quantityPerCandle ??
            0,
        ).gt(0),
    )?.id ??
      materials.find((x) => x.unit === "ml")?.id ??
      "",
  );
  const set = (key: keyof CandleModel, v: unknown) => setM({ ...m, [key]: v });
  const setQuantity = (id: string, q: string) =>
    setM({
      ...m,
      recipeItems: [
        ...m.recipeItems.filter((i) => i.materialId !== id),
        { modelId: m.id, materialId: id, quantityPerCandle: q },
      ],
    });
  let sale: ReturnType<typeof calculateSaleModel> | null = null;
  try {
    sale = calculateSaleModel(m, materials, settings);
  } catch {}
  let c;
  try {
    c = calculateModel(
      m,
      materials,
      settings.defaultMarginPct,
      settings.defaultIvaPct,
    );
  } catch {
    c = null;
  }
  return (
    <Modal
      title={value.name ? "Editar modelo" : "Nuevo modelo"}
      onClose={onClose}
    >
      <div className="tabs" role="tablist">
        {["Datos y foto", "Receta", "Calculadora de lote"].map((t) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === t}
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(() =>
            onSave(
              modelSchema.parse({
                ...m,
                recipeItems: m.recipeItems.map((r) => ({
                  ...r,
                  quantityPerCandle: controlled(r.quantityPerCandle),
                })),
              }),
            ),
          );
        }}
      >
        {tab === "Datos y foto" && (
          <>
            <div className="fields two">
              <Field label="Código">
                <input
                  required
                  value={m.code}
                  onChange={(e) => set("code", e.target.value)}
                />
              </Field>
              <Field label="Nombre">
                <input
                  required
                  value={m.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Presentación">
              <input
                value={m.presentation}
                onChange={(e) => set("presentation", e.target.value)}
              />
            </Field>
            <Field label="Descripción para clientes (opcional)">
              <textarea
                value={m.publicDescription ?? ""}
                onChange={(event) =>
                  set("publicDescription", event.target.value)
                }
              />
            </Field>
            <Field label="Orden en catálogo público">
              <input
                type="number"
                step="1"
                value={m.publicSortOrder ?? 0}
                onChange={(event) =>
                  set("publicSortOrder", event.target.valueAsNumber)
                }
              />
            </Field>
            <label className="checkbox">
              <input
                type="checkbox"
                role="switch"
                checked={!!m.publicCatalogVisible}
                disabled={
                  !m.publicCatalogVisible && publicationIssues.length > 0
                }
                onChange={(event) =>
                  set("publicCatalogVisible", event.target.checked)
                }
              />
              Visible en catálogo público
            </label>
            {publicationIssues.length > 0 && (
              <p role="status">
                Para publicar: {publicationIssues.join(". ")}.
              </p>
            )}
            <p className="shopping-hint">
              Nombre, presentación, descripción y foto serán públicos al activar
              este control y guardar. El precio corresponde a menudeo con el IVA
              inicial. Escribe únicamente información para clientes.
            </p>
            <ImageUploader
              value={m.imageUrl}
              onChange={(imageUrl, imagePublicId) =>
                setM({ ...m, imageUrl, imagePublicId })
              }
            />
            {m.imageUrl && (
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setM({ ...m, imageUrl: null, imagePublicId: null })
                }
              >
                Quitar foto
              </button>
            )}
            <label className="checkbox">
              <input
                type="checkbox"
                checked={m.isReferenceTemplate}
                onChange={(e) => set("isReferenceTemplate", e.target.checked)}
              />
              Referencia editable
            </label>
          </>
        )}
        {tab === "Receta" && (
          <>
            <div className="calculated">
              <b>Asistente de esencia</b>
              <p>
                {c?.wax.toString() ?? "0"} g de cera →{" "}
                {c
                  ? suggestedDose(
                      c.wax,
                      settings.maxDropsPer100gWax,
                      settings.dropsPerMl,
                    ).ml.toString()
                  : "0"}{" "}
                ml ·{" "}
                {c
                  ? suggestedDose(
                      c.wax,
                      settings.maxDropsPer100gWax,
                      settings.dropsPerMl,
                    ).drops.toString()
                  : "0"}{" "}
                gotas
              </p>
              <div className="actions">
                <select
                  aria-label="Esencia para dosis sugerida"
                  value={essence}
                  onChange={(e) => setEssence(e.target.value)}
                >
                  <option value="">Selecciona esencia</option>
                  {materials
                    .filter((m) => m.unit === "ml")
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  className="secondary"
                  disabled={!c || !essence}
                  onClick={() =>
                    setQuantity(
                      essence,
                      controlled(
                        suggestedDose(
                          c!.wax,
                          settings.maxDropsPer100gWax,
                          settings.dropsPerMl,
                        ).ml,
                      ),
                    )
                  }
                >
                  Aplicar dosis sugerida según cera
                </button>
              </div>
            </div>
            <Table heads={["Insumo", "Cantidad / vela", "Unidad", "Costo"]}>
              {materials.map((mat) => {
                const line = c?.lines.find((l) => l.materialId === mat.id);
                return (
                  <tr key={mat.id}>
                    <td>
                      {mat.name}
                      {mat.systemRole !== "NONE" && (
                        <small>Automático desde el lote</small>
                      )}
                    </td>
                    <td>
                      {mat.systemRole === "NONE" ? (
                        <NumberInput
                          aria-label={"Cantidad de " + mat.name}
                          value={
                            m.recipeItems.find((i) => i.materialId === mat.id)
                              ?.quantityPerCandle ?? "0"
                          }
                          onChange={(e) => setQuantity(mat.id, e.target.value)}
                        />
                      ) : (
                        D(line?.quantityPerCandle ?? 0)
                          .toDecimalPlaces(6)
                          .toString()
                      )}
                    </td>
                    <td>{mat.unit}</td>
                    <td>{money(line?.cost ?? 0)}</td>
                  </tr>
                );
              })}
            </Table>
          </>
        )}
        {tab === "Calculadora de lote" && (
          <>
            <Alert>
              El reposo y curado es pasivo: 24 horas = $0 cobrables.
            </Alert>
            <div className="fields two">
              {[
                ["candlesPerBatch", "Velas por lote"],
                ["meltPourMinutesBatch", "Minutos de derretido y vaciado"],
                ["unmoldPackMinutesBatch", "Minutos de desmolde y empaque"],
                ["energyKwhBatch", "Consumo del lote (kWh)"],
              ].map(([key, label]) => (
                <Field key={key} label={label}>
                  <NumberInput
                    required
                    min={key === "candlesPerBatch" ? "1" : "0"}
                    step={key === "candlesPerBatch" ? "1" : "any"}
                    value={String(
                      m.batchConfig[key as keyof typeof m.batchConfig],
                    )}
                    onChange={(e) =>
                      set("batchConfig", {
                        ...m.batchConfig,
                        [key]:
                          key === "candlesPerBatch"
                            ? Number(e.target.value)
                            : e.target.value,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            {c && (
              <div className="calculated">
                <p>
                  Trabajo activo:{" "}
                  {batch(m).minutes.toDecimalPlaces(6).toString()} min / vela
                </p>
                <p>
                  Energía: {batch(m).energy.toDecimalPlaces(6).toString()} kWh /
                  vela
                </p>
                <p>Reposo: {m.batchConfig.curingHoursPassive} h · $0.00</p>
              </div>
            )}
          </>
        )}
        {c && (
          <>
            <div className="editor-total">
              Costo por vela <b>{money(c.cost)}</b>
            </div>
            <div className="fields two">
              <Field label="Precio calculado (solo lectura)">
                <input readOnly value={money(c.final)} />
              </Field>
              <Field label="Precio final (MXN)">
                <NumberInput
                  min="0"
                  step="0.01"
                  required
                  value={
                    m.priceIsCustom
                      ? (m.customFinalPrice ?? "")
                      : (sale?.final.toString() ?? "")
                  }
                  onChange={(event) =>
                    setM({
                      ...m,
                      priceIsCustom: true,
                      customFinalPrice: event.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <span className="badge">
              {m.priceIsCustom ? "Personalizado" : "Automático"}
            </span>
            {m.priceIsCustom && (
              <>
                {sale && <p>{priceComparison(sale)}</p>}
                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    setM({ ...m, priceIsCustom: false, customFinalPrice: null })
                  }
                >
                  Volver al automático
                </button>
              </>
            )}
            {sale?.priceIsCustom &&
              (sale.belowCost || sale.belowMinimumMargin) && (
                <Alert>
                  {sale.belowCost
                    ? "El precio personalizado sin IVA está por debajo del costo total del modelo."
                    : `El margen efectivo del precio personalizado (${pct(sale.actualMargin)}) está por debajo del Margen inicial (${pct(settings.defaultMarginPct)}), usado como mínimo.`}{" "}
                  Puedes guardarlo; revisa su rentabilidad antes de vender.
                </Alert>
              )}
          </>
        )}
        {a.feedback}
        {m.publicCatalogVisible && publicationIssues.length > 0 && (
          <Alert error>
            {publicationIssues.join(". ")}. Completa los datos u oculta el
            modelo antes de guardar.
          </Alert>
        )}
        <div className="actions">
          <button
            disabled={
              a.busy ||
              (!!m.priceIsCustom && !sale) ||
              (!!m.publicCatalogVisible && publicationIssues.length > 0)
            }
          >
            Guardar modelo
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}

function priceComparison(sale: ReturnType<typeof calculateSaleModel>) {
  return `Personalizado ${money(sale.final)} · Calculado ${money(sale.calculatedPrice)} (${sale.difference.gte(0) ? "+" : "-"}${money(sale.difference.abs())})`;
}
