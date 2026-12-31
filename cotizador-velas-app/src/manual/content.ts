import { appNavigation } from "../config/navigation";
import {
  p,
  h,
  callout,
  list,
  steps,
  table,
  diagram,
  type ManualBlock,
  type ManualSection,
} from "./model";
import { manualModules } from "./modules";
import { manualDiagrams, diagramMermaid } from "./diagrams";
export { manualDiagrams };
export const manualTitle = "Velas artesanales — Estudio de Costos";
export const manualSubtitle = "Manual de Usuario y Operación";
export const manualSections: ManualSection[] = [
  {
    id: "introduccion",
    title: "1. Portada e introducción",
    blocks: [
      p(
        "Una guía para las dos emprendedoras que comparten el taller: conocer lo que invierten, preparar propuestas y decidir con números claros. Empiecen por sus compras, revisen las recetas y terminen con una cotización que el cliente pueda entender.",
      ),
      callout(
        "La regla de oro",
        "Edita únicamente los controles del formulario: cantidades, inputs y selectores. Editable y Referencia editable son pistas visuales, no botones. Costos, utilidades, precios por volumen y equilibrio se recalculan en las vistas correspondientes; guarda el formulario para conservar tus cambios. Las cotizaciones ya guardadas mantienen su información original.",
      ),
      h("Antes del primer pedido"),
      steps(
        "Entra con Correo electrónico y Contraseña usando Entrar al estudio, o Continuar con Google. Tu cuenta debe estar habilitada y tener correo verificado.",
        "Si recibes un enlace de verificación, ábrelo en tu correo y vuelve a entrar. Habilitar cuentas se administra en Firebase; no hay una pantalla de permisos dentro de los módulos.",
        "Si ves Tu estudio comienza aquí, pulsa Cargar datos iniciales del Excel (v4). Incluye 18 insumos, cuatro modelos, seis gastos fijos y cuatro niveles. No carga clientes, proveedores ni fotografías ficticios.",
        "Comprueba tus compras y lotes antes de ofrecer precios. Los ejemplos de esta guía usan los datos iniciales v4; tus cifras pueden cambiar al editar el catálogo.",
      ),
      p(
        "Todos los importes están en MXN. El motor conserva precisión completa y la pantalla muestra centavos. Multiplicar a mano un precio unitario ya redondeado puede diferir unos centavos del total calculado.",
      ),
    ],
  },
  {
    id: "simbologia",
    title: "2. Simbología y guía visual del panel",
    blocks: [
      h("Navegación de la aplicación"),
      table(
        ["Ícono lucide-react", "Sección y ruta", "Para qué lo abres"],
        appNavigation.map((item) => [
          item.icon,
          `${item.label} · ${item.path}`,
          item.purpose,
        ]),
        true,
      ),
      table(
        ["Ícono / control", "Lectura y acción"],
        [
          [
            "Moon",
            "Modo oscuro cambia todo el panel. Sun / Modo claro permite volver. Se guarda en este navegador; en la primera visita sigue la preferencia del equipo.",
          ],
          [
            "WifiOff",
            "Sin conexión: consulta información previamente cargada. Conectada — Tu trabajo, bien guardado indica conexión del navegador, no garantiza que todas las escrituras estén sincronizadas.",
          ],
          [
            "LogOut",
            "Cerrar sesión termina tu acceso. En la prueba local se llama Salir del modo de prueba.",
          ],
          [
            "Plus",
            "Agregar modelo incorpora uno distinto al pedido y abre su editor.",
          ],
          [
            "ChevronDown",
            "Expandir modelo abre el acordeón. ChevronUp / Contraer modelo lo cierra; sólo uno está abierto a la vez.",
          ],
          [
            "Trash2",
            "Quitar modelo retira el renglón actual. Se deshabilita si sólo queda uno.",
          ],
          [
            "Download",
            "PDF descarga la propuesta comercial; puede ser preliminar con SIN GUARDAR.",
          ],
          [
            "MessageCircle",
            "WhatsApp abre un mensaje preparado. Tú lo revisas y lo envías desde WhatsApp.",
          ],
          [
            "Save",
            "Guardar cotización conserva la propuesta y le asigna folio.",
          ],
          ["Pencil", "Editar receta o Editar abre el formulario del registro."],
          [
            "Eye",
            "En Modelos, Catálogo con ojo abierto indica publicación visible; EyeOff indica oculto. Si faltan datos muestra requisitos sin cambiar el estado.",
          ],
          ["Ellipsis", "Más acciones de una tarjeta: Duplicar y Desactivar."],
          [
            "Archive",
            "Desactivar retira un modelo o insumo activo, con las mismas confirmaciones y validaciones.",
          ],
          ["ClipboardCopy", "Copia texto al portapapeles; no envía mensajes."],
          [
            "ArrowLeft",
            "Volver al cotizador conserva el borrador y la lista según el flujo existente.",
          ],
          [
            "Copy",
            "En el menú … de Modelos abre una copia editable; en Cotizaciones, Duplicar guarda el snapshot comercial con un folio nuevo.",
          ],
          [
            "Upload",
            "Subir imagen admite JPG, PNG o WebP de hasta 5 MB para foto o logo.",
          ],
          [
            "Search",
            "Buscadores de catálogo y directorio; el historial usa Folio exacto y Filtrar.",
          ],
          [
            "ShoppingBag",
            "Insumos a comprar lleva el borrador a Lista de compras. En Cotizaciones, Ver insumos por comprar o Calcular insumos a comprar agrupa propuestas sin modificarlas.",
          ],
        ],
        true,
      ),
      p(
        "Las acciones de símbolo claro usan sólo icono, tooltip al pasar el puntero y nombre accesible. El lápiz edita, + agrega, Copy duplica, ClipboardCopy copia al portapapeles, Archive desactiva, Trash2 quita y los chevrons abren o cierran detalle. En Modelos, Eye/EyeOff y la palabra Catálogo muestran la visibilidad. … abre acciones secundarias; Escape cierra ese menú y devuelve el foco, y las flechas recorren sus opciones. Guardar, confirmar, eliminar definitivamente y las acciones cuyo resultado necesita explicación conservan su palabra. Los nombres de navegación y estados importantes también permanecen.",
      ),
      h("Etiquetas y colores"),
      table(
        ["Elemento", "Cómo interpretarlo"],
        [
          [
            "Editable",
            "Controles de captura que puedes modificar; los resultados calculados se leen.",
          ],
          [
            "Referencia editable",
            "VEL-03 y VEL-04 son referencias iniciales para adaptar, no recetas que debas aceptar sin revisar.",
          ],
          [
            "Hero Card café",
            "Resultado principal: PRECIO FINAL POR VELA con un modelo o TOTAL DEL PEDIDO con varios.",
          ],
          [
            "SIN GUARDAR",
            "Aún no hay folio definitivo. También aparece en PDF o WhatsApp preliminares.",
          ],
          [
            "COT-YYYY-NNNN",
            "Folio de producción, por ejemplo COT-2026-0001. En el modo local los folios son DEMO.",
          ],
          [
            "Activo",
            "En Explora tu margen señala la fila que coincide con el margen actual.",
          ],
          [
            "Filas atenuadas",
            "Insumos con cantidad cero para el modelo. Ocultar insumos en 0 permite retirarlos de la tabla.",
          ],
          [
            "Escala cálida de costos",
            "Por insumo y por vela: menos de $1 usa el tono bajo; desde $1 y antes de $5, el medio; desde $5, el alto. El color no es un error.",
          ],
          [
            "Alerta roja",
            "Corrige el mensaje antes de guardar. En mayoreo, Los márgenes deben disminuir al aumentar el volumen y La mezcla de ventas debe sumar 100% bloquean Guardar ajustes.",
          ],
          [
            "Cambios guardados",
            "Confirma una operación terminada. Si falla, la alerta explica el problema.",
          ],
        ],
      ),
      h("Archivos según el propósito"),
      table(
        ["Acción en Parámetros", "Resultado"],
        [
          [
            "Descargar respaldo",
            "JSON con catálogo, parámetros, clientes, cotizaciones y contador; contiene información interna.",
          ],
          [
            "Seleccionar JSON / Confirmar restauración",
            "Valida el archivo y pide escribir RESTAURAR antes de recuperar datos.",
          ],
          [
            "Exportar libro Excel (.xlsx)",
            "Seis hojas con fórmulas para trabajar fuera del panel; no sustituye el respaldo JSON completo.",
          ],
        ],
      ),
    ],
  },
  {
    id: "diagramas",
    title: "3. Procesos y lógica en cuatro diagramas",
    blocks: [
      diagram("informacion"),
      diagram("cotizacion"),
      diagram("precio"),
      diagram("lote"),
    ],
  },
  {
    id: "modulos",
    title: "4. Guía paso a paso por módulo",
    blocks: [
      p(
        "Sigue este orden al configurar el taller. Después puedes entrar directamente a la pantalla que necesites. Los ejemplos son de los datos iniciales v4, no una promesa de precios futuros.",
      ),
    ],
    children: manualModules,
  },
  {
    id: "rutinas",
    title: "5. Rutinas recomendadas y preguntas frecuentes",
    blocks: [
      h("Al recibir mercancía"),
      list(
        "Revisa cantidad real y unidad del envase.",
        "Actualiza la compra con Editar en Insumos y Guarda con Guardar insumo.",
        "Comprueba un modelo en el Cotizador antes de ofrecer el precio actualizado.",
      ),
      h("Antes de cerrar eventos o mayoreo"),
      list(
        "Revisa receta, esencia, lote y capacidad real de producción.",
        "Confirma piezas totales y aplica la tarifa sugerida sólo cuando corresponda.",
        "Revisa IVA, cliente, notas y Vista cliente; guarda para asignar folio antes de enviar.",
        "Coordínense para no editar la misma receta o parámetros al mismo tiempo.",
      ),
      h("Respaldo mensual manual"),
      list(
        "Descarga el JSON completo y conserva una copia anterior.",
        "Exporta Excel si lo necesitas para revisar o trabajar fuera de la app.",
        "Comprueba que se descargaron y guárdalos de forma privada. No hay respaldos mensuales automáticos programados por la app.",
      ),
      table(
        ["Si ves esto", "Haz esto"],
        [
          [
            "Una vela aparece demasiado cara",
            "Revisa que la esencia se registre como 20 ml por frasco, su dosis por vela y Velas por lote. No cargues todo el trabajo activo a cada vela cuando haces varias juntas.",
          ],
          [
            "Los márgenes deben disminuir al aumentar el volumen",
            "Reduce cada escalón frente al anterior y Menudeo; revisa rangos continuos. Guarda cuando desaparezca la alerta.",
          ],
          [
            "La mezcla de ventas debe sumar 100%",
            "Reparte los porcentajes activos hasta llegar a 100%; usa Falta o Sobra como guía. Revisa la mezcla después de desactivar un modelo.",
          ],
          [
            "Me preocupa compartir mis costos",
            "Usa Vista cliente. El PDF y WhatsApp del Cotizador omiten cifras internas; nombres, presentaciones y notas sí se comparten. Copiar para WhatsApp de Lista de compras sí incluye precios de compra: úsalo para abastecerte, no como propuesta comercial. JSON y Excel también son internos.",
          ],
          [
            "La otra usuaria no ve los cambios inmediatamente",
            "Ambas deben usar el mismo proyecto de producción, cuentas autorizadas y conexión. Guarda, espera y recarga. El catálogo tiene caché de cinco minutos; no hay escucha en vivo de todas las colecciones. Las propuestas pasadas conservan su snapshot.",
          ],
          [
            "Sin conexión",
            "Consulta sólo lo ya cargado. Guardar una cotización con folio necesita conexión. No se garantiza volver a abrir la app tras cerrarla sin red.",
          ],
          [
            "Tu cuenta aún no tiene acceso al cotizador",
            "Pide habilitación al administrador y verifica tu correo. Ser dueña del proyecto Firebase no sustituye el permiso de acceso de la app.",
          ],
          [
            "No se pudo subir la imagen",
            "Comprueba conexión, JPG/PNG/WebP y 5 MB máximo. Si persiste, pide revisar configuración y cuota de Cloudinary.",
          ],
          [
            "The query requires an index",
            "Pide al responsable técnico revisar y publicar firestore.indexes.json. No cambies los datos para corregir un índice.",
          ],
          [
            "Conflicto con cotización inmutable",
            "Conserva los respaldos y pide revisión. No alteres un snapshot para forzar la restauración.",
          ],
          [
            "El total difiere unos centavos de multiplicar la pantalla",
            "El motor usa más decimales que los visibles. Usa el total de la app y conserva la fórmula de margen bruto real.",
          ],
          [
            "Quiero imprimir o cambiar el tema",
            "Modo oscuro / Modo claro está en la barra lateral. En Manual de uso, Imprimir / Guardar como PDF abre el diálogo del navegador; imprime claro, sin sidebar ni firma. El PDF comercial mantiene fondo blanco.",
          ],
        ],
      ),
    ],
  },
  {
    id: "glosario",
    title: "6. Glosario rápido",
    blocks: [
      table(
        ["Término", "En palabras simples"],
        [
          [
            "Costo unitario",
            "Lo que cuesta una unidad: en un insumo, compra ÷ cantidad (por ejemplo $4/ml de esencia premium); en una vela, la suma de sus materiales, empaque y trabajo.",
          ],
          [
            "Insumos directos",
            "Materiales que forman la vela: ceras, esencia, colorante y pabilo.",
          ],
          [
            "Costos indirectos",
            "Trabajo, energía y consumibles/merma de producir. Son distintos de los gastos fijos mensuales.",
          ],
          [
            "Prorrateo por lote",
            "Repartir los minutos activos y el consumo entre las velas hechas juntas.",
          ],
          [
            "Margen bruto real",
            "Parte del precio sin IVA que queda como utilidad: utilidad ÷ precio. Se obtiene usando costo ÷ (1 − margen).",
          ],
          [
            "Recargo sobre costo (markup)",
            "Utilidad dividida entre costo. Con margen del 30% corresponde a recargo del 42.86%, no del 30%.",
          ],
          [
            "Desembolso inicial",
            "Precio de compra de cada insumo requerido, una sola vez por insumo. No es inventario disponible ni el costo consumido en las velas.",
          ],
          [
            "Margen de contribución",
            "En estos cálculos, precio sin IVA menos costo por vela: lo que aporta para cubrir gastos y después alcanzar la meta.",
          ],
          [
            "Punto de equilibrio",
            "Mínimo de velas enteras cuya contribución cubre los gastos fijos, con el canal y mezcla elegidos.",
          ],
          [
            "Snapshot (cotización congelada)",
            "Copia de la propuesta al guardar. Los cambios posteriores del catálogo no reescriben esa copia.",
          ],
        ],
      ),
    ],
  },
];
export function flattenManualSections(
  sections = manualSections,
): ManualSection[] {
  return sections.flatMap((section) => [
    section,
    ...flattenManualSections(section.children ?? []),
  ]);
}
function markdownBlock(block: ManualBlock): string {
  switch (block.type) {
    case "paragraph":
      return block.text;
    case "heading":
      return `#### ${block.text}`;
    case "formula":
      return `\`${block.text}\``;
    case "callout":
      return `> **${block.title}.** ${block.text}`;
    case "list":
      return block.items
        .map(
          (item, index) => `${block.ordered ? index + 1 + "." : "-"} ${item}`,
        )
        .join("\n");
    case "table": {
      const escape = (text: string) =>
        text.replaceAll("|", "\\|").replaceAll("\n", " ");
      return [
        `| ${block.heads.map(escape).join(" | ")} |`,
        `| ${block.heads.map(() => "---").join(" | ")} |`,
        ...block.rows.map((row) => `| ${row.map(escape).join(" | ")} |`),
      ].join("\n");
    }
    case "diagram": {
      const item = manualDiagrams.find((item) => item.id === block.id)!;
      return `#### ${item.title}\n\n${item.description}\n\n\`\`\`mermaid\n${diagramMermaid(item)}\n\`\`\`${item.comparison ? "\n\n> " + item.comparison : ""}`;
    }
  }
}
function markdownSection(section: ManualSection, depth = 2): string {
  return [
    `<a id="${section.id}"></a>`,
    `\n${"#".repeat(depth)} ${section.title}`,
    ...section.blocks.map(markdownBlock),
    ...(section.children ?? []).map((child) =>
      markdownSection(child, depth + 1),
    ),
  ].join("\n\n");
}
export function manualMarkdown(): string {
  return `# ${manualTitle}\n\n## ${manualSubtitle}\n\n<!-- Generado desde cotizador-velas-app/src/manual/content.ts. Edita esa fuente y ejecuta npm run manual:generate. -->\n\nÍndice\n\n${flattenManualSections()
    .map((section) => `- [${section.title}](#${section.id})`)
    .join(
      "\n",
    )}\n\n${manualSections.map((section) => markdownSection(section)).join("\n\n")}\n`;
}
