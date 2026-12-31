import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Pencil,
} from "lucide-react";
import { useId, useState } from "react";
import { calculateSaleModel } from "../../domain/finalPrice";
import { money } from "../../domain/formulas";
import { publicPublicationIssues } from "../../domain/publicCatalogProjection";
import type { CandleModel, Material, Settings } from "../../domain/types";
import { ActionMenu } from "../common/ActionMenu";
import { CandleMedia } from "../common/CandleMedia";
import { IconAction } from "../common/IconAction";
import { Modal } from "../common/UI";

export function CompactModelCard({
  model,
  materials,
  settings,
  imageUrl,
  busy,
  onEdit,
  onDuplicate,
  onDeactivate,
  onToggle,
}: {
  model: CandleModel;
  materials: Material[];
  settings: Settings;
  imageUrl: string | null;
  busy: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onDeactivate: () => void;
  onToggle: () => void;
}) {
  const [expanded, setExpanded] = useState(false),
    [requirements, setRequirements] = useState(false);
  const id = useId(),
    headingId = `${id}-name`,
    detailId = `${id}-detail`;
  const price = calculateSaleModel(model, materials, settings),
    issues = publicPublicationIssues(model, materials, settings);
  const visible = !!model.publicCatalogVisible;
  const checklist = (
    <>
      <h3>Requisitos de publicación</h3>
      {issues.length ? (
        <ul>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : (
        <p className="publication-ready">
          <Check size={16} aria-hidden="true" /> Requisitos completos
        </p>
      )}
    </>
  );
  return (
    <article
      className="model-card compact-model-card"
      aria-labelledby={headingId}
    >
      <div className="compact-model-main">
        <header className="compact-model-heading">
          <div className="compact-model-media">
            <CandleMedia src={imageUrl} name={model.name} />
            {!imageUrl && <small>Sin foto</small>}
          </div>
          <div className="compact-model-identity">
            <span className="compact-model-code">{model.code}</span>
            <h2 id={headingId}>{model.name.replace(model.code + " ", "")}</h2>
            {model.presentation.trim() && <p>{model.presentation}</p>}
          </div>
        </header>
        <div className="compact-model-price">
          <strong>{money(price.price)}</strong>
          {price.priceIsCustom && (
            <span className="compact-model-custom">Personalizado</span>
          )}
        </div>
        <div className="compact-model-actions">
          <button
            type="button"
            className="secondary catalog-eye"
            aria-pressed={visible}
            aria-label={`${visible ? "Visible" : "No visible"} en catálogo · ${model.name}`}
            title={`${visible ? "Ocultar del" : "Mostrar en el"} catálogo público`}
            disabled={busy}
            onClick={() => {
              if (!visible && issues.length) setRequirements(true);
              else onToggle();
            }}
          >
            {visible ? (
              <Eye size={18} aria-hidden="true" />
            ) : (
              <EyeOff size={18} aria-hidden="true" />
            )}
            <span>Catálogo</span>
          </button>
          <IconAction
            label="Editar receta"
            title={`Editar receta de ${model.name}`}
            onClick={onEdit}
          >
            <Pencil size={18} />
          </IconAction>
          <ActionMenu
            label={`Más acciones de ${model.name}`}
            items={[
              {
                label: `Duplicar ${model.name}`,
                icon: <Copy size={18} />,
                onSelect: onDuplicate,
              },
              {
                label: `Desactivar ${model.name}`,
                icon: <Archive size={18} />,
                onSelect: onDeactivate,
                disabled: busy,
              },
            ]}
          />
          <IconAction
            label={`${expanded ? "Ocultar" : "Ver"} detalle de ${model.name}`}
            aria-expanded={expanded}
            aria-controls={detailId}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </IconAction>
        </div>
      </div>
      {expanded && (
        <div
          id={detailId}
          className="compact-model-detail"
          role="region"
          aria-label={`Detalle de ${model.name}`}
        >
          <dl>
            <div>
              <dt>Costo</dt>
              <dd>{money(price.cost)}</dd>
            </div>
            <div>
              <dt>Precio calculado</dt>
              <dd>{money(price.calculatedPrice)}</dd>
            </div>
            {price.priceIsCustom && (
              <div>
                <dt>Diferencia contra calculado</dt>
                <dd>
                  {price.difference.gte(0) ? "+" : "-"}
                  {money(price.difference.abs())}
                </dd>
              </div>
            )}
          </dl>
          {model.isReferenceTemplate && <small>Referencia editable</small>}
          <p>Orden: {model.publicSortOrder ?? 0}.</p>
          <p>Descripción, orden y foto en Editar receta → Datos y foto.</p>
          {checklist}
        </div>
      )}
      {requirements && (
        <Modal
          title={`Antes de publicar · ${model.code}`}
          onClose={() => setRequirements(false)}
        >
          {checklist}
          <div className="actions">
            <IconAction
              label="Editar receta"
              title={`Editar receta de ${model.name}`}
              onClick={() => {
                setRequirements(false);
                onEdit();
              }}
            >
              <Pencil size={18} />
            </IconAction>
          </div>
        </Modal>
      )}
    </article>
  );
}
