import { Table } from "../common/UI";
import { money } from "../../domain/formulas";
import type { ShoppingLine } from "../../domain/shoppingList";
import { shoppingQuantity } from "../../services/shoppingService";
export function ShoppingMaterialTable({
  title,
  lines,
  onHand,
  checked,
  onStock,
  onCheck,
}: {
  title: string;
  lines: ShoppingLine[];
  onHand: Record<string, string>;
  checked: (line: ShoppingLine) => boolean;
  onStock: (id: string, value: string) => void;
  onCheck: (line: ShoppingLine, value: boolean) => void;
}) {
  if (!lines.length) return null;
  return (
    <section className="shopping-material-group" aria-label={title}>
      <h3>{title}</h3>
      <Table
        heads={[
          "Carrito",
          "Material",
          "Requerido exacto",
          "Ya tengo",
          "Faltante",
          "A comprar (paquetes)",
          "Desembolso est.",
        ]}
      >
        {lines.map((line) => {
          const m = line.material,
            covered = line.faltante_por_comprar.isZero(),
            done = checked(line);
          return (
            <tr key={m.id} className={done ? "shopping-bought" : ""}>
              <td data-label="Carrito">
                <input
                  className="print:hidden"
                  type="checkbox"
                  aria-label={"Comprado " + m.name}
                  checked={done}
                  disabled={covered}
                  onChange={(e) => onCheck(line, e.target.checked)}
                />
                <span className="shopping-paper-check" aria-hidden="true" />
              </td>
              <td data-label="Material">
                <details className="shopping-origins">
                  <summary>
                    <b>{m.name}</b>
                    <small>
                      {m.code} · {m.unit}
                      {!m.isActive ? " · Inactivo en catálogo" : ""}
                    </small>
                  </summary>
                  <ul>
                    {line.origenes.map((origin) => (
                      <li key={origin.modelId}>
                        {origin.modelCode}: {shoppingQuantity(origin.cantidad)}{" "}
                        {m.unit}
                      </li>
                    ))}
                  </ul>
                </details>
              </td>
              <td data-label="Requerido exacto">
                <span className="shopping-exact">
                  {shoppingQuantity(line.cantidad_exacta)} {m.unit}
                </span>
                {!line.cantidad_exacta.eq(line.cantidad_con_colchon) && (
                  <small>
                    Con colchón: {shoppingQuantity(line.cantidad_con_colchon)}{" "}
                    {m.unit}
                  </small>
                )}
              </td>
              <td data-label="Ya tengo">
                <input
                  className="shopping-stock print:hidden"
                  aria-label={"Ya tengo " + m.name}
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={onHand[m.id] ?? "0"}
                  onChange={(e) => onStock(m.id, e.target.value)}
                />
                <span className="shopping-print-value">
                  {shoppingQuantity(line.ya_tengo)} {m.unit}
                </span>
                {covered && (
                  <span className="badge shopping-covered">Cubierto</span>
                )}
              </td>
              <td data-label="Faltante">
                {shoppingQuantity(line.faltante_por_comprar)} {m.unit}
              </td>
              <td data-label="A comprar (paquetes)">
                <b>{shoppingQuantity(line.paquetes_a_comprar)} pqt</b>
                <small>
                  de {shoppingQuantity(m.quantityPurchased)} {m.unit} ·{" "}
                  {money(m.totalPrice)}
                </small>
                <small>
                  Sobra: {shoppingQuantity(line.sobrante_estimado)} {m.unit}
                </small>
              </td>
              <td data-label="Desembolso est.">
                <b>{money(line.desembolso_estimado_compra)}</b>
              </td>
            </tr>
          );
        })}
      </Table>
    </section>
  );
}
