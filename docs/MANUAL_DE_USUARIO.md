# Velas artesanales — Estudio de Costos

## Manual de Usuario y Operación

<!-- Generado desde cotizador-velas-app/src/manual/content.ts. Edita esa fuente y ejecuta npm run manual:generate. -->

Índice

- [1. Portada e introducción](#introduccion)
- [2. Simbología y guía visual del panel](#simbologia)
- [3. Procesos y lógica en cuatro diagramas](#diagramas)
- [4. Guía paso a paso por módulo](#modulos)
- [4.1. Insumos — Lista Maestra](#insumos)
- [4.2. Modelos — Catálogo, recetas y lotes](#modelos)
- [4.3. Cotizador — Un pedido, varios modelos](#cotizador)
- [4.4. Mayoreo y equilibrio — Tarifas y metas](#mayoreo)
- [4.5. Resumen — De los costos a las decisiones](#resumen)
- [4.6. Cotizaciones — Historial de propuestas](#cotizaciones)
- [4.7. Lista de compras — Del pedido a la tienda](#compras)
- [4.8. Clientes — Tu directorio](#clientes)
- [4.9. Parámetros — Identidad, cálculo y respaldo](#parametros)
- [5. Rutinas recomendadas y preguntas frecuentes](#rutinas)
- [6. Glosario rápido](#glosario)

<a id="introduccion"></a>


## 1. Portada e introducción

Una guía para las dos emprendedoras que comparten el taller: conocer lo que invierten, preparar propuestas y decidir con números claros. Empiecen por sus compras, revisen las recetas y terminen con una cotización que el cliente pueda entender.

> **La regla de oro.** Edita únicamente los controles del formulario: cantidades, inputs y selectores. Editable y Referencia editable son pistas visuales, no botones. Costos, utilidades, precios por volumen y equilibrio se recalculan en las vistas correspondientes; guarda el formulario para conservar tus cambios. Las cotizaciones ya guardadas mantienen su información original.

#### Antes del primer pedido

1. Entra con Correo electrónico y Contraseña usando Entrar al estudio, o Continuar con Google. Tu cuenta debe estar habilitada y tener correo verificado.
2. Si recibes un enlace de verificación, ábrelo en tu correo y vuelve a entrar. Habilitar cuentas se administra en Firebase; no hay una pantalla de permisos dentro de los módulos.
3. Si ves Tu estudio comienza aquí, pulsa Cargar datos iniciales del Excel (v4). Incluye 18 insumos, cuatro modelos, seis gastos fijos y cuatro niveles. No carga clientes, proveedores ni fotografías ficticios.
4. Comprueba tus compras y lotes antes de ofrecer precios. Los ejemplos de esta guía usan los datos iniciales v4; tus cifras pueden cambiar al editar el catálogo.

Todos los importes están en MXN. El motor conserva precisión completa y la pantalla muestra centavos. Multiplicar a mano un precio unitario ya redondeado puede diferir unos centavos del total calculado.

<a id="simbologia"></a>


## 2. Simbología y guía visual del panel

#### Navegación de la aplicación

| Ícono lucide-react | Sección y ruta | Para qué lo abres |
| --- | --- | --- |
| Calculator | Cotizador · / | Prepara pedidos con uno o varios modelos. |
| Shapes | Modelos · /modelos | Configura recetas, lotes y fotografías. |
| Package | Insumos · /insumos | Mantén las compras y sus costos unitarios. |
| ChartNoAxesCombined | Mayoreo y equilibrio · /mayoreo-equilibrio | Ajusta tarifas, gastos, mezcla y metas. |
| ChartPie | Resumen · /resumen | Compara costos y explora márgenes. |
| History | Cotizaciones · /cotizaciones | Consulta propuestas guardadas y sus estados. |
| ShoppingBag | Lista de compras · /compras | Calcula materiales, paquetes y desembolso para producir. |
| Users | Clientes · /clientes | Registra contactos y consulta sus cotizaciones. |
| Settings | Parámetros · /parametros | Configura tu negocio y respalda los datos. |
| BookOpen | Manual de uso · /manual | Consulta, busca e imprime esta guía. |

| Ícono / control | Lectura y acción |
| --- | --- |
| Moon | Modo oscuro cambia todo el panel. Sun / Modo claro permite volver. Se guarda en este navegador; en la primera visita sigue la preferencia del equipo. |
| WifiOff | Sin conexión: consulta información previamente cargada. Conectada — Tu trabajo, bien guardado indica conexión del navegador, no garantiza que todas las escrituras estén sincronizadas. |
| LogOut | Cerrar sesión termina tu acceso. En la prueba local se llama Salir del modo de prueba. |
| Plus | Agregar modelo incorpora uno distinto al pedido y abre su editor. |
| ChevronDown | Expandir modelo abre el acordeón. ChevronUp / Contraer modelo lo cierra; sólo uno está abierto a la vez. |
| Trash2 | Quitar modelo retira el renglón actual. Se deshabilita si sólo queda uno. |
| Download | PDF descarga la propuesta comercial; puede ser preliminar con SIN GUARDAR. |
| MessageCircle | WhatsApp abre un mensaje preparado. Tú lo revisas y lo envías desde WhatsApp. |
| Save | Guardar cotización conserva la propuesta y le asigna folio. |
| Pencil | Editar receta o Editar abre el formulario del registro. |
| Eye | En Modelos, Catálogo con ojo abierto indica publicación visible; EyeOff indica oculto. Si faltan datos muestra requisitos sin cambiar el estado. |
| Ellipsis | Más acciones de una tarjeta: Duplicar y Desactivar. |
| Archive | Desactivar retira un modelo o insumo activo, con las mismas confirmaciones y validaciones. |
| ClipboardCopy | Copia texto al portapapeles; no envía mensajes. |
| ArrowLeft | Volver al cotizador conserva el borrador y la lista según el flujo existente. |
| Copy | En el menú … de Modelos abre una copia editable; en Cotizaciones, Duplicar guarda el snapshot comercial con un folio nuevo. |
| Upload | Subir imagen admite JPG, PNG o WebP de hasta 5 MB para foto o logo. |
| Search | Buscadores de catálogo y directorio; el historial usa Folio exacto y Filtrar. |
| ShoppingBag | Insumos a comprar lleva el borrador a Lista de compras. En Cotizaciones, Ver insumos por comprar o Calcular insumos a comprar agrupa propuestas sin modificarlas. |

Las acciones de símbolo claro usan sólo icono, tooltip al pasar el puntero y nombre accesible. El lápiz edita, + agrega, Copy duplica, ClipboardCopy copia al portapapeles, Archive desactiva, Trash2 quita y los chevrons abren o cierran detalle. En Modelos, Eye/EyeOff y la palabra Catálogo muestran la visibilidad. … abre acciones secundarias; Escape cierra ese menú y devuelve el foco, y las flechas recorren sus opciones. Guardar, confirmar, eliminar definitivamente y las acciones cuyo resultado necesita explicación conservan su palabra. Los nombres de navegación y estados importantes también permanecen.

#### Etiquetas y colores

| Elemento | Cómo interpretarlo |
| --- | --- |
| Editable | Controles de captura que puedes modificar; los resultados calculados se leen. |
| Referencia editable | VEL-03 y VEL-04 son referencias iniciales para adaptar, no recetas que debas aceptar sin revisar. |
| Hero Card café | Resultado principal: PRECIO FINAL POR VELA con un modelo o TOTAL DEL PEDIDO con varios. |
| SIN GUARDAR | Aún no hay folio definitivo. También aparece en PDF o WhatsApp preliminares. |
| COT-YYYY-NNNN | Folio de producción, por ejemplo COT-2026-0001. En el modo local los folios son DEMO. |
| Activo | En Explora tu margen señala la fila que coincide con el margen actual. |
| Filas atenuadas | Insumos con cantidad cero para el modelo. Ocultar insumos en 0 permite retirarlos de la tabla. |
| Escala cálida de costos | Por insumo y por vela: menos de $1 usa el tono bajo; desde $1 y antes de $5, el medio; desde $5, el alto. El color no es un error. |
| Alerta roja | Corrige el mensaje antes de guardar. En mayoreo, Los márgenes deben disminuir al aumentar el volumen y La mezcla de ventas debe sumar 100% bloquean Guardar ajustes. |
| Cambios guardados | Confirma una operación terminada. Si falla, la alerta explica el problema. |

#### Archivos según el propósito

| Acción en Parámetros | Resultado |
| --- | --- |
| Descargar respaldo | JSON con catálogo, parámetros, clientes, cotizaciones y contador; contiene información interna. |
| Seleccionar JSON / Confirmar restauración | Valida el archivo y pide escribir RESTAURAR antes de recuperar datos. |
| Exportar libro Excel (.xlsx) | Seis hojas con fórmulas para trabajar fuera del panel; no sustituye el respaldo JSON completo. |

<a id="diagramas"></a>


## 3. Procesos y lógica en cuatro diagramas

#### Diagrama 1 — Arquitectura del flujo de información

Las compras alimentan recetas y lotes. El cotizador congela la propuesta al guardarla. Lista de compras recibe el borrador o agrupa cotizaciones: conserva sus recetas y toma precios y presentaciones actuales de Lista Maestra.

```mermaid
flowchart TD
  insumos["Insumos · Lista Maestra · Compra, unidad y precio total"]
  modelos["Modelos · Recetas + Calculadora de lote"]
  cotizador["Cotizador · Pedido con uno o varios modelos"]
  historial["Cotizaciones · Snapshot congelado + folio"]
  salidas["Salidas para cliente · PDF sin costos / WhatsApp"]
  compras["Lista de compras · Borrador o varias cotizaciones · Receta guardada + compra actual"]
  insumos --> modelos
  modelos --> cotizador
  cotizador --> historial
  historial --> salidas
  cotizador --> compras
  historial --> compras
```

#### Diagrama 2 — Ciclo de cotización multi-modelo

Cada modelo nuevo queda abierto en el acordeón. Cuatro KPI siguen al modelo inspeccionado; los otros seis resumen el pedido.

```mermaid
flowchart TD
  elegir["Seleccionar Modelo 1 · Elegir modelo y cantidad"]
  agregar["+ Agregar modelo · Colapsa el anterior; abre el nuevo"]
  condiciones["Margen bruto e IVA · La tarifa sugerida se aplica a mano"]
  revisar["Revisar los 10 KPI · 4 unitarios + 6 del pedido"]
  guardar["Guardar cotización · Asigna folio y congela la propuesta"]
  compartir["PDF / WhatsApp · Revisar primero Vista cliente"]
  elegir --> agregar
  agregar --> condiciones
  condiciones --> revisar
  revisar --> guardar
  guardar --> compartir
```

#### Diagrama 3 — Cómo se construye el precio

Se suman materiales, empaque y costos indirectos; se aplica el margen, se obtiene el precio final sin IVA y sólo después se suma la tasa elegida.

```mermaid
flowchart TD
  directos["Insumos directos · Cera, esencia, colorante, pabilo"]
  empaque["Empaque · Tarjeta, caja, etiqueta o recipiente"]
  indirectos["Costos indirectos · Trabajo y energía por lote; merma"]
  costo["Costo por vela · Suma de los tres bloques"]
  precio["Precio calculado sin IVA · Costo ÷ (1 − Margen)"]
  venta["Precio final sin IVA · Redondeo hacia arriba o personalizado"]
  impuesto["+ IVA · Precio final sin IVA × tasa elegida · Con 0% no se suma nada"]
  final["Total a pagar por vela · Precio final sin IVA + IVA"]
  directos --> costo
  empaque --> costo
  indirectos --> costo
  costo --> precio
  precio --> venta
  venta --> impuesto
  impuesto --> final
```

> VEL-01: $22.56 de costo con margen del 30% da $32.23 sin IVA. Costo × 1.30 da $29.33: es recargo del 30%, no margen del 30%. El motor usa precisión completa y redondea al mostrar.

#### Diagrama 4 — Producción por lote

El reposo ocurre entre vaciado y desmolde, pero no se cobra. Sólo se reparten los minutos de trabajo activo y el consumo del lote.

```mermaid
flowchart TD
  vaciado["Derretido y vaciado · 6 minutos activos · lote VEL-01"]
  reposo["Reposo / curado · 24 horas pasivas · costo $0"]
  empaque["Desmolde y empaque · 10 minutos activos"]
  reparto["Dividir entre 3 velas · (6 + 10) ÷ 3 = 5.333333 min / vela · 0.10 kWh ÷ 3 = 0.033333 kWh / vela"]
  vaciado --> reposo
  reposo --> empaque
  empaque --> reparto
  style reposo stroke-dasharray: 5 4
```

<a id="modulos"></a>


## 4. Guía paso a paso por módulo

Sigue este orden al configurar el taller. Después puedes entrar directamente a la pantalla que necesites. Los ejemplos son de los datos iniciales v4, no una promesa de precios futuros.

<a id="insumos"></a>


### 4.1. Insumos — Lista Maestra

#### ¿Para qué sirve?

Concentra las compras y sus costos unitarios. Un cambio de precio actualiza los cálculos nuevos, no las cotizaciones guardadas.

#### Qué capturas tú

Código, Nombre, Categoría, Unidad de compra, Cantidad comprada, Precio total de compra (MXN), Proveedor (opcional), Rol de sistema y Es cera (se suma en gramos).

#### Qué calcula sola la app

Costo unitario = precio total de compra ÷ cantidad comprada. La cabecera muestra inversión del catálogo, insumos activos y tres categorías.

#### Paso a paso

1. Abre Insumos. Usa Buscar insumos y Filtrar por categoría para ubicar una compra.
2. Pulsa Nuevo insumo o Editar junto al existente. Elige Insumos directos, Empaque o Costos indirectos.
3. Iguala la unidad de compra y de receta: si usarás gramos, captura un kilo como 1000 g. Un frasco de 20 ml se registra como 20 ml, no como una pieza.
4. Deja Rol de sistema en Ninguno para materiales normales. Energía (kWh) y Mano de obra (min) sólo admiten un insumo activo por rol; sus cantidades se obtienen del lote.
5. Pulsa Guardar insumo. Para retirar un material activo usa Desactivar y confirma. Si se usa en un modelo activo, la app bloquea la baja e indica los modelos afectados: primero cambia sus recetas.

#### Ejemplo con los datos iniciales v4

Parafina: $98 por 1000 g = $0.0980/g. Esencia aromática - Gama premium: $80 por 20 ml = $4/ml; Gama estándar: $40 por 20 ml = $2/ml. Una cantidad de compra errónea encarece todas las recetas que usan ese insumo.

> **Esencias y colorantes.** Estándar y Premium son insumos separados por su nombre. Colorante para cera es otro insumo, comprado en 8 pzas por $70. No hay un filtro especial de gamas ni agrupación automática por color; búscalos por nombre y respeta su unidad.

La cantidad comprada debe ser mayor a cero y el precio no negativo. Las ceras admiten g o kg. La receta usa la unidad del insumo; no hay conversión general automática de todas las dosis. El asistente de esencia sí convierte los kg de cera a g para sugerir gotas.

<a id="modelos"></a>


### 4.2. Modelos — Catálogo, recetas y lotes

#### ¿Para qué sirve?

Define qué lleva cada vela y reparte trabajo y energía entre las velas de un lote.

#### Qué capturas tú

Código, Nombre, Presentación, fotografía opcional, dosis de receta, Velas por lote, Minutos de derretido y vaciado, Minutos de desmolde y empaque y Consumo del lote (kWh).

#### Qué calcula sola la app

Costo de cada insumo, suma por categoría, gramos de cera, trabajo y energía por vela, costo total y precio con los parámetros iniciales.

#### Paso a paso

1. Pulsa + (Nuevo modelo) o el lápiz (Editar receta). El menú … (Más acciones) contiene Duplicar y Desactivar; el nombre de cada icono aparece al pasar el puntero y está disponible para el lector de pantalla.
2. En Datos y foto completa código, nombre y presentación. Usa Subir imagen para la fotografía; Quitar foto retira su referencia del modelo.
3. En Receta captura cantidades por vela de los insumos normales. Energía y trabajo muestran Automático desde el lote.
4. Revisa Asistente de esencia y elige Esencia para dosis sugerida. Pulsa Aplicar dosis sugerida según cera para copiar los ml a la esencia seleccionada. El selector muestra insumos en ml: elige el correcto.
5. En Calculadora de lote registra las velas hechas juntas, los dos tiempos activos y el consumo total. El reposo de 24 horas es pasivo y cuesta $0; no se suma como trabajo cobrable.
6. Revisa Precio calculado (solo lectura) y Precio final (MXN). Escribir un importe activa Personalizado. Volver al automático restaura el redondeo actual. Revisa los avisos de costo y margen antes de guardar.
7. Pulsa Guardar modelo. Desactivar está en el menú … de la tarjeta y mantiene su confirmación; después revisa la mezcla en Mayoreo y equilibrio.

#### Ejemplo con los datos iniciales v4

VEL-01 mediana Tarjeta usa 30 g de parafina y 0.15 ml de esencia premium. Su lote de 3 velas usa 6 + 10 minutos activos y 0.10 kWh. Cada vela recibe 5.333333 min; el costo completo es $22.56. VEL-02 chica caja usa 20 g de cera de coco y un lote de 5 velas: cuesta $20.38.

`Gotas sugeridas = gramos de cera ÷ 100 × Máx. gotas / 100 g de cera. Mililitros = gotas ÷ Gotas por ml.`

Con 10 gotas por 100 g y 20 gotas/ml, 30 g sugieren 3 gotas = 0.15 ml. El asistente es una ayuda de captura; confirma que la dosificación sea apropiada para tus materiales.

Subir imagen admite JPG/PNG/WebP hasta 5 MB desde la app. Cloudinary aloja el archivo. Quitar o reemplazar la referencia no borra la imagen remota; el administrador puede limpiar imágenes huérfanas en Cloudinary. VEL-03 y VEL-04 están marcados Referencia editable: adapta receta y lote a tu producción.

> **Tarjeta compacta y ojo de catálogo.** La tarjeta muestra miniatura (o Sin foto), código discreto, nombre, presentación cuando existe y el precio final como único importe principal. Sólo los personalizados llevan una etiqueta pequeña; el automático no necesita pastilla. El chevron Ver detalle abre costo, precio calculado, diferencia del personalizado, orden, instrucciones de edición y requisitos de publicación. Empieza cerrado. La comparación no repite el precio final que ya ves arriba. Comparativa del catálogo también empieza cerrada y se abre tocando su título; la tabla conserva su contenido.

Catálogo junto al ojo indica la publicación: abierto significa visible y tachado significa oculto. Si cumple los requisitos, un toque alterna el estado y lo guarda. Si falta foto válida, presentación, precio positivo u otro requisito de las guardas actuales, el ojo sigue siendo operable: muestra la lista de faltantes sin publicar y ofrece el lápiz Editar receta. No hace falta leer advertencias permanentes en cada tarjeta; el checklist completo también está en Ver detalle. Si editas un modelo visible y lo dejas incompleto, se mantiene la guarda existente: completa los datos u ocúltalo antes de guardar.

> **Precio calculado, final y personalizado.** Precio calculado es la referencia de la receta sin IVA: costo ÷ (1 − margen); conserva sus centavos y no se edita. Precio final es tu precio de venta sin IVA. Automático redondea hacia arriba al siguiente múltiplo de $1, $5 o $10, antes del IVA; un múltiplo exacto no sube. Por defecto se usa $5. Un calculado de $21.27 queda en $22, $25 o $30 respectivamente. Cambios en insumos, receta, lote o margen recalculan el automático. Escribir Precio final (MXN) activa Personalizado: ese importe sin IVA queda fijo aunque cambien esos datos o el redondeo. Volver al automático elimina la personalización. Guarda el modelo para conservar la elección.

En el editor, Personalizado $25.00 · Calculado $21.27 (+$3.73) compara el precio elegido con la referencia actual; el signo + indica que cobras más y el signo − que cobras menos. Es un ejemplo de lectura, no otro precio precargado. Si el precio sin IVA queda bajo costo o el margen efectivo queda por debajo del Margen inicial de Parámetros, usado como mínimo, aparece una advertencia antes de guardar. Puedes guardar de todos modos: revisa la rentabilidad. En el Cotizador los automáticos respetan el margen elegido y los personalizados mantienen su base sin IVA. El impuesto se suma encima de ambos: nunca se extrae del precio final. Los KPI muestran utilidad y margen efectivos sin IVA; la utilidad del desglose de receta es sólo la referencia calculada.

> **Publicar para clientes.** Ver catálogo público abre /catalogo sin inicio de sesión. En Datos y foto completa Descripción para clientes (opcional) y Orden en catálogo público. Desde la tarjeta usa Catálogo; en el editor también puedes activar Visible en catálogo público y guardar. La publicación exige fotografía, presentación y precio de menudeo mayor que $0.00; el panel indica qué falta. Los modelos nuevos y las copias empiezan ocultos.

El catálogo muestra nombre, foto, presentación, descripción escrita por ti y precio final de venta sin IVA: personalizado o automático con el margen y redondeo iniciales. Usa el orden numérico; si coincide, se ordena por nombre. Ocultar o desactivar elimina su documento público. Después de cambiar insumos, margen o redondeo, pulsa Actualizar catálogo público: recalcula precios y retira modelos que ya no cumplan los requisitos. La fecha indica la última actualización publicada; la lista de resultados avisa de los omitidos.

El visitante sólo consulta la colección separada publicCatalog y no puede leer modelos ocultos, recetas, insumos, márgenes, clientes ni cotizaciones. La página permite buscar por nombre y ordenar por precio. Pedir por WhatsApp aparece sólo si configuraste un número válido en Parámetros; abre el mensaje preparado y la persona decide enviarlo. La descripción vacía se conserva vacía.

<a id="cotizador"></a>


### 4.3. Cotizador — Un pedido, varios modelos

#### ¿Para qué sirve?

Prepara una propuesta completa para un cliente y separa tus cifras internas de la salida comercial.

#### Qué capturas tú

Modelos distintos, cantidad entera de cada uno, Margen bruto, IVA, Cliente (opcional) y Notas para el cliente.

#### Qué calcula sola la app

Los cuatro resultados unitarios del modelo inspeccionado y seis resultados globales: inversión, utilidad, subtotal, IVA, recargo e insumos únicos del pedido.

#### Paso a paso

1. Elige Modelo de vela 1 y su cantidad, siempre entera y mayor a cero.
2. Pulsa Agregar modelo para sumar uno distinto. Los anteriores se colapsan y el nuevo queda abierto; una fila cerrada resume nombre, piezas e importe sin IVA.
3. Usa Expandir modelo o Contraer modelo. Quitar modelo retira ese renglón, pero no permite borrar el último. Con más de tres modelos sólo la lista tiene scroll interno.
4. Elige Margen bruto e IVA. La suma de piezas sugiere una tarifa, pero no cambia el margen sola. Para aplicarla pulsa Aplicar tarifa seguido del nivel, por ejemplo Aplicar tarifa Mayoreo.
5. Revisa las diez tarjetas. Abrir un modelo actualiza las cuatro unitarias y la tabla inferior. Modelo del desglose también cambia la inspección. Contraer conserva el último modelo inspeccionado.
6. Selecciona el cliente si corresponde, escribe notas y revisa Vista cliente.
7. Pulsa Guardar cotización para asignar folio. El botón se deshabilita para ese contenido ya guardado; si editas el pedido aparece una propuesta SIN GUARDAR.
8. Usa PDF para descargar o WhatsApp para abrir el mensaje. Envía tú desde WhatsApp. Las acciones permanecen al pie de la pantalla.

#### Ejemplo con los datos iniciales v4

Diez VEL-01 y cinco VEL-02 suman 15 piezas. Al 30% de margen e IVA cero, subtotal y total son $500.00. Se sugiere Medio Mayoreo (25%), sin aplicarlo automáticamente. Diez VEL-01 solas al 30% e IVA cero suman $350.00.

| KPI | Qué significa |
| --- | --- |
| Costo por vela | Modelo inspeccionado: materiales + empaque + trabajo. Su código aparece cuando hay varios modelos. |
| Utilidad por vela | Precio sin IVA menos costo del modelo inspeccionado. |
| Precio sin IVA | Precio final de venta del modelo inspeccionado: base sin IVA, automática o personalizada. |
| IVA por vela | Precio sin IVA × tasa de IVA del modelo inspeccionado. |
| Inversión del pedido | Suma de costo por vela × cantidad de todos los modelos. |
| Utilidad del pedido | Suma de utilidad por vela × cantidad de todos los modelos. |
| Subtotal del pedido | Suma de precio sin IVA × cantidad de todos los modelos. |
| IVA del pedido | Suma de IVA por vela × cantidad de todos los modelos. |
| Recargo sobre costo | Utilidad del pedido ÷ inversión del pedido. Si el costo es cero muestra 0%. |
| Insumos activos | Insumos únicos con cantidad positiva. Desembolso inicial suma cada precio de compra una sola vez, aunque se comparta entre modelos. |

> **El IVA se suma sólo si lo seleccionas.** Subtotal = suma de precio final sin IVA × cantidad. IVA = subtotal × tasa seleccionada. Total = subtotal + IVA. Con 0% no se suma nada y el impuesto se muestra en $0.00. Por ejemplo, una base de $50.00 al 16% da $8.00 de IVA y $58.00 a pagar; al 0% son $50.00. Utilidad, margen efectivo y recargo usan el subtotal sin IVA: no bajan al seleccionar impuesto. Las cotizaciones ya guardadas conservan sus cifras capturadas.

> **Confidencialidad de tu propuesta.** PDF y WhatsApp excluyen costos, recetas, margen y utilidad. Sí muestran nombres, presentaciones, notas y datos de cliente que capturaste: no escribas información interna en esos campos. PDF es una propuesta comercial, no una factura fiscal.

Con un modelo, el hero destaca PRECIO FINAL POR VELA y el total por piezas. Con varios, destaca TOTAL DEL PEDIDO y muestra el precio por vela del modelo inspeccionado. Cambiar la inspección no cambia el pedido. Las filas de insumos en cero pueden ocultarse con Ocultar insumos en 0.

<a id="mayoreo"></a>


### 4.4. Mayoreo y equilibrio — Tarifas y metas

#### ¿Para qué sirve?

Planea precios por volumen y cuántas velas vender para cubrir gastos y alcanzar la utilidad que buscas.

#### Qué capturas tú

Nombre, rango, Margen % y Uso de los niveles; gastos mensuales; Utilidad que quieres alcanzar (MXN); Canal de la mezcla y Mezcla % por modelo.

#### Qué calcula sola la app

Recargo, descuento frente a menudeo, precios por nivel, gasto total, contribución y precio ponderados, equilibrio y meta de ventas.

#### Paso a paso

1. Revisa Niveles de venta. Menudeo es la base y hereda el margen inicial de Parámetros.
2. Mantén rangos continuos desde una pieza; el último termina en Sin límite. Agregar nivel permite extenderlos.
3. Cada margen de volumen debe ser menor que el anterior y Menudeo. Si aparece Los márgenes deben disminuir al aumentar el volumen, corrige la escala.
4. En Gastos fijos de casa registra sólo la proporción de tu emprendimiento; Agregar gasto permite otro concepto.
5. En Tu meta mensual captura la utilidad deseada, el canal y la mezcla de modelos activos hasta sumar 100%. La alerta indica Falta o Sobra.
6. Revisa los resultados y pulsa Guardar ajustes cuando no haya alertas.

#### Ejemplo con los datos iniciales v4

Los gastos iniciales suman $500.00: $200 servicios, $200 traslados y $100 datos móviles. La mezcla 30% / 40% / 20% / 10%, canal Menudeo, margen 30% y meta $3000 da equilibrio de 23 velas y meta de 159 velas.

| Nivel inicial | Piezas | Margen bruto |
| --- | --- | --- |
| Menudeo | 1–11 | 30% |
| Medio Mayoreo | 12–29 | 25% |
| Mayoreo | 30–59 | 20% |
| Distribuidor / Eventos | 60–sin límite | 15% |

`Equilibrio (velas) = redondear hacia arriba [gastos fijos ÷ utilidad por vela]. Meta (velas) = redondear hacia arriba [(gastos fijos + utilidad meta) ÷ utilidad por vela].`

La mezcla usa el costo ponderado por porcentaje de ventas y el margen del canal elegido. El total se redondea hacia arriba a velas enteras; las piezas distribuidas por modelo se muestran con dos decimales y no son un plan entero de producción. Sin contribución indica que la utilidad no es positiva.

Con $500.00 de gastos, VEL-01 a Menudeo necesita 52 velas para equilibrio. Consulta MC ponderado, Precio ponderado, Punto de equilibrio, Meta de ventas, la tabla Punto de equilibrio por modelo y los gráficos Precio final por nivel y Velas para cubrir gastos.

<a id="resumen"></a>


### 4.5. Resumen — De los costos a las decisiones

#### ¿Para qué sirve?

Explica qué compone tu costo y compara modelos sin cambiar sus recetas.

#### Qué capturas tú

El selector Modelo activo. El margen e IVA vigentes vienen del espacio de trabajo.

#### Qué calcula sola la app

Composición por categoría, comparación del catálogo y simulación de márgenes del 15% al 50% en pasos de cinco puntos.

#### Paso a paso

1. Elige Modelo activo.
2. Revisa ¿Qué compone tu costo? y Costos del catálogo. Las tablas permiten leer las cifras sin depender del color.
3. En Composición de, seguido del nombre de tu modelo, consulta costo, porcentaje, utilidad y precio por categoría.
4. En Explora tu margen compara alternativas. Activo marca el margen vigente; la tabla es de consulta y no guarda una tarifa.

#### Ejemplo con los datos iniciales v4

VEL-01 tiene $5.41 de directos, $5.17 de empaque y $11.99 de indirectos: costo completo $22.56. Al 30%, su precio sin IVA es $32.23. Se conserva precisión completa; sumar cifras ya redondeadas puede diferir unos centavos.

<a id="cotizaciones"></a>


### 4.6. Cotizaciones — Historial de propuestas

#### ¿Para qué sirve?

Conserva lo ofrecido aunque cambien compras o recetas.

#### Qué capturas tú

Folio exacto, Estado y Cliente para filtrar; nuevo estado de una propuesta guardada.

#### Qué calcula sola la app

Listado por fecha descendente, de 25 en 25; totales del snapshot y nuevos folios al duplicar.

#### Paso a paso

1. Escribe el Folio exacto, elige Estado y/o Cliente y pulsa Filtrar. El folio no admite coincidencia parcial.
2. Usa Cargar siguientes 25 cuando haya más resultados.
3. Elige BORRADOR, ENVIADA, ACEPTADA o CANCELADA en la fila. Cambiar el estado no envía mensajes ni cobra un pedido.
4. Abre Inspeccionar para el desglose interno por modelo, cantidades, costo y utilidad. Usa Vista cliente o PDF para la salida comercial.
5. Duplicar conserva la propuesta comercial pasada y guarda otra con nuevo folio. Para condiciones actuales prepara un pedido nuevo en el Cotizador.

#### Ejemplo con los datos iniciales v4

Guarda el pedido con VEL-01 y VEL-02: recibe un folio COT-YYYY-NNNN. Si luego aumenta la parafina, ese total no cambia. El catálogo v4 no incluye cotizaciones; el ejemplo aparece cuando guardas tu primera propuesta.

> **Qué es un snapshot congelado.** Es la copia de modelos, cantidades, precios, desglose interno, cliente, identidad y notas al guardar. En el historial sólo cambia el estado. Actualizar después un teléfono o el nombre del negocio tampoco reescribe propuestas anteriores.

<a id="compras"></a>


### 4.7. Lista de compras — Del pedido a la tienda

#### ¿Para qué sirve?

Reúne los materiales de uno o varios pedidos, descuenta lo que ya tienes y calcula cuántas presentaciones completas comprar. Es una planeación interna; no cambia precios de venta ni cotizaciones.

#### Qué capturas tú

Modelos y velas a fabricar, cotizaciones por importar, colchón de 0%, 5% o 10%, Ya tengo por material y marcas del carrito. Consumibles y merma es una sección opcional, apagada al empezar.

#### Qué calcula sola la app

Cantidades exactas por material único, faltante, paquetes redondeados hacia arriba, sobrante, costo consumido y desembolso de compra. Trabajo y energía se muestran aparte como recursos de producción.

#### Paso a paso

1. Abre Lista de compras en la barra lateral para trabajar sin una cotización. Pulsa Agregar modelo, elige del catálogo y captura Velas a fabricar. Puedes sumar producción adicional para stock o bazar.
2. Desde el Cotizador, pulsa Insumos a comprar al pie. Verás Desde cotizador actual; el borrador conserva modelos, cantidades, cliente, notas, margen e IVA al volver. Su recuperación temporal depende de esta pestaña del navegador.
3. Desde Cotizaciones, usa Ver insumos por comprar en una fila. Para agrupar, marca filas o Seleccionar visibles y pulsa Calcular insumos a comprar. Los folios aparecen como chips; su × retira ese origen completo. Filtrar limpia la selección del historial.
4. También puedes pulsar Importar cotizaciones dentro de la lista. Filtra por Aceptada, Enviada o Borrador y marca propuestas. Seleccionar todas las aceptadas recorre explícitamente las páginas de 25; puedes detener la selección automática. Importar seleccionadas incorpora cada cotización una sola vez.
5. Ajusta cantidades en los orígenes importados si deseas fabricar más o menos: esto sólo modifica la planeación local. La receta sigue siendo la del origen; para otra receta usa un modelo adicional del catálogo. Limpiar todo vacía la lista, existencias, colchón y marcas; no borra documentos.
6. Elige el colchón y captura Ya tengo en la unidad de cada fila. Cubierto significa que las existencias cubren la cantidad con colchón: no hace falta comprar paquetes de ese material. Abre el nombre para ver qué modelos aportan a su cantidad.
7. Marca el carrito cuando compres un material. La fila se tacha y sube Progreso de compra; marcar no cambia los importes del plan. Si cambias dosis, cantidades, colchón, existencias o presentación, revisa las marcas: dejan de aplicarse cuando cambia el requerimiento de esa fila.
8. Abre Plan de producción (Costos indirectos no comprables) para revisar trabajo, energía y lotes. Copiar para WhatsApp copia una lista interna con precios de compra: pégala tú en tu conversación de compras. Imprimir / Guardar PDF abre la impresión clara con casillas vacías, sin navegación ni firma.

#### Ejemplo con los datos iniciales v4

Diez VEL-01 necesitan 300 g de parafina: 1 paquete de 1000 g cuesta $98 y deja 700 g. La esencia premium requiere 1.5 ml: 1 frasco de 20 ml cuesta $80 y deja 18.5 ml. Diez tarjetas necesitan 1 paquete de 12 por $50, con 2 sobrantes. Al añadir 15 VEL-02 se consolidan 25 etiquetas, 25 pabilos y 3 ml de esencia premium; no compras dos veces el mismo frasco.

| Resultado | Cómo leerlo |
| --- | --- |
| Desembolso estimado en tienda | Suma paquetes completos × precio actual de compra. Incluye consumibles sólo al activar su sección. No incluye IVA adicional de compra, envío ni descuentos que no estén capturados en el catálogo. |
| Costo proporcional consumido | Material exacto × costo por unidad de compra, sin colchón. No incluye mano de obra ni energía; no equivale al costo completo de la cotización. |
| Insumos por comprar | Materiales con faltante aún no tachados, frente al total de materiales requeridos visibles. Los cubiertos no necesitan compra. |
| Paquetes a comprar | Presentaciones completas del plan. El sobrante incluye las existencias que ya tenías; no es un conteo de inventario actualizado. |
| Tiempo activo estimado | Minutos activos prorrateados por vela, mostrados en horas y minutos redondeados hacia arriba. Lotes sugeridos sí se redondea hacia arriba por modelo y versión; trabajo y energía no se cobran como lotes completos. |
| Progreso de compra | Filas con faltante tachadas / filas con faltante. Las casillas se imprimen vacías aunque hayas marcado la pantalla. |

`Cantidad exacta = suma de dosis por vela × piezas. Con colchón = exacta × (1 + colchón). Faltante = máximo de 0 y (con colchón − ya tengo). Paquetes = redondear hacia arriba (faltante ÷ cantidad comprada).`

> **Receta guardada, compra de hoy.** La compra usa el precio y la presentación actuales de Lista Maestra, aunque la cotización conserve otros importes. Las recetas distintas del mismo modelo se calculan por versión y sus materiales se suman sin sustituir una por otra. Un insumo inactivo muestra aviso; si falta un insumo o su unidad no se puede convertir, corrige el catálogo antes de copiar o imprimir.

Las nuevas cotizaciones guardan receta, unidades y lote. Las anteriores conservan sus dosis efectivas; si no guardaron tamaño de lote, el número de lotes usa el tamaño actual con aviso, o aparece No disponible si el modelo ya no existe. Sus minutos y energía guardados no se sustituyen por los actuales. Las conversiones de compra compatibles son g/kg, ml/L y min/hr; no se convierte una pieza a mililitros.

La lista, Ya tengo y las marcas se guardan sólo en este navegador mediante localStorage: cero escrituras en Firestore y ninguna nueva colección. No se comparten entre las dos usuarias ni forman parte del respaldo JSON. Catálogo y cotizaciones reutilizan la caché; las páginas adicionales se leen sólo al solicitarlas o al seleccionar todas las aceptadas. Las compras no se registran automáticamente como nuevos insumos.

<a id="clientes"></a>


### 4.8. Clientes — Tu directorio

#### ¿Para qué sirve?

Evita repetir datos de contactos frecuentes y permite consultar sus propuestas.

#### Qué capturas tú

Nombre, WhatsApp (con código de país), Correo electrónico y Notas.

#### Qué calcula sola la app

Filtrado por nombre, teléfono o correo y enlace al historial del cliente.

#### Paso a paso

1. Pulsa Nuevo cliente y captura Nombre. Teléfono, correo y notas son opcionales.
2. Pulsa Guardar cliente. Usa Buscar cliente para localizarlo y Editar para actualizarlo.
3. Cotizaciones junto al nombre abre el historial filtrado por ese cliente.
4. Eliminar retira al cliente tras pedir confirmación. Sus cotizaciones y los datos guardados en ellas se conservan.

#### Ejemplo con los datos iniciales v4

El conjunto inicial no trae clientes. Registra tu primer contacto real y selecciónalo en un pedido con VEL-01. Sus datos quedan en el snapshot de esa propuesta; no confundas este ejemplo de uso con un cliente precargado.

<a id="parametros"></a>


### 4.9. Parámetros — Identidad, cálculo y respaldo

#### ¿Para qué sirve?

Define identidad comercial, condiciones iniciales y copias de seguridad.

#### Qué capturas tú

Nombre comercial (opcional), logo, WhatsApp de pedidos (opcional), Notas por defecto de la cotización, Margen inicial, IVA inicial, Redondeo del precio final, Gotas por ml y Máx. gotas / 100 g de cera.

#### Qué calcula sola la app

Condiciones iniciales de nuevas propuestas, dosis sugerida de esencia y validación de respaldos antes de restaurar.

#### Paso a paso

1. Completa Identidad del negocio. Subir imagen permite un logo; Quitar logo retira su referencia.
2. WhatsApp de pedidos usa sólo dígitos con código de país, de 8 a 15 dígitos, sin + ni espacios. Si es inválido, Guardar parámetros se bloquea con un aviso. Déjalo vacío para ocultar el botón de pedidos. Al guardar se copian únicamente nombre comercial, logo, WhatsApp y fecha a la configuración pública; las notas para cotizaciones siguen siendo internas.
3. Elige Margen inicial (10% a 70%, de cinco en cinco) e IVA inicial (0%, 8% o 16%). Aquí no se editan esas listas: los niveles comerciales se ajustan en Mayoreo y equilibrio.
4. Elige Redondeo del precio final: Al peso ($1), A $5 o A $10. El valor inicial es A $5. Pulsa Guardar parámetros para recalcular los modelos automáticos; los personalizados no cambian. Después pulsa Actualizar catálogo público en Modelos para republicar precios. Las cotizaciones ya guardadas conservan sus importes.
5. Revisa Gotas por ml y Máx. gotas / 100 g de cera. Gotas por ml debe ser mayor a cero. Pulsa Guardar parámetros; el margen base debe seguir siendo compatible con los márgenes por volumen.
6. Pulsa Descargar respaldo para el JSON completo y guárdalo de forma privada.
7. Para recuperar datos, usa Seleccionar JSON (hasta 30 MB). Revisa fecha y resumen; escribe RESTAURAR y pulsa Confirmar restauración. Antes descarga otra copia y mantén conexión.
8. Exportar libro Excel (.xlsx) genera las seis hojas originales con fórmulas: Cotizador de Velas, Catálogo de Modelos, Mayoreo y Punto de Equilibrio, Lista Maestra de Insumos, Resumen y Gráficos y Parámetros.

#### Ejemplo con los datos iniciales v4

Inicialmente hay margen 30% (también mínimo para advertir sobre personalizados), IVA 0%, redondeo a $5, 20 gotas/ml y 10 gotas por 100 g. Nombre, logo y notas empiezan vacíos. JSON incluye catálogo, parámetros, clientes, cotizaciones y contador; Excel es un libro editable y no sustituye ese respaldo completo.

> **Qué hace realmente restaurar.** Actualiza registros por identificador, añade faltantes y conserva los documentos ausentes del archivo. No vacía el sistema ni cambia snapshots existentes: cualquier conflicto detiene la restauración. Firebase escribe por lotes, no en una operación global. Evita ediciones simultáneas y conserva el archivo para repetirlo si se interrumpe.

El respaldo no incluye archivos binarios de fotos, cuentas de acceso, permisos de Firebase, tema, la planeación local de Lista de compras ni los documentos derivados de publicCatalog. Las imágenes siguen dependiendo de Cloudinary; cuentas y permisos se administran por separado. Después de restaurar, pulsa Actualizar catálogo público para aplicar la visibilidad y precios recuperados.

Cargar datos iniciales del Excel (v4) sólo sirve en un espacio vacío. Si ya hay información muestra Los datos iniciales ya existen. No se sobrescribió información. No es un botón para reiniciar el catálogo.

<a id="rutinas"></a>


## 5. Rutinas recomendadas y preguntas frecuentes

#### Al recibir mercancía

- Revisa cantidad real y unidad del envase.
- Actualiza la compra con Editar en Insumos y Guarda con Guardar insumo.
- Comprueba un modelo en el Cotizador antes de ofrecer el precio actualizado.

#### Antes de cerrar eventos o mayoreo

- Revisa receta, esencia, lote y capacidad real de producción.
- Confirma piezas totales y aplica la tarifa sugerida sólo cuando corresponda.
- Revisa IVA, cliente, notas y Vista cliente; guarda para asignar folio antes de enviar.
- Coordínense para no editar la misma receta o parámetros al mismo tiempo.

#### Respaldo mensual manual

- Descarga el JSON completo y conserva una copia anterior.
- Exporta Excel si lo necesitas para revisar o trabajar fuera de la app.
- Comprueba que se descargaron y guárdalos de forma privada. No hay respaldos mensuales automáticos programados por la app.

| Si ves esto | Haz esto |
| --- | --- |
| Una vela aparece demasiado cara | Revisa que la esencia se registre como 20 ml por frasco, su dosis por vela y Velas por lote. No cargues todo el trabajo activo a cada vela cuando haces varias juntas. |
| Los márgenes deben disminuir al aumentar el volumen | Reduce cada escalón frente al anterior y Menudeo; revisa rangos continuos. Guarda cuando desaparezca la alerta. |
| La mezcla de ventas debe sumar 100% | Reparte los porcentajes activos hasta llegar a 100%; usa Falta o Sobra como guía. Revisa la mezcla después de desactivar un modelo. |
| Me preocupa compartir mis costos | Usa Vista cliente. El PDF y WhatsApp del Cotizador omiten cifras internas; nombres, presentaciones y notas sí se comparten. Copiar para WhatsApp de Lista de compras sí incluye precios de compra: úsalo para abastecerte, no como propuesta comercial. JSON y Excel también son internos. |
| La otra usuaria no ve los cambios inmediatamente | Ambas deben usar el mismo proyecto de producción, cuentas autorizadas y conexión. Guarda, espera y recarga. El catálogo tiene caché de cinco minutos; no hay escucha en vivo de todas las colecciones. Las propuestas pasadas conservan su snapshot. |
| Sin conexión | Consulta sólo lo ya cargado. Guardar una cotización con folio necesita conexión. No se garantiza volver a abrir la app tras cerrarla sin red. |
| Tu cuenta aún no tiene acceso al cotizador | Pide habilitación al administrador y verifica tu correo. Ser dueña del proyecto Firebase no sustituye el permiso de acceso de la app. |
| No se pudo subir la imagen | Comprueba conexión, JPG/PNG/WebP y 5 MB máximo. Si persiste, pide revisar configuración y cuota de Cloudinary. |
| The query requires an index | Pide al responsable técnico revisar y publicar firestore.indexes.json. No cambies los datos para corregir un índice. |
| Conflicto con cotización inmutable | Conserva los respaldos y pide revisión. No alteres un snapshot para forzar la restauración. |
| El total difiere unos centavos de multiplicar la pantalla | El motor usa más decimales que los visibles. Usa el total de la app y conserva la fórmula de margen bruto real. |
| Quiero imprimir o cambiar el tema | Modo oscuro / Modo claro está en la barra lateral. En Manual de uso, Imprimir / Guardar como PDF abre el diálogo del navegador; imprime claro, sin sidebar ni firma. El PDF comercial mantiene fondo blanco. |

<a id="glosario"></a>


## 6. Glosario rápido

| Término | En palabras simples |
| --- | --- |
| Costo unitario | Lo que cuesta una unidad: en un insumo, compra ÷ cantidad (por ejemplo $4/ml de esencia premium); en una vela, la suma de sus materiales, empaque y trabajo. |
| Insumos directos | Materiales que forman la vela: ceras, esencia, colorante y pabilo. |
| Costos indirectos | Trabajo, energía y consumibles/merma de producir. Son distintos de los gastos fijos mensuales. |
| Prorrateo por lote | Repartir los minutos activos y el consumo entre las velas hechas juntas. |
| Margen bruto real | Parte del precio sin IVA que queda como utilidad: utilidad ÷ precio. Se obtiene usando costo ÷ (1 − margen). |
| Recargo sobre costo (markup) | Utilidad dividida entre costo. Con margen del 30% corresponde a recargo del 42.86%, no del 30%. |
| Desembolso inicial | Precio de compra de cada insumo requerido, una sola vez por insumo. No es inventario disponible ni el costo consumido en las velas. |
| Margen de contribución | En estos cálculos, precio sin IVA menos costo por vela: lo que aporta para cubrir gastos y después alcanzar la meta. |
| Punto de equilibrio | Mínimo de velas enteras cuya contribución cubre los gastos fijos, con el canal y mezcla elegidos. |
| Snapshot (cotización congelada) | Copia de la propuesta al guardar. Los cambios posteriores del catálogo no reescriben esa copia. |
