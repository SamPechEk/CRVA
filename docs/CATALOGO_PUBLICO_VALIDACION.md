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
