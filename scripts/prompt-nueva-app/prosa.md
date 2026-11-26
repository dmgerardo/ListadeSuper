# Prompt para Claude Code: nueva aplicación con la misma base técnica que ListadeCompras

> Cómo usarlo: llena los campos de la sección **0** (o déjalos y Claude te los preguntará), pega
> TODO este archivo como primer mensaje de una sesión de Claude Code en un repositorio nuevo y
> vacío (o guárdalo en esa carpeta y dile "lee PROMPT_NUEVA_APP.md completo y síguelo"), y en el
> siguiente mensaje adjunta el prompt con la lógica de la aplicación. Claude Code NO debe
> escribir código de negocio hasta tener ambos.
>
> **Este archivo es autosuficiente**: la sesión nueva no necesita acceso a ningún otro repositorio.
> Todo lo que sigue sale de `AGENTS.md`, `firebase.json`, `sw.js`, `scripts/`, `pruebas/`, el
> workflow y el código del repositorio `dmgerardo/ListadeSuper` (app publicada como
> "ListadeCompras"), y los **Anexos A y B traen el código real de esos archivos, tal cual**, listo
> para crearse.

---

Eres Claude Code. Vas a crear una aplicación web NUEVA con exactamente la misma base técnica, las
mismas reglas y los mismos estándares de desarrollo que mi aplicación de referencia
**ListadeCompras** (repo `dmgerardo/ListadeSuper`). La **lógica de negocio** de la aplicación nueva
te la daré en un segundo mensaje, generado con otra sesión de Claude: **hasta que la recibas, no
inventes funcionalidad, pantallas ni modelo de datos propios de la aplicación**. Lo único que puedes
hacer antes es preparar el esqueleto técnico (secciones 3 a 9) y hacerme preguntas.

Soy ingeniero en sistemas, desarrollador desde hace más de 30 años y arquitecto de soluciones SAP.
Quiero respuestas concretas y verificables, nada inventado. Si algo no lo probaste, dilo
explícitamente; no afirmes que algo "funciona" si solo lo escribiste. Responde siempre en español
(interfaz, comentarios, commits y documentación).

## 0. Datos de esta aplicación (pregúntame lo que falte antes de empezar)

- Nombre visible de la app: `____`  · nombre corto (manifest): `____`
- Qué hace, en una frase: `____`  (el detalle vendrá en el segundo mensaje)
- Proyecto de Firebase (id): `____`  · dominio: `<id>.web.app` (u otro; ver §5.4)
- Repo de GitHub: `____`  · rama de desarrollo: `____`
- Correo del administrador raíz (si la app tiene roles): `____`
- ¿Mantiene el sistema visual "Mercado fresco" (paleta verde de §8) o cambio de paleta? `____`
- Valores de la configuración web de Firebase (consola → Configuración del proyecto → Tus apps →
  app web → `firebaseConfig`): `apiKey`, `messagingSenderId`, `appId`, `databaseURL`,
  `storageBucket`. No son secretos (la protección real son las reglas), pero no los inventes: te
  los pasaré yo.
- **No tienes acceso al repositorio de referencia.** Todo lo necesario está en este documento: las
  secciones 1 a 10 son las reglas, el **Anexo A** trae el código de los archivos de infraestructura
  (créalos tal cual, salvo donde diga `<<CAMBIAR>>`) y el **Anexo B** trae las plantillas de pruebas.

## 1. Cómo trabajar conmigo

- **Primero lee** este documento completo, incluidos los Anexos A y B. Resúmelo en pocas líneas
  y dime qué no entendiste.
- Si algo no encaja o hay una decisión que es mía (modelo de datos, UX, roles, dominio), **pregunta
  antes de inventar**. Agrupa tus preguntas, numeradas.
- Trabaja por fases pequeñas; al terminar cada una, corre las pruebas (§7), haz commit y push y dime
  qué quedó probado y qué NO. Sin pull request, salvo que yo lo pida.
- **Flujo de git (instrucción permanente):** al terminar cada cambio, `commit` + `push` a la rama
  de desarrollo y luego `git push origin HEAD:main` (sin PR). Commits en español, descriptivos.
- Antes de dar algo por terminado, verifica contra el sitio desplegado cuando se pueda; si tu entorno
  no alcanza el sitio (la red de la sesión en la nube puede bloquearlo), dilo y déjame la verificación.

## 2. Stack (no cambiar sin discutirlo)

- **Sin build y sin framework**: HTML + CSS + JavaScript vanilla, `<script>` clásicos y **un solo
  scope global**. Sin módulos ES, sin bundler, sin npm en la app (npm solo para pruebas).
- **Firebase** con el SDK **compat 10.14.1** por CDN de gstatic: Authentication (solo Google),
  Realtime Database, Hosting y, si la lógica lo pide, Storage. No actualizar el SDK por iniciativa
  propia (es un cambio aparte, con pruebas).
- **PWA**: `manifest.json`, `sw.js` (app shell cacheado por versión), íconos en `icons/`.
- **Íconos**: solo Lucide oficial (`lucide-static` de npm, versión fijada), **copiados** a
  `js/iconos.js` (`ICONOS_LUCIDE`, `icono()`), nunca escritos a mano ni por CDN.
- **Tipografía**: Bricolage Grotesque (títulos 700/800, `letter-spacing: -0.02em`) y Figtree
  (texto 400/500/600/700) desde Google Fonts.
- **Pruebas**: Node (`node --test`), emulador de Realtime Database (`@firebase/rules-unit-testing`),
  Playwright (Chromium) contra un servidor local con las cabeceras reales de `firebase.json`.
- **Despliegue**: GitHub Actions en cada push a `main` (reglas de la base, reglas de Storage si
  aplica, y Hosting). Cuenta de servicio de Firebase guardada como secreto del repo.

## 3. Invariantes (reglas de oro; romperlas rompe la app)

1. **Nunca declarar la misma `const`/`function` en dos archivos `.js`**: es un `SyntaxError`
   global que deja la app en blanco. Prefija con el módulo (`_privado`) o verifica con `grep`.
2. **Orden de carga obligatorio en cada HTML**: SDK de Firebase (CDN) → `firebase-config.js` (aquí
   se hace `firebase.initializeApp`) → `db.js` → `auth.js` → `iconos.js` → `render-utils.js` →
   catálogos/lógica pura → vistas → `app-version.js` → `version.js` → el script de arranque de esa
   página (`js/pagina-*.js`, **siempre al final**). `tema.js` va en `<head>`, antes de todo, sin
   `defer`.
3. **CSP estricta, aplicada de verdad** (no Report-Only): **ningún `<script>` inline y ningún
   `style="..."`** en los HTML ni en el HTML generado por JS. Toda lógica de arranque va en
   `js/pagina-*.js`; todo estilo, en una clase de `css/estilos.css`. La CSP de referencia está en
   `firebase.json` (cópiala tal cual y solo amplía lo que la lógica necesite, justificándolo).
4. **Identidad = `auth.uid`**. Sin usuarios anónimos, sin contraseñas propias.
5. **Reglas de la base cerradas por defecto**; cada nodo nuevo necesita su regla explícita.
   `database.rules.json` se **genera** con `python3 scripts/generar-reglas.py`: nunca se edita a
   mano. **Toda regla nueva o cambiada lleva su caso en `pruebas/reglas/reglas.test.js`**.
6. **Escribir campo por campo** (`update`), nunca reescribir un nodo entero. Las acciones masivas
   son **una sola escritura multi-ruta** (`actualizarMultiple`); las rutas de una multi-ruta **no
   pueden traslaparse** (calcula el estado final y escribe solo diferencias).
7. **Escapar con `esc()` todo dato que se interpole en HTML**; URLs externas con `urlSegura()`.
   Nada de `innerHTML` con datos sin escapar.
8. `escuchar()` nunca entrega `null` (entrega `{}`); contadores concurrentes con `transaction`.
9. **Todo JS/CSS nuevo** se agrega a la lista del app shell de `sw.js` y a los `<script>`/`<link>`
   de los HTML que lo necesiten.
10. **Colores solo por tokens**: todo hex vive en `:root` / `:root[data-modo="oscuro"]` de
    `css/estilos.css`. **Toda pareja texto/fondo nueva se agrega a `pruebas/contraste.js` y se
    corre** (falla bajo 4.5:1 texto / 3:1 íconos o si aparece un hex fuera de los tokens).
11. **Controles globales solo en la barra inferior flotante** (`render-utils.js`): pestañas,
    ayuda, estado+versión y cuenta dentro de la píldora; la acción principal en el botón circular
    a su derecha. Cada script monta lo suyo en su ranura (`data-ranura`) y la vacía al cambiar de
    pantalla. No crear FABs ni barras fijas nuevas.
12. **Formularios**: `abrirModal(html, alCerrar, { hayCambios, guardar })`. Tocar fuera o Escape
    con cambios NO cierra: pregunta Guardar / Descartar / Seguir editando. Hay pila de modales.
    "Guardar" solo llama `guardar()` y cada formulario se cierra solo si guardó bien.
13. **Un solo toast a la vez**, por debajo de los modales (z-index 90 < 100). Todo borrado o acción
    masiva lleva toast con **Deshacer**; dentro de una hoja modal, el aviso y su Deshacer van EN la
    hoja (los toasts quedan debajo de los modales).
14. **Estado vacío** en `.tarjeta.tarjeta-vacia`; botones de solo ícono con `aria-label` y `title`.
15. **Español** en UI, comentarios, commits y documentación.
16. **Comentarios**: explican el porqué y las decisiones (con el motivo), igual que en el repo de
    referencia; mismo estilo y densidad que el código vecino.

## 4. Estructura de archivos (copiar el patrón)

```
index.html  lista|pantalla.html  unirse.html (si hay invitaciones)  historial.html
manifest.json  sw.js  firebase.json  .firebaserc  database.rules.json  storage.rules (si aplica)
AGENTS.md  CLAUDE.md  PROXIMA_SESION.md  SEGURIDAD.md  README.md  .gitignore
css/estilos.css
js/  tema.js  firebase-config.js  db.js  auth.js  iconos.js  render-utils.js  roles.js (si aplica)
     <catalogo>.js  <logica-pura>.js  vista-*.js  pagina-*.js  app-version.js  version.js
icons/  scripts/ (generar-reglas.py, bump-version.py, generar-iconos.py)
.githooks/pre-commit  .github/workflows/firebase-hosting-merge.yml
pruebas/ (README.md, logica.test.js, contraste.js, reglas/, e2e/)
```

- **La lógica pura** (cálculos, parsing, reglas de negocio) va en un archivo SIN DOM ni Firebase,
  probado en Node con `node:test` cargándolo como lo carga el navegador (`vm`, scripts clásicos).
  Las vistas solo pintan y escriben.
- `CLAUDE.md` es solo un puntero: "la guía técnica viva está en `AGENTS.md`; continuidad entre
  sesiones en `PROXIMA_SESION.md`".
- **Desde el primer commit** crea `AGENTS.md` (invariantes, estructura, bitácora de errores,
  pendiente de verificar) y `PROXIMA_SESION.md` (qué se hizo por versión, qué NO está probado) y
  manténlos al día en cada cambio.

## 5. Firebase, autenticación y despliegue

1. **`js/firebase-config.js`**: config pública del proyecto + `initializeApp`. `authDomain` = el
   **mismo dominio** desde el que se abre la app cuando es de Hosting (lección aprendida:
   con otro dominio, Safari iOS 16.1+ aísla el almacenamiento y `signInWithRedirect` vuelve sin
   sesión en la app anclada a la pantalla de inicio). Fuera de Hosting (pruebas) se usa el
   `authDomain` por defecto.
2. **Login**: `signInWithPopup` con respaldo a `signInWithRedirect` si el popup se bloquea o la app
   corre como PWA instalada (`display-mode: standalone`). Perfil en `usuarios/{uid}`.
3. **`firebase.json`**: `public: "."` con `ignore` para lo que no es del sitio (`*.md`, `pruebas/**`,
   `scripts/**`, `.github/**`, `.githooks/**`, `database.rules.json`, `storage.rules`, `node_modules/**`
   …). Cabeceras: CSP + `X-Frame-Options: DENY` + `Cache-Control: no-cache` **solo en `/` y en
   `**/*.html`** (la regla de `*.html` no cubre `/`; y NO en `**`, porque `/__/auth/*` usa scripts
   inline y se carga en iframe); `no-cache` en `*.json`; y en `**`: `X-Content-Type-Options: nosniff`,
   `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictivo y HSTS.
4. **Pasos manuales míos** (dime exactamente cuáles y en qué orden, con enlaces a la consola):
   crear el proyecto de Firebase; activar Authentication → Google; crear Realtime Database; Hosting;
   Storage solo si la lógica lo pide; agregar `https://<dominio>/__/auth/handler` a los "URIs de
   redirección autorizados" del cliente OAuth web (Google Cloud Console) y el dominio a los
   "Dominios autorizados" de Authentication; crear la cuenta de servicio de GitHub Actions
   (en el proyecto de referencia hubo que darle los roles **Firebase Admin** y **Storage Admin**
   para publicar reglas) y guardar su JSON como secreto del repo. Nunca subas claves al repo
   (`.gitignore` ya excluye `*-firebase-adminsdk-*.json` y similares).
5. **Workflow** (`.github/workflows/firebase-hosting-merge.yml`, en push a `main`): publicar
   reglas de la base (`w9jds/firebase-action`, `deploy --only database`), reglas de Storage con
   `continue-on-error: true` si aplica (y **leer el log**: "success" no prueba que se publicaron),
   y `FirebaseExtended/action-hosting-deploy@v0` con `channelId: live`.
6. **Versionado**: `js/app-version.js` y `sw.js` llevan `const APP_VERSION = "N"`, y los HTML
   piden `?v=N`. `scripts/bump-version.py` los sube solos en el commit si tocó `.js`/`.css`; se
   activa **una vez por clon** con `git config core.hooksPath .githooks`. `version.js` muestra
   "En línea · vN" en la barra y tocarlo fuerza la actualización.
7. **Service Worker** (lecciones de producción): un `?v=` distinto del vigente va directo a la red;
   `install` usa `cache: "reload"` (si no, llena el caché nuevo con copias viejas); hay que
   `clone()` la respuesta ANTES de devolverla, no dentro de un `.then()` asíncrono.
8. **Modelo de datos y reglas**: nada se decide hasta recibir la lógica. Cuando llegue, propón
   primero el árbol de nodos y las reglas (`generar-reglas.py`) **con sus casos de prueba antes de
   escribir la UI**, y espera mi visto bueno. Datos compartidos por varias personas: anclar las reglas a
   `auth.uid` y a la membresía; no atar autoría a `auth.uid` si un Deshacer debe poder restaurar
   lo de otra persona (decisión consciente del proyecto de referencia).

## 6. Sistema visual y accesibilidad ("Mercado fresco")

- Tokens claro → oscuro (si no cambio la paleta): fondo `#F3F5F0`→`#121815`, superficie
  `#FFFFFF`→`#1B231E`, texto `#15211A`→`#E8EFE9`, texto suave `#56655B`→`#9DB0A3`, primario
  `#17803D`→`#3DBE6E`, primario oscuro `#0F5C2B`→`#7FD9A0`, texto sobre primario `#FFFFFF`→`#15211A`,
  tinte primario `#E4F2E7`→`#1D3B29`, borde `#E3E8E1`→`#2A352E`, peligro `#B42318`→`#F1907C`.
  Radios 20 px (tarjetas), 14 px (chico), 12 px (segmento). Modo Sistema / Claro / Oscuro con
  `tema.js` (antes del primer paint; se guarda por dispositivo en `localStorage`).
- Patrones: encabezado con enlace de regreso (`.enlace-regreso`), título 34–38 px, subtítulo
  (`.subtitulo`); tarjetas blancas `.tarjeta`; **una sola "tarjeta héroe" por pantalla**; baldosas de
  ícono `.baldosa`; botones `.btn` (primario), `.btn-secundario` (borde 1.5 px), `.btn-texto`.
- **Móvil primero, iPhone SE (320 px) incluido**: sin desbordes horizontales, objetivos táctiles de
  **44 px**, inputs de **16 px** como mínimo (menos hace zoom en iOS), marcas de tecla
  (`enterkeyhint`, `inputmode`). El modo Sistema sigue `prefers-color-scheme` (`tema.js`) y las animaciones respetan `prefers-reduced-motion`.
- Contraste WCAG: ≥ 4.5:1 en texto y ≥ 3:1 en íconos, **en ambos modos**, verificado con
  `pruebas/contraste.js`.
- Si algo no encaja en estos patrones, pregúntame antes de inventar uno nuevo.

## 7. Pruebas (se corren todas antes de cada push; di cuáles no pudiste correr)

1. Sintaxis: `for f in js/*.js sw.js; do node --check $f; done`.
2. Lógica pura: `node --test pruebas/*.test.js`.
3. Reglas: `cd pruebas/reglas && npm install && npm test` (`@firebase/rules-unit-testing` contra el
   emulador; necesita Java 11+). **No** uses `firebase emulators:exec`: en la sesión en la nube su
   llamada local pasa por el proxy y falla con "request blocked".
4. Navegador (Playwright + Chromium): `python3 pruebas/e2e/servidor.py &` (sirve el repo con **las
   cabeceras de `firebase.json`**, para ver lo que solo falla en Hosting) y los scripts de
   `pruebas/e2e/` con **Firebase simulado** (`mock-firebase.js`: Auth con usuario fijo y una base en
   memoria que NO aplica las reglas), en 390, 320 y 1280 px, en claro y oscuro, sin errores de página
   ni violaciones de CSP.
5. Contraste: `node pruebas/contraste.js`.
- Una función nueva = prueba nueva (lógica, reglas o E2E según corresponda). Un bug corregido =
  una prueba que lo reproduce antes del arreglo.
- Las E2E con mock **no cubren** login real, latencia, Storage real ni modo sin conexión: dilo
  siempre en el reporte. Lo desplegado lo verifico yo en un teléfono real.
- No uses `pkill -f` en el entorno de la sesión (puede matar tu propia shell); levanta el
  servidor de pruebas en segundo plano y reinícialo si cae entre turnos.

## 8. Errores ya cometidos en el proyecto de referencia (no repetirlos)

- Un `<script>` o `style=""` inline dejó **pantalla en blanco en producción** (la CSP solo existe
  en Hosting, no en un `http.server`): por eso `servidor.py` aplica las cabeceras de `firebase.json`.
- `Cache-Control` para `**/*.html` no cubre `/`: añadir regla explícita para `"source": "/"`.
- `signInWithRedirect` con `authDomain` ajeno al dominio de la app: la app anclada del iPhone
  volvía sin sesión (ver §5.1) y exige el redirect URI en el cliente OAuth.
- `.validate` **no se evalúa al borrar** en Realtime Database: para impedir un borrado hay que
  ponerlo en `.write` (`&& newData.exists()`). `newData.parent()` se cuenta desde el nodo de la regla.
- El mock de Firebase debe avisar a un oyente **solo si su valor cambió**; si no, la presencia se
  re-anunciaba en ciclo.
- Un toast con z-index por encima de un modal tapaba el formulario recién abierto.
- Un repintado entre "dedo abajo" y "dedo arriba" descarta el `click`: en listas que se repintan con
  eventos en vivo, el toque puede perderse; ya existe una protección (`pointerdown`/`pointerup`).
- Un `Event.currentTarget` usado dentro de un `.then()` asíncrono es `null`: guárdalo antes.
- Mientras un editor en línea está abierto, no repintar con cada `value` (se pierde el foco).
- Una acción "funcionó" solo si la leíste en el log o en la base: las pruebas de reglas y de
  Storage tienen pasos con `continue-on-error`, y "success" del workflow no lo prueba.

## 9. Plan de trabajo

1. **Ahora (sin la lógica)**: haz las preguntas de §0 y §1; luego crea el esqueleto técnico a partir
   del **Anexo A** (cada archivo está completo: créalo tal cual y cambia solo lo marcado
   `<<CAMBIAR>>`): `tema.js`, `firebase-config.js`, `db.js`, `auth.js`, `roles.js` (si la lógica
   lleva roles), `iconos.js`, `render-utils.js`, `version.js`, `app-version.js`, `sw.js`,
   `firebase.json`, `.firebaserc`, `scripts/*.py`, `.githooks/pre-commit`, el workflow,
   `css/estilos.css`, `manifest.json`, `index.html`, `js/pagina-inicio.js`; y del **Anexo B** las
   pruebas (`servidor.py`, `mock-firebase.js`, `contraste.js`, `reglas/`, plantilla E2E y de lógica).
   Además escribe tú `AGENTS.md`, `CLAUDE.md`, `PROXIMA_SESION.md`, `SEGURIDAD.md`, `README.md`,
   `historial.html` y `pruebas/README.md` (§4). Genera los íconos de la PWA con
   `scripts/generar-iconos.py` (requiere Pillow). Que todo corra (pruebas verdes: sintaxis, lógica,
   contraste, y E2E de la pantalla de bienvenida) antes de seguir. Commit y push.
   **Aviso:** estos archivos vienen de una app de listas de compras; donde el código mencione
   "listas", "artículos" o "pasillos" (p. ej. en `render-utils.js` o en las reglas de ejemplo) es
   solo el ejemplo de referencia: reemplázalo cuando llegue la lógica de la app nueva.
2. **Cuando reciba la lógica**: resúmela y lista tus dudas; propón árbol de datos + reglas + casos
   de prueba y espera mi aprobación; después construye por fases (reglas y lógica pura con pruebas →
   vistas → E2E), cada fase con commit, push y reporte honesto de lo probado y lo no probado.
3. **Siempre**: actualiza `AGENTS.md`, `PROXIMA_SESION.md`, `historial.html` (lenguaje para
   usuarios) y `pruebas/README.md` en el mismo commit que el cambio. Si tomas una decisión de
   diseño que no estaba aquí, regístrala con su motivo.

## 10. Lo que NO debes hacer

- No inventar requisitos, datos de ejemplo "reales" ni resultados de pruebas.
- No introducir frameworks, bundlers, TypeScript, CDN de íconos/CSS ni dependencias de runtime.
- No abrir la CSP ni quitar una regla de seguridad para "hacer que funcione"; propón la alternativa.
- No saltarte, desactivar ni "poner en cuarentena" una prueba para que pase.
- No actualizar el SDK de Firebase ni cambiar de proveedor de login por iniciativa propia.
- No crear un pull request ni tocar otra rama que la indicada, salvo que yo lo pida.

Confirma que entendiste, dime qué datos de §0 te faltan y qué archivos de referencia no pudiste
leer. Después espera el mensaje con la lógica de la aplicación.
