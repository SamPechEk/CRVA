# Tarjetas compactas e iconos de acciones — CRVA

## Alcance

Se reorganiza la presentación de Modelos y las acciones de las pantallas existentes. Permanecen intactos dominio, precios, costos, recetas, servicios, adaptadores, datos semilla, reglas, índices y dependencias. No cambia la tabla de Comparativa del catálogo: sólo se coloca dentro de un desplegable cerrado inicialmente.

La tarjeta muestra miniatura de 64 × 56 px o Sin foto, código, nombre, presentación no vacía, precio final y, únicamente cuando corresponde, una etiqueta pequeña Personalizado. Editar y el ojo siguen directamente accesibles. El chevron abre costo, calculado, diferencia con signo, orden e instrucciones y checklist. El menú … contiene Duplicar y Desactivar, sin cambiar la confirmación existente.

El ojo es un botón nativo con `aria-pressed`, nombre accesible, tooltip y símbolo Eye/EyeOff. Publicar pasa por las mismas guardas y repositorios. Si faltan datos, el botón abre un diálogo con los motivos exactos y acceso a Editar receta; no ejecuta ningún guardado. Un modelo visible se puede ocultar con el ojo, y el editor mantiene su bloqueo previo si se intenta guardar una publicación incompleta.

## Archivos principales

| Área | Archivos relativos a `cotizador-velas-app/` |
| --- | --- |
| Botón de icono y menú accesible | `src/components/common/IconAction.tsx`, `ActionMenu.tsx` |
| Tarjeta compacta y organización de Modelos | `src/components/models/CompactModelCard.tsx`, `src/pages/CatalogoPage.tsx` |
| Estilos y áreas táctiles | `src/index.css`, `src/shopping.css` |
| Acciones globales | `src/pages/CotizadorPage.tsx`, `InsumosPage.tsx`, `MayoreoPePage.tsx`, `HistorialPage.tsx`, `ComprasPage.tsx`, `ClientesPage.tsx`, `ParametrosPage.tsx`, `ManualPage.tsx` |
| Controles compartidos | `src/components/common/UI.tsx`, `ClientPreviewModal.tsx`, `src/components/layout/AppShell.tsx`, `src/components/shopping/QuoteImportModal.tsx`, `src/theme/ThemeToggle.tsx` |
| Pruebas de interacción | `src/pages/modelCards.test.tsx`, `publicCatalogAdmin.test.tsx` |
| Manual sincronizado | `src/manual/modules.ts`, `content.ts`, `../docs/MANUAL_DE_USUARIO.md` |

Resumen no contiene botones de acción que necesiten sustitución: sus selectores conservan las etiquetas. Los enlaces de navegación también conservan los nombres de sección. No se cambia el diseño del catálogo público.

## Criterios comprobados

| Punto | Verificación |
| --- | --- |
| 1. Resumen por defecto | Las pruebas exigen precio final visible y ausencia de costo, calculado, Automático y texto administrativo hasta abrir detalle. Foto y placeholder conservan los controles junto a la identidad. |
| 2. Personalizado | Etiqueta pequeña junto al precio; diferencia sólo en detalle, sin repetir el precio final dentro de éste. |
| 3. Ojo válido y persistencia | Prueba con repositorio local real: publica, comprueba el DTO público, desmonta y vuelve a cargar la pantalla; conserva estado y permite ocultar. |
| 4. Ojo bloqueado | Prueba comprueba diálogo de faltantes y cero llamadas a guardar. Se verifica el acceso directo al editor. En Chrome local, Enter sobre el ojo sin foto abre el diálogo y Escape lo cierra. |
| 5. Detalle | Cerrado por defecto; las pruebas abren costo, calculado, orden y checklist. Chrome confirma apertura y cierre mediante el chevron. |
| 6. Menú … | Las pruebas recorren opciones con flechas, Home/End y Escape, verifican foco y tooltip, guardan una copia y comprueban que Desactivar no actúa al cancelar y sí actúa al confirmar. Chrome confirma ArrowDown, foco en Duplicar y Escape sin ejecutar acciones. |
| 7. Barra y comparativa | Barra baja en escritorio, sin explicación permanente. Comparativa cerrada inicialmente y expandible; tabla interior y cálculos conservados. |
| 8. Móvil y teclado | Revisión real en Chrome a 375 × 812 px: ancho útil 360 px y `scrollWidth=360`; tarjetas de 328 px. Sin desbordamiento horizontal, incluso al abrir Comparativa. Ojo de 99 × 44 px e iconos de 44 × 44 px. Se restableció el viewport al terminar. |
| 9. Iconos coherentes | Pencil edita; Plus agrega; Copy duplica; ClipboardCopy copia al portapapeles; Archive desactiva; Trash2 quita; chevrons expanden; ArrowLeft vuelve; Ellipsis abre secundarios. Tooltips y nombres accesibles en acciones sin palabras. Guardar, eliminar definitivamente, confirmar, formatos de descarga, vista cliente y acciones contextuales/ambiguas conservan texto. |
| 10. Manual y regresión | Se actualiza la sección existente de Modelos y la simbología común. `npm test`: **122 aprobadas**, cuatro de emulador omitidas (no hay cambios de reglas). `npm run build`: aprobado, con manual sincronizado y auditoría pública sin módulos privados. |

## Comprobación visual

El control de Chrome funcionó en esta entrega. Se revisó la pantalla local usando el modo demo existente y sus cuatro modelos v4: no se inventaron materiales ni se escribieron datos de producción. Se verificaron las tarjetas en escritorio oscuro y móvil claro, se volvió al tema oscuro original y se restableció el viewport. En escritorio se midieron ancho útil y scroll de 1521 px, sin desbordamiento. Se inspeccionaron foco, nombres accesibles, tooltips y áreas táctiles a partir del DOM renderizado.

Las comprobaciones de precios, publicación y persistencia usan los repositorios locales de las pruebas y los cálculos existentes; no se modificaron datos reales para ensayar publicación, duplicado o desactivación.

## Publicación y verificación en producción

Con la autorización posterior de desplegar y sincronizar GitHub, se publicó únicamente Firebase Hosting del proyecto `crva-dcb50`. No se desplegaron reglas ni índices y no se modificaron documentos de negocio durante la revisión.

En Chrome se comprobaron las siete tarjetas reales de `/modelos`: miniatura y cuerpo visibles juntos en el modelo con foto, etiqueta Personalizado y diferencia sólo dentro del detalle. El ojo de un modelo incompleto abrió la lista de faltantes sin guardar. En móvil de 375 × 812 px, el ancho útil y `scrollWidth` fueron ambos de 360 px y el ojo conservó 44 px de altura. Se restableció el viewport al finalizar.

Las rutas `/`, `/modelos`, `/catalogo`, `/manual` e `/insumos` devolvieron HTTP 200 y el mismo `index.html` de la compilación local, con `Cache-Control: no-cache`. Los trece archivos de `dist/assets` coincidieron byte por byte con los publicados; los assets conservan caché larga `immutable`.
