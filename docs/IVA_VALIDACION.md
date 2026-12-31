# IVA sobre el precio final — CRVA

## Corrección

La inversión del impuesto estaba en `cotizador-velas-app/src/domain/finalPrice.ts`: el automático redondeaba `calculated.final` (con IVA) y después se obtenía la base con `final / (1 + IVA)`. El personalizado también pasaba por esa división. En consecuencia, una venta de $50 al 16% conservaba $50 a pagar y reducía la base a $43.10.

Ahora el calculado de referencia es `costo / (1 − margen)`, sin IVA. El precio final del modelo es esa base redondeada hacia arriba o el personalizado. En el contrato del motor, `price` es la base de venta y `final` es el total unitario después del impuesto:

- Subtotal = suma de `price × cantidad`.
- IVA = subtotal × tasa seleccionada.
- Total = subtotal + IVA.
- Utilidad = subtotal − costo del pedido; margen efectivo y recargo usan importes sin IVA.

No se modifican tasas, selector, persistencia del borrador, fórmulas de receta/costo/margen, campos de datos ni reglas de Firestore. No hay migración ni recálculo de snapshots existentes. El historial, Vista cliente, PDF y WhatsApp siguen leyendo sus cifras capturadas.

## Archivos

Rutas relativas a `cotizador-velas-app/` salvo indicación:

| Área | Archivos |
| --- | --- |
| Precio y proyección pública | `src/domain/finalPrice.ts`, `src/domain/publicCatalogProjection.ts` |
| Vistas y notas corregidas | `src/pages/CotizadorPage.tsx`, `CatalogoPage.tsx`, `ParametrosPage.tsx`, `src/components/models/CompactModelCard.tsx` |
| Libro Excel | `src/services/xlsxService.ts` |
| Manual web, SVG y Markdown | `src/manual/modules.ts`, `src/manual/diagrams.ts`, `../docs/MANUAL_DE_USUARIO.md` |
| Documentación técnica | `README.md` |
| Pruebas | `src/domain/finalPrice.test.ts`, `publicCatalog.test.ts`; `src/services/quoteService.test.ts`, `outputs.test.ts`; `src/adapters/local/local.test.ts`, `publicCatalog.test.ts`; `src/pages/flows.test.tsx`, `modelCards.test.tsx`, `publicCatalogAdmin.test.tsx` |

Modelos y la proyección pública muestran `price`, sin IVA, incluso con IVA inicial de 16%. El catálogo público no tenía leyenda de IVA incluido y no recibe textos comerciales nuevos ni campos internos. Su esquema y reglas permanecen intactos. La republicación existente continúa a través de Actualizar catálogo público.

Excel redondea antes del IVA, calcula utilidad desde la base y suma subtotal más impuesto. Sus indicadores unitarios siguen ese orden. Se corrigió también la columna Con IVA de Mayoreo del libro, que restaba la tasa en lugar de sumarla. Resumen y Mayoreo de la aplicación ya aplicaban IVA encima mediante `pricing`; se conservan esas fórmulas y su carácter de análisis de receta.

## Verificaciones

| Criterio | Evidencia automatizada |
| --- | --- |
| $50 al 16% | Motor y pantalla: unitario sin IVA $50.00, IVA $8.00, total $58.00. También se comprueban 8% ($54.00) y 0% ($50.00). |
| Automático y redondeo | Con múltiplos de $1, $5 y $10, cambiar IVA mantiene calculado, base, utilidad, margen efectivo, recargo y diferencia. |
| Pedido mixto | Dos automáticas de $35 y tres personalizadas de $50: subtotal $220.00, IVA $35.20 y total $255.20. Al 0%, subtotal y total son $220.00 y la utilidad permanece igual. |
| Salidas comerciales | PDF, WhatsApp y Vista cliente conservan los importes del snapshot y excluyen información interna. Pruebas de Excel verifican base, impuesto y total en las fórmulas exportadas. |
| Guardado nuevo e historial | Repositorio local guarda $50 + $8 = $58; mantiene una cotización anterior de $43.10 + $6.90 = $50 incluso después de cambiar insumos y Parámetros. |
| Manual | Fuentes web, diagrama SVG y Markdown explican el orden y la opción 0%; `manual:check` comprueba sincronización. |

`npm test`: **131 aprobadas**, cuatro pruebas de reglas omitidas por no ejecutar el emulador. No hay cambios de reglas ni adaptadores Firebase.

`npm run build`: aprobado, con TypeScript, sincronización del manual, proyección demo y auditoría del catálogo público sin módulos privados.

## Despliegue y comprobación en vivo

Se desplegó únicamente Firebase Hosting a `https://crva-dcb50.web.app`, proyecto `crva-dcb50`.

En una pestaña nueva de Chrome se seleccionó el modelo existente Vela de prueba por Ivis, personalizado de $50.00. Con 16% se observaron base $50.00, IVA $8.00 y total $58.00. Con 0% se observaron base y total $50.00 e IVA $0.00. En ambos casos permanecieron utilidad $35.11, margen efectivo 70.22% y recargo 235.8%.

Después se agregó la Vela aromatica- tarjeta navideña existente, automática de $35.00. Una pieza de cada modelo al 16% mostró subtotal $85.00, IVA $13.60 y total $98.60; el unitario automático permaneció en $35.00 sin IVA y $40.60 con IVA. Sólo se modificó el borrador temporal de esa pestaña: no se guardaron cotizaciones de prueba ni se editaron documentos de negocio.

Las rutas `/`, `/catalogo`, `/modelos`, `/cotizaciones` y `/manual` respondieron HTTP 200 con el mismo HTML del build local y `Cache-Control: no-cache`. Los trece assets publicados coincidieron byte por byte con `dist/assets`.
