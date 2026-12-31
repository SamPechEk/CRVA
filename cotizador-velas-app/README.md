# Cotizador de velas artesanales

Aplicación SPA en español que reproduce el dominio del libro `cotizador_velas_editable-v4.xlsx`. React 18, TypeScript estricto, Vite, Tailwind, React Router 6, TanStack Query, Recharts, Decimal.js, Firebase Spark y Cloudinary unsigned. No requiere backend ni Firebase Storage.

## Inicio rápido

Requiere Node 22+ y npm. Desde este directorio:

```sh
npm ci
cp .env.example .env
npm run dev
```

Abre la URL que imprime Vite. Sin configuración remota, la pantalla de acceso permite **Abrir modo de prueba local**. Inicializa después los datos v4. Este modo usa localStorage en ese navegador, sin autenticación ni sincronización, y folios `DEMO-…`. Se activa voluntariamente por sesión; también puede usarse `VITE_DATA_PROVIDER=demo` durante desarrollo. No lo uses como sistema de producción compartido. Salir de este modo conserva los datos locales para la siguiente sesión. El proveedor de producción por defecto es Firebase.

## Configurar Firebase Spark sin tarjeta

1. Crea un proyecto en Firebase Console y conserva el plan Spark. Registra una app web. Copia API key, Auth domain, Project ID y App ID a las variables `VITE_FIREBASE_*` de `.env`.
2. Activa Authentication → Sign-in method → Email/Password y/o Google. Crea las cuentas que necesites y verifica sus correos (Google entrega correo verificado). La app no crea cuentas públicas ni contiene contraseñas. Añade los dominios de Hosting y localhost a Authorized domains cuando corresponda.
3. Crea Cloud Firestore en modo producción y elige su región. No actives Storage, Functions ni facturación para este proyecto.
4. Publica `firestore.rules` y autoriza cada cuenta en Firestore con un documento `accessUsers/{uid}` que contenga `active: true` (booleano). El UID se copia de Authentication → Usuarios. Consulta el procedimiento detallado más abajo. No se usa `VITE_ALLOWED_EMAILS`: las variables de entorno sólo configuran las conexiones, y las reglas verifican la membresía en Firebase en cada solicitud.
5. Instala dependencias y usa el CLI incluido:

```sh
npx firebase login
npx firebase use --add
npx firebase deploy --only firestore:rules,firestore:indexes
npm run build
npx firebase deploy --only hosting
```

6. Entra con una cuenta autorizada y pulsa **Cargar datos iniciales del Excel (v4)**. Es una transacción: no sobreescribe catálogos existentes. Se incluyen únicamente los 18 insumos, cuatro modelos, seis fijos y cuatro tarifas del Excel. Clientes, fotos, proveedores e identidad comercial quedan vacíos.

Las claves web de Firebase son configuración pública; las reglas constituyen la autorización. Nunca pongas credenciales de servicio en variables `VITE_*`. `.env` se excluye de Git.

## Administrar acceso desde Firebase

El correo no se guarda en el código ni en variables de entorno. Authentication verifica la identidad; Firestore concede el permiso por UID, que es estable para esa cuenta.

1. En **Authentication → Usuarios**, crea la cuenta con Correo/contraseña (elige su contraseña directamente en Firebase, nunca en el chat), o deja que inicie sesión con Google para que aparezca en la lista. Un primer intento de Google sin permiso se rechaza en el cotizador pero deja la identidad creada en Authentication.
2. Copia el **UID** de la cuenta. En **Firestore → Datos**, crea la colección **`accessUsers`** si aún no existe.
3. Crea un documento cuyo ID sea exactamente ese UID y agrega **`active`**, tipo **boolean**, valor **`true`**. No uses la cadena de texto `"true"`.
4. El usuario debe tener el correo verificado. Con Correo/contraseña, el primer acceso desde el cotizador envía un enlace de verificación y cierra la sesión; abre ese enlace en el buzón y vuelve a entrar. Si se limita el envío por muchos intentos, espera antes de reintentarlo. Un correo Hotmail puede usar este método; Google requiere que el correo esté asociado a una cuenta de Google.
5. Para agregar otra persona, repite los pasos con su propio UID. Para revocar acceso, cambia **`active` a `false`**. No necesitas editar código, variables de entorno ni reconstruir/publicar la aplicación.

La colección se administra sólo desde Firebase Console con permisos administrativos (o un Admin SDK de confianza). La aplicación no puede crear ni editar permisos, y cada usuario sólo puede leer su propio documento de acceso. Las reglas exigen además correo verificado para cualquier dato de negocio. Cambiar un correo no transfiere automáticamente el permiso a otro UID. No agregues documentos con direcciones de correo como ID.

Firestore evalúa el permiso en las solicitudes al servidor. Los datos previamente descargados al navegador no pueden revocarse retroactivamente. Los respaldos de la app excluyen Auth y `accessUsers`: restaurar un catálogo nunca concede acceso a nuevos usuarios. Mantén un registro administrativo de los UIDs autorizados por separado.

## Cloudinary Free

1. Crea una cuenta Cloudinary Free. En Settings → Upload crea un **Unsigned Upload Preset**. Restringe formatos a JPG/PNG/WebP, deshabilita sobrescritura, activa `disallow_public_id` y configura una carpeta dedicada. La app limita los archivos a 5 MB; [Cloudinary no admite un límite de tamaño por preset](https://cloudinary.com/documentation/upload_presets). Ese control del cliente no impide cargas directas fuera de la app, que quedan sujetas a los límites de la cuenta.
2. Copia cloud name y preset a `VITE_CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_UPLOAD_PRESET`. No se usa API secret en frontend.
3. Desde Modelos o Parámetros sube una foto/logo. La app valida MIME y tamaño, envía un FormData por fetch y guarda sólo URL y public ID en Firestore.
4. Visualización: `f_auto,q_auto,w_800,c_limit`. PDF: `f_jpg,q_85,w_400,c_limit`, con CORS anónimo y fallback sin foto cuando falla.

Al quitar/reemplazar fotos sólo cambia la referencia. Un preset unsigned no permite destruir imágenes remotas de forma segura: limpia imágenes huérfanas desde Cloudinary. Al migrar a servidor propio, automatiza la limpieza con credenciales del servidor. Un preset unsigned es público por diseño; las restricciones del preset y la cuota de Cloudinary son relevantes.

## Desarrollo con emuladores

Requiere Java 21+. Usa un proyecto demo para evitar acceso accidental a producción:

```sh
npx firebase emulators:start --project demo-cotizador
```

Configura `VITE_USE_FIREBASE_EMULATORS=true`, `VITE_FIREBASE_PROJECT_ID=demo-cotizador`, un API key de prueba no vacío y `VITE_FIREBASE_AUTH_DOMAIN=demo-cotizador.firebaseapp.com`. Mantén `VITE_DATA_PROVIDER=firebase`. En Auth Emulator crea usuarios con `emailVerified=true`; desde la UI del emulador agrega sus documentos `accessUsers/{uid}` con `active: true`. Reinicia Vite al cambiar `.env`.

Puertos: Auth 9099, Firestore 8787, Hosting 5000, UI 4001, hub 4401, logging 4501. Los mismos puertos están en `firebase.json`, el adaptador y la suite de reglas. Nunca despliegues con la variable de emuladores activada.

```sh
npm test                 # dominio, exportaciones, repos local y formularios
npm run test:rules       # emulador aislado: identidad, permisos, snapshot y concurrencia
npm run build            # TypeScript + compilación estática en dist/
```

Si tu entorno tiene el home de sólo lectura, configura `npm_config_cache=/tmp/npm-cache`, `FIREBASE_EMULATORS_PATH=/tmp/firebase-emulators` y `XDG_CONFIG_HOME=/tmp/firebase-config`. El primer uso del emulador descarga un JAR oficial de Google.

## Operación

En **Modelos**, las tarjetas compactas destacan sólo el precio final. El chevron **Ver detalle** abre costo, calculado, diferencia del personalizado, orden y requisitos de publicación; el menú **…** contiene Duplicar y Desactivar. **Catálogo** con ojo abierto/tachado indica visibilidad: si faltan datos muestra los motivos y un acceso al editor, sin guardar. La comparativa empieza cerrada. Las acciones claras de la app usan iconos con tooltip y nombre accesible; guardar, confirmar, eliminar definitivamente y acciones que requieren contexto conservan texto.

- **Cotizador:** agrega varios modelos en un pedido, cada uno con su cantidad; puedes quitar renglones y consultar su desglose interno. El margen y el IVA son comunes al pedido. La suma de piezas sugiere una tarifa; sólo se aplica al pulsar su botón. Los cálculos usan la precisión completa del motor hasta presentar o persistir los importes. El acordeón mantiene un único modelo abierto; los cuatro KPI unitarios y el desglose siguen al modelo inspeccionado, y los otros seis KPI abarcan el pedido completo. Los insumos y el desembolso inicial se deduplican por identificador. Con más de tres modelos, sólo la lista tiene scroll interno; las acciones permanecen fijas al pie. Cambiar insumos actualiza los costos derivados, nunca los snapshots guardados. El cálculo usa margen bruto real `costo / (1 − margen)`. PDF, WhatsApp e historial conservan todos los modelos del pedido.
- **Modelos:** crear, duplicar, desactivar, foto, receta y lote. Energía y trabajo se calculan automáticamente desde el lote; el reposo cuesta cero. Las ceras usan g o kg y el asistente convierte a gramos. Selecciona la esencia en ml antes de aplicar la sugerencia.
- **Insumos:** costo unitario = precio del paquete / cantidad real comprada. La edición de cantidades y precios se realiza en el diálogo Editar. Se bloquea desactivar un insumo usado, mostrando los modelos afectados. Energía/mano de obra son roles únicos, siempre vinculados a modelos activos.
- **Mayoreo:** rangos continuos y márgenes estrictamente decrecientes. La base hereda el margen configurado. Cambiar la base a un margen menor puede exigir ajustar primero los demás niveles en esa misma pantalla. Mezcla de modelos activos debe sumar 100%, tolerancia 0.0001.
- **Historial:** páginas de 25 con cursor estable, filtros exactos por folio/cliente/estado. Sólo se cambia el estado. Duplicar conserva el snapshot comercial y crea un borrador con nuevo folio; nuevas condiciones se cotizan desde el Cotizador.
- **PDF y WhatsApp:** payload comercial explícito, excluye costos, recetas, márgenes y utilidad. Notas y nombres son texto libre visible para el cliente: revisa Vista cliente. Se permite PDF preliminar con `SIN GUARDAR`; guarda para asignar folio definitivo. Los PDFs se regeneran desde el snapshot, no se almacenan. Las fotos son referencias a recursos remotos y su disponibilidad puede afectar su inclusión en una descarga posterior.
- **Offline:** Firestore persistentLocalCache con soporte multitab y caché TanStack Query de cinco minutos. Sin listeners sobre colecciones crecientes. Consultas previamente cargadas pueden estar disponibles; la primera visita requiere conexión. Guardar una cotización exige conexión para la transacción del contador. Cambios de catálogo pueden esperar sincronización de Firestore. La app no instala service worker: tras cerrar/recargar sin red el navegador puede no cargar la SPA. El indicador expresa conectividad del navegador, no confirma el estado de sincronización remoto.

## Respaldo y restauración

Descarga un JSON completo desde Parámetros antes de cambios importantes. Incluye todas las colecciones operativas, configuración y contador. No incluye binarios de imágenes, cuentas Auth ni permisos `accessUsers`: las URLs siguen dependiendo de Cloudinary.

La restauración valida Zod, referencias y coherencia antes de solicitar escribir **RESTAURAR**. Es una restauración por IDs: actualiza catálogo/configuración y añade documentos faltantes, conserva documentos no incluidos. Nunca modifica el snapshot de una cotización ya existente; si tiene el mismo ID y contenido interno diferente, detiene la operación antes de escribir. Los estados actuales de cotizaciones existentes se conservan. En Firebase reserva primero el contador sin retrocederlo y escribe lotes de hasta 400 documentos; no es una transacción global. Evita otras ediciones durante la restauración. Si se interrumpe, conserva el archivo y repite: las escrituras por ID son idempotentes. Conserva siempre un respaldo anterior. El modo local sigue la misma política de combinar por IDs y conservar snapshots.

## Seguridad y límites

Las reglas rechazan cuentas no autorizadas/no verificadas, borrado físico de modelos/insumos/cotizaciones y cambios al snapshot de una cotización. Validan campos numéricos, categorías, roles, IVA, lote y margen de tarifas frente a Menudeo. La lógica de referencias cruzadas de recetas, sumas de mezcla, escalones completos y fórmulas se valida en el dominio/repositorios del cliente. Firestore Rules no ejecuta consultas inversas ni recorre listas arbitrarias: no equivale a constraints SQL para esos invariantes ante escritura manual de una cuenta autorizada. Las cuentas activas son operadoras de confianza; no edites documentos directamente. Para un modelo de usuarios hostiles se requiere otro diseño de datos/servicio autoritativo. Los folios concurrentes de la aplicación se asignan exclusivamente con `runTransaction` sobre `counters/quotes`; las reglas no distinguen una transacción SDK de otras escrituras atómicas.

La restauración/exportación completa hace lecturas/escrituras proporcionales al tamaño del respaldo; úsala con conciencia de las cuotas Spark. Los catálogos se cargan una vez cada cinco minutos y se invalidan al mutar. El historial usa índices compuestos incluidos. La configuración local de Firebase y Cloudinary está en `.env`, excluido de Git; cada entorno necesita sus propios valores. Consulta `VALIDATION.md` para conocer el estado de publicación y verificación.

## Arquitectura y diseño

`domain/` sólo usa TS + Decimal + Zod. `ports/` define repositorios, Auth y medios; `services/container.ts` inyecta adaptadores. Fuera de `adapters/` no se importan SDKs Firebase. Las fechas son ISO UTC; cantidades y dinero viajan como strings decimales. Precisión persistida: hasta seis decimales en cantidades/unitarios, cuatro en porcentajes y dos en totales. El dominio conserva precisión completa al calcular; la presentación usa centavos.

Se aplicó [UI/UX PRO MAX](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). Las decisiones están en `design-system/cotizador-de-velas/MASTER.md`: crema, terracota, texto carbón, título editorial, cifras tabulares, foco visible, objetivos táctiles de 44 px, menú móvil, diálogos nativos y reduced-motion. El navegador de la sesión bloqueó la vista local: la comprobación visual a 375 px/1280 px queda pendiente, aunque existen estilos responsivos y pruebas de formularios con Testing Library.

Consulta `MIGRATION_MYSQL.md` para implementar nuevos adaptadores sin cambiar páginas ni dominio.

## Manual, tema y autoría

`/manual` integra la guía de los nueve módulos, un índice con búsqueda, cuatro diagramas SVG adaptables y el botón **Imprimir / Guardar como PDF**. La impresión fuerza fondo claro y excluye navegación y firma. La copia completa está en [`docs/MANUAL_DE_USUARIO.md`](../docs/MANUAL_DE_USUARIO.md), con diagramas Mermaid equivalentes. Ambas versiones comparten los bloques de `src/manual/content.ts`, `modules.ts` y `diagrams.ts`; los ejemplos numéricos se calculan desde `seedV4` y el dominio. Después de editar esa fuente ejecuta `npm run manual:generate`. `npm run manual:check` detecta diferencias y forma parte de la compilación.

El selector **Modo oscuro / Modo claro** está en la barra lateral y en el acceso. `ThemeProvider` aplica la clase `dark` y los tokens semánticos de `src/theme/theme.css` a pantallas, diálogos, gráficos y manual. La preferencia `theme` se conserva en este navegador; sin elección expresa sigue el sistema. El script de `index.html` la aplica antes de montar React. Los PDF comerciales de jsPDF mantienen su presentación blanca y no dependen del tema. El pie incluye la firma enlazada de SamPechEk, excluida de impresión.

## Lista de compras

`/compras` permite planear manualmente, llevar el borrador con **Insumos a comprar** o agrupar cotizaciones seleccionadas/importadas. El motor puro está en `packages/domain/src/shoppingList.ts`, expuesto por `src/domain/shoppingList.ts`; usa un constructor Decimal independiente con precisión 40. Consolida cantidades y trazabilidad, calcula paquetes con `ceil`, existencias, colchón, sobrantes y recursos separados. Cuando hay versiones distintas de un modelo conserva cada receta antes de sumar los materiales.

Las compras usan precios/presentaciones actuales del catálogo. Los nuevos ítems de cotización incluyen `productionSnapshot` opcional (receta, lote, código y unidades) dentro de la misma escritura existente; las cotizaciones anteriores se leen desde sus dosis congeladas con un aviso sobre el lote estimado. No se migran ni alteran snapshots, reglas o índices. Los cambios de unidad compatibles se convierten explícitamente al calcular compras.

La planeación, existencias y firmas del carrito usan el puerto `BrowserStorage` y su adaptador local (`velas_shopping_list_state_v1`); no hay colección de compras, listeners, Functions ni escrituras a Firestore por calcular. El borrador y la transferencia se conservan en `sessionStorage`. El importador reutiliza `useQuotes` y su caché de cinco minutos; lee páginas de 25 sólo por acción de la usuaria. **Seleccionar todas las aceptadas** solicita esas páginas de forma secuencial y permite detenerse. Copiar produce una lista interna con costos de compra; la impresión usa fondo claro y casillas vacías. El manual explica la operación y las limitaciones.

## Catálogo público para clientes

### Precio calculado y precio final

La fórmula de receta de `domain/formulas.ts` permanece intacta. `domain/finalPrice.ts` añade la capa de venta: conserva `calculatedPrice` como referencia interna sin IVA y obtiene `price`, el precio final de venta sin IVA, redondeando hacia arriba o usando el personalizado. `tax = price × IVA` y `final = price + tax` representan el impuesto y el total unitario a pagar. El redondeo es a $1, $5 o $10; por defecto **$5**. Se aplica antes del IVA y un múltiplo exacto se conserva. Los modelos sin campos nuevos son automáticos; no se ejecuta una migración ni se almacenan copias obsoletas del precio derivado.

Campos privados nuevos: `CandleModel.priceIsCustom?: boolean`, `customFinalPrice?: string | null` y `Settings.finalPriceRounding?: 1 | 5 | 10`. Escribir el precio final activa la personalización; Volver al automático guarda la bandera en `false` y limpia el valor. Los importes manuales admiten cero y hasta dos decimales; las guardas del catálogo público siguen exigiendo un precio positivo. El editor avisa, sin bloquear, si el importe sin IVA queda bajo costo o si el margen efectivo es menor que **Margen inicial**, usado como mínimo por indicación del propietario.

Los nuevos pedidos usan esta misma capa con el margen e IVA elegidos: el precio final automático o personalizado es la base sin IVA. Subtotal = suma de precio final × cantidad; IVA = subtotal × tasa seleccionada; total = subtotal + IVA. Con 0% no se agrega impuesto. Una base de $50.00 al 16% da $8.00 de IVA y $58.00 a pagar. La utilidad, el margen efectivo y el recargo se calculan sin IVA y no disminuyen al seleccionarlo. El desglose de receta conserva su utilidad calculada como referencia. Las cotizaciones ya guardadas y sus duplicados mantienen los precios del snapshot. La utilidad total interna puede ser negativa para permitir cotizar un personalizado bajo costo.

Parámetros guarda el modo; las vistas internas se recalculan sin reescribir todos los modelos. Tras cambiar costos, margen o redondeo se usa Actualizar catálogo público para republicar los DTO derivados. Éstos conservan exactamente los mismos campos seguros; sólo `retailPrice` contiene el precio final sin IVA, sin cálculos internos ni banderas. El respaldo JSON conserva la personalización y el modo, y el libro Excel redondea la base antes de sumar el IVA. El manual web y Markdown explican la operación en los apartados existentes de Modelos y Parámetros.

La ruta **`/catalogo`** se abre sin sesión y fuera del panel interno. Muestra únicamente la proyección publicada: foto, nombre, presentación, descripción escrita por la operadora y precio de menudeo en MXN. El buscador y el orden por precio funcionan en el navegador, sin consultas adicionales. El orden inicial es `sortOrder` y después nombre. No se generan descripciones comerciales.

### Publicar y ordenar modelos

1. Entra al panel → **Modelos** → **Editar receta** → **Datos y foto**. Completa presentación y fotografía real; revisa receta y lote para obtener un precio de menudeo mayor que **$0.00**. El interruptor explica los datos que faltan y bloquea la publicación si el modelo está incompleto.
2. Captura **Descripción para clientes (opcional)**, si la necesitas, y **Orden en catálogo público** (número entero; los menores se muestran primero).
3. Activa **Visible en catálogo público** y pulsa **Guardar modelo**. También puedes activar el interruptor de la tarjeta cuando cumpla las guardas. Los modelos nuevos y las copias empiezan ocultos; los existentes sin preferencia pública también permanecen ocultos en producción.
4. **Ver catálogo público** abre la ruta del cliente. **Ocultar** o **Desactivar** elimina el documento de ese modelo en `publicCatalog`; el modelo interno conserva la política de desactivación existente. No se publica automáticamente ningún modelo de prueba.
5. Después de cambiar compras, recetas, margen inicial o redondeo, pulsa **Actualizar catálogo público**. Recalcula los modelos visibles usando datos actuales del repositorio y muestra la última actualización. Los incompletos o cuyo precio pasó a cero se retiran de la proyección y se enumeran en un aviso.

El precio publicado es `calculateSaleModel(model, materials, settings).price`: personalizado o automático redondeado hacia arriba antes del IVA, con el margen inicial en automático. Cambiar el IVA inicial no modifica el precio público. Se conserva la fórmula de receta `costo / (1 − margen)` como referencia interna. La colección pública sólo almacena el precio final sin IVA en `retailPrice`, sin precio calculado, costo, margen ni banderas de personalización. Las cotizaciones pasadas no se modifican.

### WhatsApp de pedidos e identidad

En **Parámetros → WhatsApp de pedidos (opcional)** introduce únicamente dígitos y código de país, de 8 a 15 dígitos, sin `+`, espacios ni guiones. Para México: código `52` seguido del número de diez dígitos. Un valor inválido bloquea **Guardar parámetros** y muestra el aviso. Vacío significa catálogo sin botones de pedido. Al guardar se copian solamente nombre comercial, logo, teléfono y fecha a `publicCatalog/_config`.

**Pedir por WhatsApp** abre `wa.me` con el texto solicitado y el precio mostrado; no envía mensajes automáticamente. El lector y el enlace descartan teléfonos mal formados. La descripción vacía se muestra vacía. El título, la descripción meta y Open Graph usan el nombre configurado; es SEO básico de una SPA, sin renderizado en servidor ni librerías nuevas.

### Privacidad, reglas y Spark

`publicCatalog/{modelId}` sólo admite `modelId`, `code`, `name`, `presentation`, `description`, `imageUrl`, `retailPrice`, `isVisible`, `sortOrder`, `updatedAt`. `code` se copia del código real del modelo al guardar/publicar o actualizar el catálogo. Es opcional para leer publicaciones anteriores: sin código, la ficha no muestra referencia; nunca se imprime el identificador interno. `_config` es un tipo distinto y sólo admite `businessName`, `businessLogoUrl`, `whatsappPedidos`, `updatedAt`. Las reglas usan `hasOnly` y `hasAll`, validan tipos, precio positivo y fechas, y sólo permiten escribir a operadoras verificadas y autorizadas.

Un visitante sólo puede leer modelos con `isVisible == true` y `_config`. No puede consultar documentos ocultos directamente ni listar la colección sin el filtro de visibilidad; tampoco puede escribir. Las reglas de las colecciones privadas conservan su protección anterior. Ocultar elimina el documento público; las pruebas también cubren documentos ocultos con `isVisible == false`.

La entrada pública no monta `useAuth`, `AppShell` ni el contenedor de repositorios internos. Usa una instancia Firebase independiente, sin Auth y sin la caché persistente del panel. Hace una consulta de visibles y una lectura de `_config`; no consulta `models`, `materials`, `pricingTiers`, `fixedCosts`, `clients`, `quotes` ni `settings`. TanStack conserva el resultado cinco minutos; no hay listeners, Functions, backend nuevo ni Firebase Storage. La ocultación impide nuevas lecturas, aunque no puede retirar datos públicos previamente descargados.

Guardar un modelo sincroniza modelo privado, proyección pública y configuración en el mismo lote. Guardar parámetros sincroniza parámetros y configuración juntos. La actualización completa usa lotes de hasta 400 operaciones de producto y confirma la fecha al terminar; para catálogos grandes no es una transacción global, y si falla debe repetirse. La publicación derivada no está en el respaldo JSON: después de restaurar pulsa **Actualizar catálogo público**.

### Modo local y verificación

Sin Firebase, o en modo local, el visitante sólo lee una clave local de DTO públicos (`velas_public_catalog_v1`) o la proyección segura generada en `src/generated/publicCatalogDemo.json`. Nunca lee la base interna local y no escribe al visitar la página. Esa proyección se calcula durante el desarrollo/compilación con la semilla y las fórmulas reales. **La semilla original no tiene fotos: con las guardas nuevas el catálogo de demostración empieza vacío**, hasta que completes un modelo con foto real y lo publiques desde el panel local. No se agregan imágenes ni precios ficticios para evitar este requisito.

```sh
npm run catalog:generate # regenerar DTO de demostración si cambia la semilla
npm run catalog:check    # comprobar su correspondencia con el dominio
npm test
npm run test:rules
npm run build
npx firebase deploy --only firestore:rules,hosting --project crva-dcb50
```

La compilación verifica que los módulos descargados por el catálogo público no incluyan la semilla privada, fórmulas de costo, inicialización de Auth ni repositorios privados. El informe local `dist/.audit/public-boundary.json` queda excluido del Hosting. Los detalles de validación y el límite de la revisión visual están en [`docs/CATALOGO_PUBLICO_VALIDACION.md`](../docs/CATALOGO_PUBLICO_VALIDACION.md).
