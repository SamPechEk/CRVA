import { calculateSaleModel } from "../domain/finalPrice";
import { seedV4 } from "../domain/seedV4";
import { batch, money, pct, breakEven } from "../domain/formulas";
import {
  moduleSection,
  p,
  f,
  callout,
  table,
  first,
  second,
  fixed,
  mix,
  mixedSubtotal,
  settings,
  type ManualSection,
} from "./model";
const lot = batch(seedV4.models[0]);
const firstSale = calculateSaleModel(
  seedV4.models[0],
  seedV4.materials,
  settings,
);
const secondSale = calculateSaleModel(
  seedV4.models[1],
  seedV4.materials,
  settings,
);
export const manualModules: ManualSection[] = [
  moduleSection(
    "insumos",
    "4.1. Insumos — Lista Maestra",
    "Concentra las compras y sus costos unitarios. Un cambio de precio actualiza los cálculos nuevos, no las cotizaciones guardadas.",
    "Código, Nombre, Categoría, Unidad de compra, Cantidad comprada, Precio total de compra (MXN), Proveedor (opcional), Rol de sistema y Es cera (se suma en gramos).",
    "Costo unitario = precio total de compra ÷ cantidad comprada. La cabecera muestra inversión del catálogo, insumos activos y tres categorías.",
    [
      "Abre Insumos. Usa Buscar insumos y Filtrar por categoría para ubicar una compra.",
      "Pulsa Nuevo insumo o Editar junto al existente. Elige Insumos directos, Empaque o Costos indirectos.",
      "Iguala la unidad de compra y de receta: si usarás gramos, captura un kilo como 1000 g. Un frasco de 20 ml se registra como 20 ml, no como una pieza.",
      "Deja Rol de sistema en Ninguno para materiales normales. Energía (kWh) y Mano de obra (min) sólo admiten un insumo activo por rol; sus cantidades se obtienen del lote.",
      "Pulsa Guardar insumo. Para retirar un material activo usa Desactivar y confirma. Si se usa en un modelo activo, la app bloquea la baja e indica los modelos afectados: primero cambia sus recetas.",
    ],
    "Parafina: $98 por 1000 g = $0.0980/g. Esencia aromática - Gama premium: $80 por 20 ml = $4/ml; Gama estándar: $40 por 20 ml = $2/ml. Una cantidad de compra errónea encarece todas las recetas que usan ese insumo.",
    [
      callout(
        "Esencias y colorantes",
        "Estándar y Premium son insumos separados por su nombre. Colorante para cera es otro insumo, comprado en 8 pzas por $70. No hay un filtro especial de gamas ni agrupación automática por color; búscalos por nombre y respeta su unidad.",
      ),
      p(
        "La cantidad comprada debe ser mayor a cero y el precio no negativo. Las ceras admiten g o kg. La receta usa la unidad del insumo; no hay conversión general automática de todas las dosis. El asistente de esencia sí convierte los kg de cera a g para sugerir gotas.",
      ),
    ],
  ),
  moduleSection(
    "modelos",
    "4.2. Modelos — Catálogo, recetas y lotes",
    "Define qué lleva cada vela y reparte trabajo y energía entre las velas de un lote.",
    "Código, Nombre, Presentación, fotografía opcional, dosis de receta, Velas por lote, Minutos de derretido y vaciado, Minutos de desmolde y empaque y Consumo del lote (kWh).",
    "Costo de cada insumo, suma por categoría, gramos de cera, trabajo y energía por vela, costo total y precio con los parámetros iniciales.",
    [
      "Pulsa + (Nuevo modelo) o el lápiz (Editar receta). El menú … (Más acciones) contiene Duplicar y Desactivar; el nombre de cada icono aparece al pasar el puntero y está disponible para el lector de pantalla.",
      "En Datos y foto completa código, nombre y presentación. Usa Subir imagen para la fotografía; Quitar foto retira su referencia del modelo.",
      "En Receta captura cantidades por vela de los insumos normales. Energía y trabajo muestran Automático desde el lote.",
      "Revisa Asistente de esencia y elige Esencia para dosis sugerida. Pulsa Aplicar dosis sugerida según cera para copiar los ml a la esencia seleccionada. El selector muestra insumos en ml: elige el correcto.",
      "En Calculadora de lote registra las velas hechas juntas, los dos tiempos activos y el consumo total. El reposo de 24 horas es pasivo y cuesta $0; no se suma como trabajo cobrable.",
      "Revisa Precio calculado (solo lectura) y Precio final (MXN). Escribir un importe activa Personalizado. Volver al automático restaura el redondeo actual. Revisa los avisos de costo y margen antes de guardar.",
      "Pulsa Guardar modelo. Desactivar está en el menú … de la tarjeta y mantiene su confirmación; después revisa la mezcla en Mayoreo y equilibrio.",
    ],
    `VEL-01 mediana Tarjeta usa 30 g de parafina y 0.15 ml de esencia premium. Su lote de 3 velas usa 6 + 10 minutos activos y 0.10 kWh. Cada vela recibe ${lot.minutes.toDecimalPlaces(6)} min; el costo completo es ${money(first.cost)}. VEL-02 chica caja usa 20 g de cera de coco y un lote de 5 velas: cuesta ${money(second.cost)}.`,
    [
      f(
        "Gotas sugeridas = gramos de cera ÷ 100 × Máx. gotas / 100 g de cera. Mililitros = gotas ÷ Gotas por ml.",
      ),
      p(
        "Con 10 gotas por 100 g y 20 gotas/ml, 30 g sugieren 3 gotas = 0.15 ml. El asistente es una ayuda de captura; confirma que la dosificación sea apropiada para tus materiales.",
      ),
      p(
        "Subir imagen admite JPG/PNG/WebP hasta 5 MB desde la app. Cloudinary aloja el archivo. Quitar o reemplazar la referencia no borra la imagen remota; el administrador puede limpiar imágenes huérfanas en Cloudinary. VEL-03 y VEL-04 están marcados Referencia editable: adapta receta y lote a tu producción.",
      ),
      callout(
        "Tarjeta compacta y ojo de catálogo",
        "La tarjeta muestra miniatura (o Sin foto), código discreto, nombre, presentación cuando existe y el precio final como único importe principal. Sólo los personalizados llevan una etiqueta pequeña; el automático no necesita pastilla. El chevron Ver detalle abre costo, precio calculado, diferencia del personalizado, orden, instrucciones de edición y requisitos de publicación. Empieza cerrado. La comparación no repite el precio final que ya ves arriba. Comparativa del catálogo también empieza cerrada y se abre tocando su título; la tabla conserva su contenido.",
      ),
      p(
        "Catálogo junto al ojo indica la publicación: abierto significa visible y tachado significa oculto. Si cumple los requisitos, un toque alterna el estado y lo guarda. Si falta foto válida, presentación, precio positivo u otro requisito de las guardas actuales, el ojo sigue siendo operable: muestra la lista de faltantes sin publicar y ofrece el lápiz Editar receta. No hace falta leer advertencias permanentes en cada tarjeta; el checklist completo también está en Ver detalle. Si editas un modelo visible y lo dejas incompleto, se mantiene la guarda existente: completa los datos u ocúltalo antes de guardar.",
      ),
      callout(
        "Precio calculado, final y personalizado",
        "Precio calculado es la referencia de la receta sin IVA: costo ÷ (1 − margen); conserva sus centavos y no se edita. Precio final es tu precio de venta sin IVA. Automático redondea hacia arriba al siguiente múltiplo de $1, $5 o $10, antes del IVA; un múltiplo exacto no sube. Por defecto se usa $5. Un calculado de $21.27 queda en $22, $25 o $30 respectivamente. Cambios en insumos, receta, lote o margen recalculan el automático. Escribir Precio final (MXN) activa Personalizado: ese importe sin IVA queda fijo aunque cambien esos datos o el redondeo. Volver al automático elimina la personalización. Guarda el modelo para conservar la elección.",
      ),
      p(
        "En el editor, Personalizado $25.00 · Calculado $21.27 (+$3.73) compara el precio elegido con la referencia actual; el signo + indica que cobras más y el signo − que cobras menos. Es un ejemplo de lectura, no otro precio precargado. Si el precio sin IVA queda bajo costo o el margen efectivo queda por debajo del Margen inicial de Parámetros, usado como mínimo, aparece una advertencia antes de guardar. Puedes guardar de todos modos: revisa la rentabilidad. En el Cotizador los automáticos respetan el margen elegido y los personalizados mantienen su base sin IVA. El impuesto se suma encima de ambos: nunca se extrae del precio final. Los KPI muestran utilidad y margen efectivos sin IVA; la utilidad del desglose de receta es sólo la referencia calculada.",
      ),
      callout(
        "Publicar para clientes",
        "Ver catálogo público abre /catalogo sin inicio de sesión. En Datos y foto completa Descripción para clientes (opcional) y Orden en catálogo público. Desde la tarjeta usa Catálogo; en el editor también puedes activar Visible en catálogo público y guardar. La publicación exige fotografía, presentación y precio de menudeo mayor que $0.00; el panel indica qué falta. Los modelos nuevos y las copias empiezan ocultos.",
      ),
      p(
        "El catálogo muestra nombre, foto, presentación, descripción escrita por ti y precio final de venta sin IVA: personalizado o automático con el margen y redondeo iniciales. Usa el orden numérico; si coincide, se ordena por nombre. Ocultar o desactivar elimina su documento público. Después de cambiar insumos, margen o redondeo, pulsa Actualizar catálogo público: recalcula precios y retira modelos que ya no cumplan los requisitos. La fecha indica la última actualización publicada; la lista de resultados avisa de los omitidos.",
      ),
      p(
        "El visitante sólo consulta la colección separada publicCatalog y no puede leer modelos ocultos, recetas, insumos, márgenes, clientes ni cotizaciones. La página permite buscar por nombre y ordenar por precio. Pedir por WhatsApp aparece sólo si configuraste un número válido en Parámetros; abre el mensaje preparado y la persona decide enviarlo. La descripción vacía se conserva vacía.",
      ),
    ],
  ),
  moduleSection(
    "cotizador",
    "4.3. Cotizador — Un pedido, varios modelos",
    "Prepara una propuesta completa para un cliente y separa tus cifras internas de la salida comercial.",
    "Modelos distintos, cantidad entera de cada uno, Margen bruto, IVA, Cliente (opcional) y Notas para el cliente.",
    "Los cuatro resultados unitarios del modelo inspeccionado y seis resultados globales: inversión, utilidad, subtotal, IVA, recargo e insumos únicos del pedido.",
    [
      "Elige Modelo de vela 1 y su cantidad, siempre entera y mayor a cero.",
      "Pulsa Agregar modelo para sumar uno distinto. Los anteriores se colapsan y el nuevo queda abierto; una fila cerrada resume nombre, piezas e importe sin IVA.",
      "Usa Expandir modelo o Contraer modelo. Quitar modelo retira ese renglón, pero no permite borrar el último. Con más de tres modelos sólo la lista tiene scroll interno.",
      "Elige Margen bruto e IVA. La suma de piezas sugiere una tarifa, pero no cambia el margen sola. Para aplicarla pulsa Aplicar tarifa seguido del nivel, por ejemplo Aplicar tarifa Mayoreo.",
      "Revisa las diez tarjetas. Abrir un modelo actualiza las cuatro unitarias y la tabla inferior. Modelo del desglose también cambia la inspección. Contraer conserva el último modelo inspeccionado.",
      "Selecciona el cliente si corresponde, escribe notas y revisa Vista cliente.",
      "Pulsa Guardar cotización para asignar folio. El botón se deshabilita para ese contenido ya guardado; si editas el pedido aparece una propuesta SIN GUARDAR.",
      "Usa PDF para descargar o WhatsApp para abrir el mensaje. Envía tú desde WhatsApp. Las acciones permanecen al pie de la pantalla.",
    ],
    `Diez VEL-01 y cinco VEL-02 suman 15 piezas. Al 30% de margen e IVA cero, subtotal y total son ${money(firstSale.total.times(10).plus(secondSale.total.times(5)))}. Se sugiere Medio Mayoreo (25%), sin aplicarlo automáticamente. Diez VEL-01 solas al 30% e IVA cero suman ${money(firstSale.total.times(10))}.`,
    [
      table(
        ["KPI", "Qué significa"],
        [
          [
            "Costo por vela",
            "Modelo inspeccionado: materiales + empaque + trabajo. Su código aparece cuando hay varios modelos.",
          ],
          [
            "Utilidad por vela",
            "Precio sin IVA menos costo del modelo inspeccionado.",
          ],
          [
            "Precio sin IVA",
            "Precio final de venta del modelo inspeccionado: base sin IVA, automática o personalizada.",
          ],
          [
            "IVA por vela",
            "Precio sin IVA × tasa de IVA del modelo inspeccionado.",
          ],
          [
            "Inversión del pedido",
            "Suma de costo por vela × cantidad de todos los modelos.",
          ],
          [
            "Utilidad del pedido",
            "Suma de utilidad por vela × cantidad de todos los modelos.",
          ],
          [
            "Subtotal del pedido",
            "Suma de precio sin IVA × cantidad de todos los modelos.",
          ],
          [
            "IVA del pedido",
            "Suma de IVA por vela × cantidad de todos los modelos.",
          ],
          [
            "Recargo sobre costo",
            "Utilidad del pedido ÷ inversión del pedido. Si el costo es cero muestra 0%.",
          ],
          [
            "Insumos activos",
            "Insumos únicos con cantidad positiva. Desembolso inicial suma cada precio de compra una sola vez, aunque se comparta entre modelos.",
          ],
        ],
      ),
      callout(
        "El IVA se suma sólo si lo seleccionas",
        "Subtotal = suma de precio final sin IVA × cantidad. IVA = subtotal × tasa seleccionada. Total = subtotal + IVA. Con 0% no se suma nada y el impuesto se muestra en $0.00. Por ejemplo, una base de $50.00 al 16% da $8.00 de IVA y $58.00 a pagar; al 0% son $50.00. Utilidad, margen efectivo y recargo usan el subtotal sin IVA: no bajan al seleccionar impuesto. Las cotizaciones ya guardadas conservan sus cifras capturadas.",
      ),
      callout(
        "Confidencialidad de tu propuesta",
        "PDF y WhatsApp excluyen costos, recetas, margen y utilidad. Sí muestran nombres, presentaciones, notas y datos de cliente que capturaste: no escribas información interna en esos campos. PDF es una propuesta comercial, no una factura fiscal.",
      ),
      p(
        "Con un modelo, el hero destaca PRECIO FINAL POR VELA y el total por piezas. Con varios, destaca TOTAL DEL PEDIDO y muestra el precio por vela del modelo inspeccionado. Cambiar la inspección no cambia el pedido. Las filas de insumos en cero pueden ocultarse con Ocultar insumos en 0.",
      ),
    ],
  ),
  moduleSection(
    "mayoreo",
    "4.4. Mayoreo y equilibrio — Tarifas y metas",
    "Planea precios por volumen y cuántas velas vender para cubrir gastos y alcanzar la utilidad que buscas.",
    "Nombre, rango, Margen % y Uso de los niveles; gastos mensuales; Utilidad que quieres alcanzar (MXN); Canal de la mezcla y Mezcla % por modelo.",
    "Recargo, descuento frente a menudeo, precios por nivel, gasto total, contribución y precio ponderados, equilibrio y meta de ventas.",
    [
      "Revisa Niveles de venta. Menudeo es la base y hereda el margen inicial de Parámetros.",
      "Mantén rangos continuos desde una pieza; el último termina en Sin límite. Agregar nivel permite extenderlos.",
      "Cada margen de volumen debe ser menor que el anterior y Menudeo. Si aparece Los márgenes deben disminuir al aumentar el volumen, corrige la escala.",
      "En Gastos fijos de casa registra sólo la proporción de tu emprendimiento; Agregar gasto permite otro concepto.",
      "En Tu meta mensual captura la utilidad deseada, el canal y la mezcla de modelos activos hasta sumar 100%. La alerta indica Falta o Sobra.",
      "Revisa los resultados y pulsa Guardar ajustes cuando no haya alertas.",
    ],
    `Los gastos iniciales suman ${money(fixed)}: $200 servicios, $200 traslados y $100 datos móviles. La mezcla 30% / 40% / 20% / 10%, canal Menudeo, margen 30% y meta $3000 da equilibrio de ${mix.pe.units} velas y meta de ${mix.goal.units} velas.`,
    [
      table(
        ["Nivel inicial", "Piezas", "Margen bruto"],
        seedV4.pricingTiers.map((t) => [
          t.name,
          `${t.minQty}–${t.maxQty ?? "sin límite"}`,
          pct(t.isRetailBase ? settings.defaultMarginPct : t.marginPct),
        ]),
      ),
      f(
        "Equilibrio (velas) = redondear hacia arriba [gastos fijos ÷ utilidad por vela]. Meta (velas) = redondear hacia arriba [(gastos fijos + utilidad meta) ÷ utilidad por vela].",
      ),
      p(
        "La mezcla usa el costo ponderado por porcentaje de ventas y el margen del canal elegido. El total se redondea hacia arriba a velas enteras; las piezas distribuidas por modelo se muestran con dos decimales y no son un plan entero de producción. Sin contribución indica que la utilidad no es positiva.",
      ),
      p(
        `Con ${money(fixed)} de gastos, VEL-01 a Menudeo necesita ${breakEven(fixed, first.cost, "0.3").units} velas para equilibrio. Consulta MC ponderado, Precio ponderado, Punto de equilibrio, Meta de ventas, la tabla Punto de equilibrio por modelo y los gráficos Precio final por nivel y Velas para cubrir gastos.`,
      ),
    ],
  ),
  moduleSection(
    "resumen",
    "4.5. Resumen — De los costos a las decisiones",
    "Explica qué compone tu costo y compara modelos sin cambiar sus recetas.",
    "El selector Modelo activo. El margen e IVA vigentes vienen del espacio de trabajo.",
    "Composición por categoría, comparación del catálogo y simulación de márgenes del 15% al 50% en pasos de cinco puntos.",
    [
      "Elige Modelo activo.",
      "Revisa ¿Qué compone tu costo? y Costos del catálogo. Las tablas permiten leer las cifras sin depender del color.",
      "En Composición de, seguido del nombre de tu modelo, consulta costo, porcentaje, utilidad y precio por categoría.",
      "En Explora tu margen compara alternativas. Activo marca el margen vigente; la tabla es de consulta y no guarda una tarifa.",
    ],
    `VEL-01 tiene ${money(first.categories["Insumos directos"])} de directos, ${money(first.categories.Empaque)} de empaque y ${money(first.categories["Costos indirectos"])} de indirectos: costo completo ${money(first.cost)}. Al 30%, su precio sin IVA es ${money(first.price)}. Se conserva precisión completa; sumar cifras ya redondeadas puede diferir unos centavos.`,
  ),
  moduleSection(
    "cotizaciones",
    "4.6. Cotizaciones — Historial de propuestas",
    "Conserva lo ofrecido aunque cambien compras o recetas.",
    "Folio exacto, Estado y Cliente para filtrar; nuevo estado de una propuesta guardada.",
    "Listado por fecha descendente, de 25 en 25; totales del snapshot y nuevos folios al duplicar.",
    [
      "Escribe el Folio exacto, elige Estado y/o Cliente y pulsa Filtrar. El folio no admite coincidencia parcial.",
      "Usa Cargar siguientes 25 cuando haya más resultados.",
      "Elige BORRADOR, ENVIADA, ACEPTADA o CANCELADA en la fila. Cambiar el estado no envía mensajes ni cobra un pedido.",
      "Abre Inspeccionar para el desglose interno por modelo, cantidades, costo y utilidad. Usa Vista cliente o PDF para la salida comercial.",
      "Duplicar conserva la propuesta comercial pasada y guarda otra con nuevo folio. Para condiciones actuales prepara un pedido nuevo en el Cotizador.",
    ],
    "Guarda el pedido con VEL-01 y VEL-02: recibe un folio COT-YYYY-NNNN. Si luego aumenta la parafina, ese total no cambia. El catálogo v4 no incluye cotizaciones; el ejemplo aparece cuando guardas tu primera propuesta.",
    [
      callout(
        "Qué es un snapshot congelado",
        "Es la copia de modelos, cantidades, precios, desglose interno, cliente, identidad y notas al guardar. En el historial sólo cambia el estado. Actualizar después un teléfono o el nombre del negocio tampoco reescribe propuestas anteriores.",
      ),
    ],
  ),
  moduleSection(
    "compras",
    "4.7. Lista de compras — Del pedido a la tienda",
    "Reúne los materiales de uno o varios pedidos, descuenta lo que ya tienes y calcula cuántas presentaciones completas comprar. Es una planeación interna; no cambia precios de venta ni cotizaciones.",
    "Modelos y velas a fabricar, cotizaciones por importar, colchón de 0%, 5% o 10%, Ya tengo por material y marcas del carrito. Consumibles y merma es una sección opcional, apagada al empezar.",
    "Cantidades exactas por material único, faltante, paquetes redondeados hacia arriba, sobrante, costo consumido y desembolso de compra. Trabajo y energía se muestran aparte como recursos de producción.",
    [
      "Abre Lista de compras en la barra lateral para trabajar sin una cotización. Pulsa Agregar modelo, elige del catálogo y captura Velas a fabricar. Puedes sumar producción adicional para stock o bazar.",
      "Desde el Cotizador, pulsa Insumos a comprar al pie. Verás Desde cotizador actual; el borrador conserva modelos, cantidades, cliente, notas, margen e IVA al volver. Su recuperación temporal depende de esta pestaña del navegador.",
      "Desde Cotizaciones, usa Ver insumos por comprar en una fila. Para agrupar, marca filas o Seleccionar visibles y pulsa Calcular insumos a comprar. Los folios aparecen como chips; su × retira ese origen completo. Filtrar limpia la selección del historial.",
      "También puedes pulsar Importar cotizaciones dentro de la lista. Filtra por Aceptada, Enviada o Borrador y marca propuestas. Seleccionar todas las aceptadas recorre explícitamente las páginas de 25; puedes detener la selección automática. Importar seleccionadas incorpora cada cotización una sola vez.",
      "Ajusta cantidades en los orígenes importados si deseas fabricar más o menos: esto sólo modifica la planeación local. La receta sigue siendo la del origen; para otra receta usa un modelo adicional del catálogo. Limpiar todo vacía la lista, existencias, colchón y marcas; no borra documentos.",
      "Elige el colchón y captura Ya tengo en la unidad de cada fila. Cubierto significa que las existencias cubren la cantidad con colchón: no hace falta comprar paquetes de ese material. Abre el nombre para ver qué modelos aportan a su cantidad.",
      "Marca el carrito cuando compres un material. La fila se tacha y sube Progreso de compra; marcar no cambia los importes del plan. Si cambias dosis, cantidades, colchón, existencias o presentación, revisa las marcas: dejan de aplicarse cuando cambia el requerimiento de esa fila.",
      "Abre Plan de producción (Costos indirectos no comprables) para revisar trabajo, energía y lotes. Copiar para WhatsApp copia una lista interna con precios de compra: pégala tú en tu conversación de compras. Imprimir / Guardar PDF abre la impresión clara con casillas vacías, sin navegación ni firma.",
    ],
    "Diez VEL-01 necesitan 300 g de parafina: 1 paquete de 1000 g cuesta $98 y deja 700 g. La esencia premium requiere 1.5 ml: 1 frasco de 20 ml cuesta $80 y deja 18.5 ml. Diez tarjetas necesitan 1 paquete de 12 por $50, con 2 sobrantes. Al añadir 15 VEL-02 se consolidan 25 etiquetas, 25 pabilos y 3 ml de esencia premium; no compras dos veces el mismo frasco.",
    [
      table(
        ["Resultado", "Cómo leerlo"],
        [
          [
            "Desembolso estimado en tienda",
            "Suma paquetes completos × precio actual de compra. Incluye consumibles sólo al activar su sección. No incluye IVA adicional de compra, envío ni descuentos que no estén capturados en el catálogo.",
          ],
          [
            "Costo proporcional consumido",
            "Material exacto × costo por unidad de compra, sin colchón. No incluye mano de obra ni energía; no equivale al costo completo de la cotización.",
          ],
          [
            "Insumos por comprar",
            "Materiales con faltante aún no tachados, frente al total de materiales requeridos visibles. Los cubiertos no necesitan compra.",
          ],
          [
            "Paquetes a comprar",
            "Presentaciones completas del plan. El sobrante incluye las existencias que ya tenías; no es un conteo de inventario actualizado.",
          ],
          [
            "Tiempo activo estimado",
            "Minutos activos prorrateados por vela, mostrados en horas y minutos redondeados hacia arriba. Lotes sugeridos sí se redondea hacia arriba por modelo y versión; trabajo y energía no se cobran como lotes completos.",
          ],
          [
            "Progreso de compra",
            "Filas con faltante tachadas / filas con faltante. Las casillas se imprimen vacías aunque hayas marcado la pantalla.",
          ],
        ],
      ),
      f(
        "Cantidad exacta = suma de dosis por vela × piezas. Con colchón = exacta × (1 + colchón). Faltante = máximo de 0 y (con colchón − ya tengo). Paquetes = redondear hacia arriba (faltante ÷ cantidad comprada).",
      ),
      callout(
        "Receta guardada, compra de hoy",
        "La compra usa el precio y la presentación actuales de Lista Maestra, aunque la cotización conserve otros importes. Las recetas distintas del mismo modelo se calculan por versión y sus materiales se suman sin sustituir una por otra. Un insumo inactivo muestra aviso; si falta un insumo o su unidad no se puede convertir, corrige el catálogo antes de copiar o imprimir.",
      ),
      p(
        "Las nuevas cotizaciones guardan receta, unidades y lote. Las anteriores conservan sus dosis efectivas; si no guardaron tamaño de lote, el número de lotes usa el tamaño actual con aviso, o aparece No disponible si el modelo ya no existe. Sus minutos y energía guardados no se sustituyen por los actuales. Las conversiones de compra compatibles son g/kg, ml/L y min/hr; no se convierte una pieza a mililitros.",
      ),
      p(
        "La lista, Ya tengo y las marcas se guardan sólo en este navegador mediante localStorage: cero escrituras en Firestore y ninguna nueva colección. No se comparten entre las dos usuarias ni forman parte del respaldo JSON. Catálogo y cotizaciones reutilizan la caché; las páginas adicionales se leen sólo al solicitarlas o al seleccionar todas las aceptadas. Las compras no se registran automáticamente como nuevos insumos.",
      ),
    ],
  ),
  moduleSection(
    "clientes",
    "4.8. Clientes — Tu directorio",
    "Evita repetir datos de contactos frecuentes y permite consultar sus propuestas.",
    "Nombre, WhatsApp (con código de país), Correo electrónico y Notas.",
    "Filtrado por nombre, teléfono o correo y enlace al historial del cliente.",
    [
      "Pulsa Nuevo cliente y captura Nombre. Teléfono, correo y notas son opcionales.",
      "Pulsa Guardar cliente. Usa Buscar cliente para localizarlo y Editar para actualizarlo.",
      "Cotizaciones junto al nombre abre el historial filtrado por ese cliente.",
      "Eliminar retira al cliente tras pedir confirmación. Sus cotizaciones y los datos guardados en ellas se conservan.",
    ],
    "El conjunto inicial no trae clientes. Registra tu primer contacto real y selecciónalo en un pedido con VEL-01. Sus datos quedan en el snapshot de esa propuesta; no confundas este ejemplo de uso con un cliente precargado.",
  ),
  moduleSection(
    "parametros",
    "4.9. Parámetros — Identidad, cálculo y respaldo",
    "Define identidad comercial, condiciones iniciales y copias de seguridad.",
    "Nombre comercial (opcional), logo, WhatsApp de pedidos (opcional), Notas por defecto de la cotización, Margen inicial, IVA inicial, Redondeo del precio final, Gotas por ml y Máx. gotas / 100 g de cera.",
    "Condiciones iniciales de nuevas propuestas, dosis sugerida de esencia y validación de respaldos antes de restaurar.",
    [
      "Completa Identidad del negocio. Subir imagen permite un logo; Quitar logo retira su referencia.",
      "WhatsApp de pedidos usa sólo dígitos con código de país, de 8 a 15 dígitos, sin + ni espacios. Si es inválido, Guardar parámetros se bloquea con un aviso. Déjalo vacío para ocultar el botón de pedidos. Al guardar se copian únicamente nombre comercial, logo, WhatsApp y fecha a la configuración pública; las notas para cotizaciones siguen siendo internas.",
      "Elige Margen inicial (10% a 70%, de cinco en cinco) e IVA inicial (0%, 8% o 16%). Aquí no se editan esas listas: los niveles comerciales se ajustan en Mayoreo y equilibrio.",
      "Elige Redondeo del precio final: Al peso ($1), A $5 o A $10. El valor inicial es A $5. Pulsa Guardar parámetros para recalcular los modelos automáticos; los personalizados no cambian. Después pulsa Actualizar catálogo público en Modelos para republicar precios. Las cotizaciones ya guardadas conservan sus importes.",
      "Revisa Gotas por ml y Máx. gotas / 100 g de cera. Gotas por ml debe ser mayor a cero. Pulsa Guardar parámetros; el margen base debe seguir siendo compatible con los márgenes por volumen.",
      "Pulsa Descargar respaldo para el JSON completo y guárdalo de forma privada.",
      "Para recuperar datos, usa Seleccionar JSON (hasta 30 MB). Revisa fecha y resumen; escribe RESTAURAR y pulsa Confirmar restauración. Antes descarga otra copia y mantén conexión.",
      "Exportar libro Excel (.xlsx) genera las seis hojas originales con fórmulas: Cotizador de Velas, Catálogo de Modelos, Mayoreo y Punto de Equilibrio, Lista Maestra de Insumos, Resumen y Gráficos y Parámetros.",
    ],
    "Inicialmente hay margen 30% (también mínimo para advertir sobre personalizados), IVA 0%, redondeo a $5, 20 gotas/ml y 10 gotas por 100 g. Nombre, logo y notas empiezan vacíos. JSON incluye catálogo, parámetros, clientes, cotizaciones y contador; Excel es un libro editable y no sustituye ese respaldo completo.",
    [
      callout(
        "Qué hace realmente restaurar",
        "Actualiza registros por identificador, añade faltantes y conserva los documentos ausentes del archivo. No vacía el sistema ni cambia snapshots existentes: cualquier conflicto detiene la restauración. Firebase escribe por lotes, no en una operación global. Evita ediciones simultáneas y conserva el archivo para repetirlo si se interrumpe.",
      ),
      p(
        "El respaldo no incluye archivos binarios de fotos, cuentas de acceso, permisos de Firebase, tema, la planeación local de Lista de compras ni los documentos derivados de publicCatalog. Las imágenes siguen dependiendo de Cloudinary; cuentas y permisos se administran por separado. Después de restaurar, pulsa Actualizar catálogo público para aplicar la visibilidad y precios recuperados.",
      ),
      p(
        "Cargar datos iniciales del Excel (v4) sólo sirve en un espacio vacío. Si ya hay información muestra Los datos iniciales ya existen. No se sobrescribió información. No es un botón para reiniciar el catálogo.",
      ),
    ],
  ),
];
