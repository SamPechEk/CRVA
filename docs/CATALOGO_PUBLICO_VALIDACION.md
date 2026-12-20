# Catálogo público y tarjetas con foto — CRVA

## Cambios

| Área | Archivos principales |
| --- | --- |
| Foto contenida, cuerpo siempre en flujo normal y fallback de imagen | `src/components/common/CandleMedia.tsx`, `src/index.css`, `src/pages/modelCards.test.tsx` |
| Contrato público estricto y guardas sin modificar las fórmulas | `src/domain/publicCatalog.ts`, `publicCatalogProjection.ts`, `types.ts`, `validations.ts` |
| Lectura aislada y sincronización | `src/ports/publicCatalog.port.ts`, `src/adapters/firebase/publicCatalog.reader.ts`, `publicCatalog.writer.ts`, `firestore.repositories.ts`, adaptadores locales |
| Página sin login y separación de módulos | `src/App.tsx`, `src/InternalApp.tsx`, `src/pages/PublicCatalogPage.tsx`, `src/services/publicCatalogContainer.ts`, `src/publicCatalog.css`, `vite.config.ts` |
| Edición de publicación, orden y teléfono | `src/pages/CatalogoPage.tsx`, `src/pages/ParametrosPage.tsx` |
| Reglas y pruebas con solicitudes al emulador | `firestore.rules`, `src/adapters/firebase/rules.emulator.test.ts` |
| Demostración sin datos internos en el visitante | `scripts/generate-public-catalog-demo.mjs`, `scripts/publicCatalogDemoSource.ts`, `src/generated/publicCatalogDemo.json` |
| Auditoría del código público descargado | `scripts/check-public-boundary.mjs`, `vite.config.ts` |
| Operación y manual sincronizado | `cotizador-velas-app/README.md`, `src/manual/modules.ts`, `docs/MANUAL_DE_USUARIO.md` |

Las rutas `src/` y `scripts/` de esta tabla son relativas a `cotizador-velas-app/`. `src/domain/formulas.ts` permanece intacto.

## Criterios comprobados

| Criterio | Evidencia |
| --- | --- |
| Ruta pública, datos visibles y precio correcto | Pruebas de `/catalogo` sin importar el contenedor privado ni `useAuth`; proyección comparada con `calculateModel(...).final`; filtros por nombre, orden numérico/nombre y orden por precio en cliente. |
| Ninguna lectura privada del visitante | Prueba del adaptador registra únicamente `publicCatalog` filtrada por `isVisible == true` y `publicCatalog/_config`; auditoría de módulos de producción rechaza dependencias de código privado. |
| Seguridad frente a solicitudes directas | En el emulador, contexto sin sesión lee visibles y `_config`; fallan lectura directa de oculto, consulta de ocultos, listado sin filtro, lecturas/listados de colecciones privadas y escrituras públicas. |
| Campos permitidos y tipos | Las reglas y Zod rechazan campos adicionales, confusión de `_config` con modelo, precios cero/negativos/no numéricos, `isVisible` no booleano, orden no entero y otros tipos inválidos. |
| Ocultar, desactivar y recalcular | Pruebas del repositorio Firebase real conectado al emulador y del adaptador local: al cambiar el insumo se conserva el precio publicado hasta actualizar; después cambia conforme al dominio; ocultar/desactivar elimina la proyección. |
| Guardas antes de publicar | Pruebas puras y de interfaz bloquean foto ausente, presentación vacía y precio de cero; un guardado inválido no deja el modelo local marcado como visible. La actualización retira modelos ahora inválidos y devuelve sus motivos. |
| WhatsApp y texto comercial | Se comprueba el mensaje prellenado exacto, el teléfono sólo con dígitos, la ausencia de botón sin número válido y la conservación de descripciones vacías. El panel valida teléfono antes de guardar. No se envían mensajes de prueba. |
| Orden editable | Prueba de formulario modifica Orden en catálogo público, guarda y verifica el DTO publicado. |
| Tarjetas con/sin foto | Prueba monta tarjetas lado a lado con una URL real existente en Cloudinary y sin foto, verifica nombre, presentación, costos, precio y acciones en ambas; el error de imagen conserva el cuerpo y activa el placeholder. La misma ranura de medios se reutiliza en el catálogo público. |
| Panel y cotizaciones | Suite existente de autenticación, fórmulas, snapshots, PDF, repositorios y flujos internos. |
| Demostración | El lector local no escribe y sólo lee su proyección pública; no consulta la base privada. La semilla sin fotos no cumple las guardas y no se publica automáticamente. |

## Tarjetas: diagnóstico y límite de verificación visual

El marcado anterior colocaba una imagen de tamaño intrínseco en una cuadrícula con fila implícita dentro de un bloque de altura fija. La imagen no tenía una ranura recortada propia. La corrección acota el contenedor, fija el tamaño de su fila y saca la imagen del cálculo intrínseco mediante posicionamiento dentro de ese contenedor. El cuerpo de cada tarjeta es una sección flexible independiente en flujo normal, compartida por fotos y placeholders. Las alturas existentes de escritorio y móvil se conservan.

No se pudo reproducir ni revisar visualmente el defecto en Chrome durante esta entrega: el control del navegador no inició y devolvió `windows sandbox failed: CreateProcessWithLogonW failed: 3`. La referencia de imagen real se obtuvo mediante una lectura autorizada de los identificadores y fotos de los modelos, sin modificar esos documentos. Las pruebas de renderizado con jsdom verifican contenido y estructura; no certifican la geometría real a distintos anchos. La inspección visual de tarjetas en escritorio/móvil queda pendiente.

## Operación

La publicación requiere una decisión expresa por modelo. Los modelos de producción existentes sin preferencia pública y los nuevos modelos/copias empiezan ocultos. No se rellenan descripciones, fotografías ni precios para completar modelos automáticamente. El catálogo puede mostrar “Pronto habrá velas disponibles” hasta completar y publicar productos reales.

El precio público corresponde a menudeo con margen e IVA iniciales; no expone esos parámetros. Al ocultar se elimina el documento derivado. La fecha de configuración indica la última actualización publicada, incluida identidad/contacto. Tras modificar compras o parámetros de precio, o restaurar un respaldo, se usa Actualizar catálogo público.

## Resultado de las verificaciones

- `npm test`: 99 pruebas aprobadas; las cuatro del emulador se omiten en esta ejecución y se ejecutan aparte.
- `npm run test:rules`: cuatro pruebas aprobadas contra el emulador Firestore, incluidas las solicitudes anónimas y la sincronización del repositorio Firebase real.
- `npm run build`: aprobado, sin errores TypeScript; manual y demostración sincronizados. La auditoría del código público no detectó módulos privados.
- No se publicaron modelos de prueba ni se completaron datos comerciales automáticamente.
- Se desplegaron Hosting y las reglas en `crva-dcb50`. `/catalogo` respondió HTTP 200 y tanto HTML como recursos iniciales coincidieron con `dist/`.
- En producción, las solicitudes sin credenciales devolvieron 403 al leer `models`, `materials`, `quotes`, `settings`, consultar ocultos o listar `publicCatalog` sin filtro. La consulta de visibles devolvió 200 con cero productos. `_config` todavía no existe (404); se creará al guardar Parámetros o publicar desde Modelos.

## Rediseño editorial del catálogo público

Esta entrega cambia únicamente la presentación de `/catalogo`. `PublicCatalogPage.tsx` incorpora portada, índice de controles, fichas numeradas, bloques de ocho productos con folios discretos y contraportada. `publicCatalog.css` aporta el papel con margen y sombra tenue, Georgia editorial, reglas finas, fotografías de proporción 4:5 sin recorte del producto y una cabecera pequeña que permanece al desplazarse. Se conservan los tokens cálidos de ambos temas.

Los únicos archivos funcionales modificados son `src/pages/PublicCatalogPage.tsx` y `src/publicCatalog.css`. Se amplían las pruebas en `src/pages/PublicCatalogPage.test.tsx` y se actualiza este informe. No se modifican reglas, contratos, lectores, publicadores, fórmulas, repositorios, datos, configuración de Hosting ni páginas internas. Se compararon las declaraciones de los cinco selectores de controles internos que comparten el archivo CSS: permanecen idénticas. Todos los selectores nuevos quedan limitados a clases públicas.

La numeración 01, 02… es editorial y sigue el orden mostrado tras buscar u ordenar. La referencia usa ahora **Ref. + code**, copiado del código real al publicar; nunca muestra `modelId` ni consulta `models` desde el navegador público. Las publicaciones antiguas sin `code` no muestran referencia hasta actualizarse. La fecha usa exclusivamente `_config.updatedAt`, en mes y año, sin inventar temporada. El teléfono y la fecha se omiten cuando no existen; las descripciones vacías siguen vacías.

| Criterio | Verificación |
| --- | --- |
| Portada, índice, fichas y contraportada | Pruebas de renderizado verifican las secciones accesibles, fecha real, referencia pública y numeración que cambia con el orden y la búsqueda. Los bloques de ocho se calculan después de filtrar y ordenar, sin paginación de red. |
| Datos exactos y privacidad | La prueba conserva byte a byte el payload recibido y sólo realiza la carga inicial. Las pruebas existentes del lector aislado y la auditoría de compilación siguen pasando. No se añaden consultas ni escrituras. |
| Búsqueda, orden y estados | Se conservan las pruebas de búsqueda por nombre, orden de precios, visibilidad, carga, vacío y error con reintento. |
| Tema y WhatsApp | La prueba cambia a modo oscuro, comprueba que los enlaces permanecen iguales y verifica el contacto en portada/contraportada. Sin configuración no se generan teléfono, fecha ni enlaces. Se reutiliza `publicOrderUrl` sin cambios. |
| Accesibilidad y contraste | Nombre alternativo de fotos, regiones etiquetadas, etiquetas persistentes, salto al contenido, foco visible y controles de al menos 44 px. Se reutilizan los pares de tokens de texto/superficie que pasan las pruebas AA de ambos temas. |
| Móvil y escritorio | CSS: una columna por debajo de 420 px, dos hasta 899 px, tres hasta 1199 px y cuatro desde 1200 px. Las fotos ocupan un contenedor independiente; referencias y textos largos pueden envolver sin alturas fijas ni recorte del cuerpo. Falta verificación geométrica en navegador. |
| Impresión | Estilos públicos de impresión fuerzan papel blanco y texto oscuro, dos columnas, fotografías de 48 mm y `break-inside: avoid` en fichas. Ocultan buscador, selector de tema, cabecera fija, botones, enlaces de pedido y crédito. Se mantienen teléfono, fecha y precios como texto. La vista previa impresa no pudo revisarse. |
| Pruebas y compilación | `npm test`: **101 aprobadas**, cuatro del emulador omitidas (no cambian reglas). `npm run build`: aprobado, incluidos TypeScript, manual, demostración y aislamiento público. |

El control del navegador volvió a fallar al iniciar con `trusted Node process exited unexpectedly; kernel reset`. Por ello las pruebas de estructura e interacción no se presentan como una revisión visual real ni como certificación de paginado físico. La numeración por bloque es editorial; el número de hojas físicas depende del papel, contenido y ajustes de impresión.

Se publicó únicamente Hosting. Se compararon los documentos públicos visibles y `_config` antes y después: permanecieron idénticos. `/catalogo`, `/modelos` y `/` respondieron HTTP 200 con el HTML de `dist/` y `Cache-Control: no-cache`; los recursos iniciales JS/CSS coincidieron byte a byte y conservaron la caché larga con `immutable`. La evidencia está en `.firebase/catalog-editorial-verification.json`, excluida de Git.

## Corrección de referencia, portada y contraste

Se atendieron los puntos 1 y 3. El punto 2 sobre WhatsApp fue retirado expresamente: no se modifica su validación, configuración ni reglas y no se cambia `_config`.

| Punto | Cambios y evidencia |
| --- | --- |
| Referencia real | `src/domain/publicCatalog.ts` admite `code` opcional y `publicCatalogProjection.ts` lo copia de `model.code` tanto al guardar como al actualizar el catálogo. `PublicCatalogPage.tsx` sólo muestra referencia cuando hay código; nunca usa el UUID como texto. |
| Compatibilidad y reglas | `firestore.rules` agrega únicamente `code` a la lista de campos de modelos públicos y valida que sea string si existe. Los campos obligatorios previos y el resto de reglas permanecen iguales. Las pruebas del dominio y del emulador aceptan documentos antiguos sin código y rechazan códigos de otro tipo; también verifican la sincronización al guardar y actualizar. |
| Cabecera única | Se elimina la barra superior con el nombre repetido. El único selector de tema queda dentro de la portada. La prueba de interfaz verifica una portada, un título principal y un selector que sigue cambiando a modo oscuro. La contraportada conserva su función de cierre del folleto. |
| Contraste | `src/publicCatalog.css` refuerza únicamente el secundario público: `#574B42` en claro y `#D2C4B7` en oscuro. Las pruebas miden al menos **7:1** contra papel y lienzo de ambos temas, por encima del mínimo AA de 4.5:1. Metadatos, presentación, descripción y referencia heredan estos valores. Impresión conserva el secundario oscuro sobre blanco incluso si se parte del modo oscuro. Los tokens del panel interno no cambian. |

Pruebas actualizadas: `src/domain/publicCatalog.test.ts`, `src/adapters/local/publicCatalog.test.ts`, `src/adapters/firebase/rules.emulator.test.ts` y `src/pages/PublicCatalogPage.test.tsx`. La documentación operativa se actualiza en `cotizador-velas-app/README.md` y este informe. `npm test`: **105 aprobadas**, cuatro del emulador omitidas en esa ejecución. `npm run test:rules`: **cuatro aprobadas**. `npm run build`: aprobado, incluida la auditoría de aislamiento público. La verificación de cabecera, código, ausencia de UUID y tema se realizó con pruebas locales de interfaz; no se presenta como una revisión visual manual en Chrome.

Se publicaron Hosting y el ajuste acotado de reglas. En el único modelo público visible se añadió exclusivamente `code: PRUEBA-IVIS`, leído del código real del modelo mediante una consulta limitada a ese campo. La escritura usó máscara de actualización sólo para `code` y una precondición de versión para evitar sobrescribir cambios concurrentes. La comparación antes/después confirmó idénticos todos los demás campos públicos; no se recalcularon precios ni se modificaron visibilidad, datos privados o `_config`. `/catalogo` respondió HTTP 200 con `no-cache` y los recursos JS/CSS iniciales coincidieron byte a byte con `dist/`. Evidencia local: `.firebase/catalog-code-verification.json` (excluida de Git).
