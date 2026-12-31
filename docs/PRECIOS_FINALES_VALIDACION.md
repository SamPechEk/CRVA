# Precio final automático y personalizado — CRVA

## Modelo de datos y alcance

- Modelos: `priceIsCustom?: boolean` y `customFinalPrice?: string | null` (MXN con hasta dos decimales). Sin bandera se interpreta Automático; Volver al automático elimina la personalización.
- Parámetros: `finalPriceRounding?: 1 | 5 | 10`. Ausente significa **5**.
- `calculatedPrice` y el precio final automático se derivan al calcular: no se persiste una copia que pueda quedarse obsoleta. La referencia sigue usando `Costo / (1 − Margen)` y el IVA existentes.
- El redondeo se aplica **después del IVA**, siempre hacia arriba. En el Cotizador los automáticos respetan su margen e IVA seleccionados; el personalizado es un total con IVA fijo, del cual se desglosan base e impuesto. La utilidad efectiva puede ser negativa.
- **Margen inicial** sirve también como margen mínimo de advertencia para personalizados, según la aclaración del propietario. Los avisos no bloquean guardar; las validaciones de formato y de publicación pública siguen vigentes.
- No se modifican `domain/formulas.ts`, `firestore.rules`, índices, snapshots existentes ni el contrato de campos públicos. No hay migración destructiva ni escrituras masivas de modelos automáticos.

## Archivos principales

| Área | Archivos relativos a `cotizador-velas-app/` |
| --- | --- |
| Capa Decimal de precio de venta | `src/domain/finalPrice.ts`, `finalPrice.test.ts` |
| Campos y validación | `src/domain/types.ts`, `validations.ts` |
| Edición y comparación de precios | `src/pages/CatalogoPage.tsx`, `ParametrosPage.tsx` |
| Cotizador y snapshots nuevos | `src/pages/CotizadorPage.tsx`, `src/services/quoteService.ts` |
| Proyección pública segura | `src/domain/publicCatalogProjection.ts` |
| Fragmentos de esquema compartidos con compras | `src/services/shoppingService.ts` (sin cambio de sus cálculos) |
| Libro de exportación | `src/services/xlsxService.ts` |
| Manual sincronizado | `src/manual/modules.ts`, `diagrams.ts`, `../docs/MANUAL_DE_USUARIO.md` |
| Guía técnica | `README.md` y este informe |

Se actualizan las pruebas de dominio, repositorio local, adaptador Firebase en emulador, Modelos, Parámetros, Cotizador, catálogo público y exportaciones para el precio de venta. Las 17 pruebas originales de fórmulas exactas se conservan y pasan.

## Verificación de los ocho puntos

| Punto | Evidencia |
| --- | --- |
| 1. Automático e insumos | Prueba de interfaz duplica los precios de los insumos existentes, refresca la caché y comprueba el cambio de calculado y final. El dominio también prueba que cambia el costo y mantiene su fórmula. |
| 2. Personalizado fijo | Edición de receta de Parafina mantiene $25 mientras cambia el calculado y su diferencia negativa. Pruebas de dominio cubren cambios de receta, margen y redondeo; el valor guardado sigue igual. |
| 3. Volver al automático | La interfaz vuelve al redondeado actual, oculta el botón y guarda `priceIsCustom=false`; no restaura un precio antiguo. |
| 4. Modo global | El selector inicia en $5 para parámetros antiguos; al guardar $10 cambia el automático y conserva el personalizado. El emulador verifica la persistencia del modo y el precio personalizado republicado. |
| 5. Advertencias | $25 en VEL-01 cubre el costo, pero queda bajo el Margen inicial del 30%; $1 queda bajo costo. Ambos avisos aparecen antes de guardar y el botón sigue habilitado. El repositorio y el emulador aceptan una cotización con pérdida sin alterar su total. |
| 6. Precio público y privacidad | La proyección usa el precio de venta: automático o personalizado. No incluye precio calculado, costo, margen ni bandera. Pasan las pruebas del lector público y la auditoría de aislamiento de producción. |
| 7. Manual | Se actualizan los apartados existentes de Modelos, Cotizador y Parámetros, el diagrama de precio y sus ejemplos; Markdown y web comparten fuente. `manual:check` pasa. |
| 8. Regresiones | `npm test`: **117 aprobadas**, cuatro de emulador omitidas en esa ejecución. `npm run test:rules`: **cuatro aprobadas**. `npm run build`: aprobado, incluidos TypeScript, manual, demostración pública y auditoría de módulos privados. |

La prueba de snapshot conserva su objeto completo tras cambiar parámetros e insumos; duplicar conserva los importes capturados. Los datos antiguos sin campos nuevos se leen como automáticos y el respaldo conserva los personalizados. El libro Excel mantiene el calculado original, añade el precio final y usa éste en los totales y precios unitarios de su hoja Cotizador. La validación de interfaz usa jsdom; no equivale a una inspección visual manual del navegador.

## Publicación

Se publicó únicamente Hosting en `crva-dcb50`. `/`, `/modelos`, `/parametros`, `/catalogo` y `/manual` devolvieron HTTP 200 con el HTML compilado y `no-cache`. Los 13 recursos de `/assets/` coincidieron byte a byte con `dist/` y conservaron caché larga con `immutable`.

La comprobación de los precios públicos actuales encontró **cero modelos visibles**, por lo que no se escribió ningún precio ni se activó ningún producto. Las próximas publicaciones desde Modelos usarán la nueva capa. No se ejecutó ninguna migración, no se modificaron modelos privados ni cotizaciones guardadas y no se publicaron reglas o índices nuevos. Evidencia local excluida de Git: `.firebase/final-price-hosting-verification.json` y `.firebase/final-price-publication.json`.
