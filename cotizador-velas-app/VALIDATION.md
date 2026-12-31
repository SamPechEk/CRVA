# Comprobaciones realizadas

- `npm test`: 43 pruebas aprobadas; una suite de reglas requiere el emulador y se omite fuera de él.
- `npm run build`: TypeScript estricto y Vite aprobados, sin advertencias de compilación.
- Dominio: costos exactos de los cuatro modelos, categorías VEL-01, tarifas 15–40%, inversión total y activa, IVA/pedido, mezcla y meta, PE individual y ponderado, esencia, anti-inversión y validación de mezcla.
- Testing Library: sugerencia por volumen mantiene margen hasta acción explícita; guardado produce snapshot y bloquea duplicado accidental; vista cliente excluye desglose interno; captura inválida de 100% y mezcla incompleta bloquean guardar.
- Repositorio local: bloqueo de baja de insumo referenciado, inmutabilidad al cambiar precios actuales, estado, seed idempotente, respaldo/restauración con esquema y rechazo de alteraciones a snapshots al restaurar.
- Salidas comerciales: payload de PDF y texto de WhatsApp excluyen campos y cifras internas. ExcelJS produce un XLSX válido con seis nombres exactos y fórmulas SUM, SUMIF, INDEX/MATCH y ROUNDUP.
- Recalculo independiente del XLSX con LibreOffice: cero celdas con error. Costos 22.5583333333333 / 20.3836666666667 / 115.895 / 133.485; margen base 30%; precio ponderado 73.4978095238095; PE 23 y 1690.44961904762; meta 159 y 11686.1517142857. Coinciden con los valores cacheados del Excel original.
- Separación de infraestructura: SDK Firebase restringido a `src/adapters/`; puertos, dominio, hooks y páginas usan DTOs propios.

## Comprobaciones pendientes por infraestructura externa

En el entorno inicial la descarga del JAR estaba bloqueada. El 22 de noviembre de 2026 se descargó el emulador oficial en Windows con Java 21 y pasó `npm run test:rules`, incluida la autorización por UID, revocación, snapshots y concurrencia de folios. Se ajustaron las comillas del script para funcionar también en Windows.

El navegador de la sesión rechazó la apertura de localhost por su política de URL. La revisión visual real de 375 px/1280 px y el flujo de PDF con foto quedan pendientes. Las pruebas de formularios usan jsdom, no sustituyen un navegador real.

En `crva-dcb50` se registró la app web y se publicaron las reglas e índices de Firestore con autorización del propietario. La conexión local está en `.env`, excluido de Git. En Cloudinary se creó el preset autorizado `crva_images_v1`, carpeta `crva`, formatos JPG/JPEG/PNG/WebP, sin sobrescritura y con `disallow_public_id`. La carga de un PNG sintético de 1 píxel y su entrega respondieron HTTP 200; un archivo de texto fue rechazado con HTTP 400. El identificador de la imagen de prueba quedó en `.firebase/cloudinary-check.json`, excluido de Git. Hosting se publicó en https://crva-dcb50.web.app. Las rutas /, /cotizador y /parametros respondieron HTTP 200 con la compilación esperada y X-Content-Type-Options: nosniff. Se confirmó que el bundle contiene la configuración pública de Cloudinary; la imagen optimizada para PDF respondió HTTP 200 con CORS *. Se completó el primer acceso del propietario tras verificar el correo. Desde la app publicada se cargaron los datos v4; el cotizador mostró VEL-01 con costo de $22.56 y precio de $32.23 para margen del 30% e IVA del 0%. El modo local no representa concurrencia entre dos computadoras.

## Autorización por UID

Se eliminó la lista de correos de código y entorno. Las reglas consultan `accessUsers/{uid}.active` y exigen correo verificado. Los permisos sólo se administran con Firebase Console o Admin SDK; el cliente sólo puede leer su propio documento. Las pruebas del adaptador cubren acceso activo, permiso ausente/inactivo, Google, verificación por email y suscripciones canceladas. La suite del emulador aprobada incluye una segunda membresía, revocación y rechazo de autoasignación de permisos.

Los cambios de repositorio no publican reglas en Firebase automáticamente. En crva-dcb50 ya se desplegaron las reglas y se verificó la membresía activa del propietario. Para futuras cuentas, crea sus documentos de acceso por UID y exige correo verificado.
## Índice del historial sin filtros

Se añadió a `firestore.indexes.json` el índice de `quotes` por `createdAt DESC` e `id DESC`, necesario también al consultar sin filtros. Se publicó en `crva-dcb50` y se esperó a que los ocho índices estuvieran `READY`. Se ejecutaron contra Firestore las ocho variantes de la consulta del repositorio (sin filtros y todas las combinaciones de estado, cliente y folio), con orden descendente y límite 25: todas respondieron correctamente. La colección estaba vacía durante esta comprobación; no se crearon cotizaciones de prueba.
## Acordeón y diez KPI del cotizador

El acordeón permite expandir un solo modelo, contraerlo, agregar uno nuevo como activo y eliminar otros sin perder la selección. Los tests de interacción verifican los diez KPI, el cambio de modelo inspeccionado y del desglose, los totales mixtos, el markup exacto del 42.86% al margen del 30%, el costo cero y la deduplicación de insumos y desembolso inicial. La lista aplica scroll interno al superar tres modelos; el grid tiene dos, tres o cinco columnas según el ancho, y las acciones quedan fijas al pie. Se conservó el motor de dominio y se eliminó el redondeo unitario anticipado al preparar nuevas cotizaciones; diez VEL-01 con margen del 30% e IVA cero vuelven a dar $322.26. Los snapshots guardados no se recalculan. `npm test`: 43 aprobadas y una prueba de emulador omitida; `npm run build`: aprobado.
Verificación en Chrome de la versión publicada: se observaron las dos filas de cinco KPI y la barra fija, la apertura automática del segundo y tercer modelo, el scroll interno con cuatro modelos y el cambio de inspección de VEL-04 a VEL-01. En una ventana de 770 px se confirmó la adaptación del formulario y de las acciones. Se verificó por HTTP que el HTML y los recursos JS/CSS servidos por Hosting coinciden con `dist/`. No se guardaron cotizaciones durante la revisión visual.

### Manual, tema global y firma

Se contrastaron rutas, etiquetas, controles, validaciones, fórmulas y datos iniciales con el código. La guía web y el Markdown se generan desde una estructura común; `manual:check` comprueba que no diverjan. Incluye los ocho módulos y cuatro diagramas vectoriales con versión Mermaid. Documenta los límites reales de sincronización, restauración, exportación y confidencialidad.

`npm test`: **58 aprobadas y una prueba de emulador omitida** (las reglas no cambian en esta entrega). `npm run build`: aprobado, incluida la sincronización del manual. Las pruebas nuevas cubren preferencia guardada y del sistema, cambio de tema y pestañas, almacenamiento bloqueado, script previo al render, contraste AA de 22 pares de texto/superficie en cada tema, búsqueda e impresión del documento completo, cuatro procesos SVG y equivalencia byte a byte del PDF comercial entre ambos temas. La firma tiene enlace seguro e ícono de 14 px y se excluye de impresión.

### Lista de compras

Implementada `/compras`, con entrada en la sidebar, traslado del borrador desde Cotizador, acción individual y selección múltiple en Cotizaciones, e importador por estado con paginación y selección explícita de todas las aceptadas. El motor puro usa Decimal con precisión 40 en `packages/domain/src/shoppingList.ts`. No se cambian fórmulas de precios. Las nuevas cotizaciones congelan receta, lote y unidades dentro de su escritura habitual; los snapshots antiguos conservan dosis y recursos efectivos, con avisos de lote estimado o desconocido. No se modificaron documentos de producción, reglas, índices, plan Firebase ni datos iniciales para probar el módulo.

`npm test`: **83 aprobadas y una prueba de emulador omitida**. Incluye 11 casos del motor, cinco de compatibilidad de snapshots y nueve flujos de interfaz con Testing Library/MemoryRouter. Se verificaron los cuatro casos de aceptación v4, cantidades y paquetes exactos, trazabilidad, recursos separados, recetas distintas del mismo modelo, conversión de unidades compatibles, precios actuales, importación por páginas sin duplicar folios, acción individual y múltiple, persistencia local, regreso y recarga del borrador, portapapeles, invocación de impresión y cambio de tema. El flujo de planeación verifica que no se llama a operaciones de escritura de cotizaciones/materiales/restauración. La caché compartida evita volver a leer una página reciente al reabrir el importador. También se comprobó que la calculadora sigue funcionando si el almacenamiento local está bloqueado.

Los estilos de compras usan los tokens existentes: escritorio en dos columnas y cuatro KPI; móvil en tarjetas por material; impresión clara con casillas vacías y sin sidebar, acciones, costos de producción ni firma. La guía web/Markdown incorpora el noveno módulo y la rama de compras en el primer diagrama. La revisión visual en Chrome y de la vista previa de impresión se realiza separadamente de estas pruebas de interfaz; las pruebas con jsdom no validan la geometría real del navegador.

Compilación de producción aprobada, sin errores TypeScript ni advertencias de Vite; comprobación del manual sincronizado aprobada. Se publicó únicamente Firebase Hosting en `crva-dcb50`; `/compras` respondió HTTP 200 y el HTML servido coincidió con `dist/index.html`.

### Catálogo público y tarjetas con fotografía

Se incorporó `/catalogo` fuera del acceso y del contenedor privado. Los documentos públicos usan una lista explícita de campos; las reglas sólo permiten lectura anónima de modelos visibles y de `_config`. Ocultar o desactivar elimina la proyección. La publicación exige foto, presentación y precio mayor que $0.00; el teléfono de pedidos se valida antes de guardar. No se modificaron fórmulas de precios ni se activaron modelos de producción automáticamente.

`npm test`: **99 aprobadas y cuatro pruebas de emulador omitidas**. `npm run test:rules`: **cuatro aprobadas**, incluidas lectura anónima, rechazo de ocultos y datos privados, validación de campos y sincronización real del adaptador Firebase. `npm run build`: aprobado, incluida la auditoría que impide cargar módulos privados en la entrada pública y la sincronización del manual/demostración.

La foto comparte un contenedor acotado e independiente del cuerpo de la tarjeta. La prueba de renderizado verifica nombre, presentación, costos, precio y acciones con una foto real existente y sin ella. La revisión visual en escritorio/móvil sigue pendiente porque el control del navegador no pudo iniciar (`CreateProcessWithLogonW failed: 3`); jsdom no comprueba geometría. El informe por criterio y los archivos principales están en [CATALOGO_PUBLICO_VALIDACION.md](../docs/CATALOGO_PUBLICO_VALIDACION.md).

Hosting y las reglas del catálogo se publicaron en `crva-dcb50`. `/catalogo` respondió HTTP 200 con HTML y recursos iniciales idénticos a `dist/`. Las consultas anónimas directas confirmaron 403 para datos privados, modelos públicos no publicados, consulta de ocultos y listado público sin filtro. La consulta de visibles respondió 200 con cero productos: ningún modelo se activó automáticamente. `_config` aún no existe y se crea al guardar Parámetros o publicar desde Modelos.

### Corrección de caché al abrir rutas directamente

Antes del cambio, solicitudes HTTP sin cookies a `/catalogo`, `/modelos`, `/` e `/index.html` devolvieron 200 y el HTML actual de Vite, pero todas incluían `Cache-Control: max-age=3600`. Los recursos con hash tenían la misma política de una hora. El rewrite de SPA ya era correcto. No hay dependencia PWA, manifest, registro ni archivo de service worker en el proyecto. El mensaje “Página no encontrada” pertenece al router interno: un HTML anterior puede cargar el código antiguo que todavía no reconoce `/catalogo`. Se comprobó la política que permite ese shell antiguo; no se pudo capturar en navegador la aparición reportada del mensaje.

El único archivo funcional modificado fue `firebase.json`: la regla general establece `Cache-Control: no-cache` también para las rutas reescritas; la regla posterior `/assets/**` establece `public, max-age=31536000, immutable` para los recursos con hash. Los encabezados se aplican a la URL solicitada antes del rewrite, según la [configuración de Firebase Hosting](https://firebase.google.com/docs/hosting/full-config#headers). Se conservan el rewrite y las cabeceras de seguridad. El HTML, JavaScript y CSS compilados mantienen los mismos nombres y contenido; no se modifican fórmulas, modelos, precios ni documentos de Firestore. Se desplegó únicamente Hosting.

| Criterio | Verificación y alcance |
| --- | --- |
| Entrada directa a `/catalogo` | Solicitudes nuevas, sin cookies, a `/catalogo` y `/catalogo/`: HTTP 200, `no-cache` y contenido idéntico a `dist/index.html`. La prueba visual en incógnito sigue pendiente: dos intentos de iniciar el control del navegador fallaron con `trusted Node process exited unexpectedly; kernel reset`. |
| `/modelos`, raíz y acceso | Ambas rutas y `/index.html` devuelven HTTP 200 con el mismo HTML y `no-cache`. Pasan las pruebas existentes de acceso y flujos internos; no se modificó el código de login ni rutas. La interacción visual en un perfil limpio no pudo verificarse. |
| Actualizaciones sin borrar caché | Las peticiones condicionales con `If-None-Match` reciben HTTP 200 con el HTML actual y `no-cache`. Los 13 recursos de `/assets/` responden 200, coinciden byte a byte con `dist/` y tienen caché de un año con `immutable`; los cambios de contenido generan nombres nuevos de Vite. No se simuló una segunda versión de la aplicación ni se alteraron datos para probarla. |
| Pruebas y compilación | `npm test`: 99 aprobadas y cuatro de emulador omitidas. `npm run build`: aprobado, incluidas las verificaciones del manual, demostración pública y aislamiento de módulos privados. Las reglas de Firestore no cambian. |

`no-cache` permite almacenar el HTML, pero exige validarlo antes de reutilizarlo. Un navegador que conserve una respuesta anterior bajo el antiguo `max-age=3600` puede seguir usándola hasta que venza su plazo original: ninguna cabecera nueva puede modificar una respuesta local que todavía no vuelve a consultar al servidor. Tras obtener la nueva política, las visitas posteriores revalidan sin borrar caché manualmente. La evidencia HTTP detallada queda en `.firebase/catalog-cache-verification.json`, fuera de Git.

### Precio final automático y personalizado

Se añade una capa Decimal independiente sobre la receta intacta: redondeo siempre hacia arriba a $1/$5/$10 (predeterminado $5), precio manual fijo y regreso a automático. **Margen inicial** se usa como mínimo para advertir sobre personalizados. Precio calculado queda interno y visible como referencia; catálogo y nuevas cotizaciones usan el precio de venta con IVA, cuyo impuesto se desglosa sin duplicarlo. Los snapshots anteriores permanecen iguales. El manual compartido y el libro exportado se actualizan.

`npm test`: **117 aprobadas**, cuatro pruebas de emulador omitidas en esa ejecución. `npm run test:rules`: **cuatro aprobadas**, incluidos campos nuevos, conservación del personalizado al cambiar redondeo y guardado de una cotización con pérdida. `npm run build`: aprobado, con manual sincronizado y auditoría pública sin módulos privados. No se modificaron las fórmulas de receta ni las reglas.

Se publicó sólo Hosting y se verificaron cinco rutas y los 13 recursos de producción. No había modelos públicos visibles durante la comprobación, por lo que no fue necesario actualizar documentos públicos. El reporte de campos, archivos y los ocho criterios está en [PRECIOS_FINALES_VALIDACION.md](../docs/PRECIOS_FINALES_VALIDACION.md).
