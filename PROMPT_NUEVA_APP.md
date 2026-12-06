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

# ANEXO A — Archivos de infraestructura (código real del proyecto de referencia)
Crea cada archivo con exactamente este contenido. Donde aparece `<<CAMBIAR: ...>>` sustituye el valor.
Los comentarios de los archivos están en español y explican el porqué: consérvalos.

### `firebase.json`
Si la app no usa Storage, borra la sección `"storage"` y `storage.rules` de `ignore`. Si necesitas ampliar la CSP, hazlo con el mínimo y explica el motivo.

~~~~json
{
  "hosting": {
    "public": ".",
    "ignore": [
      "firebase.json",
      ".firebaserc",
      ".git/**",
      ".github/**",
      ".githooks/**",
      ".claude/**",
      "scripts/**",
      "docs/**",
      "pruebas/**",
      "*.md",
      "database.rules.json",
      "node_modules/**",
      "storage.rules"
    ],
    "headers": [
      {
        "source": "/",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          },
          {
            "key": "Content-Security-Policy",
            "value": "default-src 'self'; script-src 'self' https://apis.google.com https://www.gstatic.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
          },
          {
            "key": "X-Frame-Options",
            "value": "DENY"
          }
        ]
      },
      {
        "source": "**/*.@(html)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          },
          {
            "key": "Content-Security-Policy",
            "value": "default-src 'self'; script-src 'self' https://apis.google.com https://www.gstatic.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
          },
          {
            "key": "X-Frame-Options",
            "value": "DENY"
          }
        ]
      },
      {
        "source": "**/*.@(json)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          }
        ]
      },
      {
        "source": "**",
        "headers": [
          {
            "key": "X-Content-Type-Options",
            "value": "nosniff"
          },
          {
            "key": "Referrer-Policy",
            "value": "strict-origin-when-cross-origin"
          },
          {
            "key": "Permissions-Policy",
            "value": "geolocation=(), camera=(), microphone=()"
          },
          {
            "key": "Strict-Transport-Security",
            "value": "max-age=31536000; includeSubDomains; preload"
          }
        ]
      }
    ]
  },
  "database": {
    "rules": "database.rules.json"
  },
  "storage": {
    "rules": "storage.rules"
  }
}
~~~~

### `.firebaserc`
Pon el id REAL antes de correr `npm test` en `pruebas/reglas` (firebase-tools valida el id y falla con "Invalid project id" si queda el marcador).

~~~~json
{
  "projects": {
    "default": "<<CAMBIAR: id del proyecto de Firebase>>"
  }
}
~~~~

### `.gitignore`

~~~~gitignore
.DS_Store
Thumbs.db
*.log
.firebase/
firebase-debug.log
firebase-debug.*.log
ui-debug.log
database-debug.log
node_modules/

# Nunca subir claves de cuentas de servicio (contienen una private_key activa).
*.json.key
<<CAMBIAR: id-del-proyecto>>-*.json
serviceAccountKey*.json
*-firebase-adminsdk-*.json

# Capturas de las pruebas de navegador
pruebas/e2e/capturas/
~~~~

### `js/tema.js`

~~~~javascript
// Se carga en <head>, antes del primer paint, para evitar el parpadeo de tema.
// La preferencia guardada puede ser "sistema", pero el atributo data-modo del documento
// siempre trae el valor YA RESUELTO (claro u oscuro).
(function () {
  function resolverModo(preferencia) {
    if (preferencia === "claro" || preferencia === "oscuro") return preferencia;
    var prefiereOscuro = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefiereOscuro ? "oscuro" : "claro";
  }

  function preferenciaGuardada() {
    try {
      return localStorage.getItem("preferenciaTema") || "sistema";
    } catch (e) {
      return "sistema";
    }
  }

  function aplicarModo() {
    var pref = preferenciaGuardada();
    document.documentElement.setAttribute("data-modo", resolverModo(pref));
  }

  aplicarModo();

  // Si la preferencia es "sistema", reaccionar a cambios del sistema operativo en vivo.
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (preferenciaGuardada() === "sistema") aplicarModo();
    });
  }

  // Expuesto para que la pantalla de preferencias cambie el tema sin recargar.
  window.establecerPreferenciaTema = function (preferencia) {
    try {
      localStorage.setItem("preferenciaTema", preferencia);
    } catch (e) {}
    aplicarModo();
  };

  window.obtenerPreferenciaTema = preferenciaGuardada;
})();
~~~~

### `js/firebase-config.js`
El `authDomain` solo coincide con el dominio de la app cuando es de Hosting (por qué: §5.1). Si usas dominio propio, agrégalo en la condición.

~~~~javascript
// Configuración pública del proyecto Firebase (no es un secreto: la protección real
// son las reglas de la base de datos en database.rules.json).
// authDomain = el MISMO dominio desde el que se abre la app (si es uno de Firebase Hosting).
// Si fuera otro dominio (el de siempre, <<CAMBIAR: id>>.firebaseapp.com), Safari en iOS 16.1+
// aísla su almacenamiento como de terceros y signInWithRedirect regresa sin sesión: en la
// app anclada a la pantalla de inicio el usuario volvía al botón de "Continuar con Google".
// Firebase Hosting sirve /__/auth/* en ambos dominios. Requiere que
// https://<<CAMBIAR: id>>.web.app/__/auth/handler esté en "URIs de redirección autorizados" del
// cliente OAuth en Google Cloud Console. Fuera de Hosting (pruebas locales) se usa el de siempre.
var _HOST_APP = window.location.hostname;
const FIREBASE_CONFIG = {
  apiKey: "<<CAMBIAR: apiKey>>",
  authDomain: _HOST_APP === "<<CAMBIAR: id>>.web.app" || _HOST_APP === "<<CAMBIAR: id>>.firebaseapp.com"
    ? _HOST_APP
    : "<<CAMBIAR: id>>.firebaseapp.com",
  databaseURL: "<<CAMBIAR: databaseURL>>",
  projectId: "<<CAMBIAR: id>>",
  storageBucket: "<<CAMBIAR: storageBucket (o quítalo si no hay Storage)>>",
  messagingSenderId: "<<CAMBIAR: messagingSenderId>>",
  appId: "<<CAMBIAR: appId>>"
};

// Se inicializa aquí (y no en db.js) porque auth.js, que se carga justo después, ya
// necesita firebase.auth() listo.
firebase.initializeApp(FIREBASE_CONFIG);
~~~~

### `js/db.js`

~~~~javascript
// Capa de acceso a Realtime Database: lecturas con caché offline y escrituras campo por
// campo. Requiere que firebase-config.js y el SDK compat de Firebase ya estén cargados.

// firebase.initializeApp() ya se llamó en firebase-config.js (antes de auth.js).
var _bd = null;

// Modo de conexión compatible (long polling en vez de WebSocket). Hay redes/iPhones donde el
// WebSocket a firebaseio.com se queda colgado (el SDK espera 30 s antes de probar el camino
// alterno) y la app no lee nada. Se activa solo (version.js lo detecta y lo guarda) o a mano
// abriendo cualquier página con ?conexion=lp ; ?conexion=auto lo apaga.
function _modoLongPolling() {
  try {
    var q = new URLSearchParams(window.location.search).get("conexion");
    if (q === "lp") localStorage.setItem("conexionLP", "1");
    else if (q === "auto") localStorage.removeItem("conexionLP");
    return localStorage.getItem("conexionLP") === "1";
  } catch (e) {
    return false;
  }
}

function _baseDatos() {
  if (!_bd) {
    _bd = firebase.database();
    // Debe llamarse ANTES del primer ref()/escucha (el SDK lo exige).
    if (_modoLongPolling()) {
      try { _bd.INTERNAL.forceLongPolling(); } catch (e) {}
    }
  }
  return _bd;
}

// refNodo(ruta): referencia a un nodo, p.ej. refNodo("listas/" + id + "/info").
function refNodo(ruta) {
  return _baseDatos().ref(ruta);
}

function _claveCache(ref) {
  return "cache:" + ref.toString();
}

function _leerCache(clave) {
  try {
    var raw = localStorage.getItem(clave);
    return raw === null ? null : JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function _escribirCache(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) {}
}

// escuchar(ref, cb): se suscribe en tiempo real. Nunca entrega null (entrega {} si el nodo
// no existe). Entrega primero el valor cacheado en localStorage (si hay) mientras llega la
// respuesta real del servidor. Devuelve una función para dejar de escuchar.
function escuchar(ref, cb) {
  var clave = _claveCache(ref);
  var cacheado = _leerCache(clave);
  cb(cacheado !== null ? cacheado : {});
  var manejador = ref.on(
    "value",
    function (snap) {
      var valor = snap.val();
      if (valor === null) valor = {};
      _escribirCache(clave, valor);
      cb(valor);
    },
    function () {
      // Sin permiso o sin conexión: nos quedamos con lo cacheado, ya entregado arriba.
    }
  );
  return function detener() {
    ref.off("value", manejador);
  };
}

// obtenerConCache(ref, timeoutMs=5000): lectura de una vez. Si el servidor no responde a
// tiempo (o falla, p.ej. sin conexión), resuelve con lo cacheado ({} si no hay nada).
function obtenerConCache(ref, timeoutMs) {
  timeoutMs = timeoutMs || 5000;
  var clave = _claveCache(ref);
  return new Promise(function (resolve) {
    var resuelto = false;
    var temporizador = setTimeout(function () {
      if (resuelto) return;
      resuelto = true;
      resolve(_leerCache(clave) || {});
    }, timeoutMs);
    ref
      .once("value")
      .then(function (snap) {
        if (resuelto) return;
        resuelto = true;
        clearTimeout(temporizador);
        var valor = snap.val();
        if (valor === null) valor = {};
        _escribirCache(clave, valor);
        resolve(valor);
      })
      .catch(function () {
        if (resuelto) return;
        resuelto = true;
        clearTimeout(temporizador);
        resolve(_leerCache(clave) || {});
      });
  });
}

// agregar(ref, datos): push de un nodo hijo nuevo. Devuelve una promesa con su key.
function agregar(ref, datos) {
  var nuevaRef = ref.push();
  return nuevaRef.set(datos).then(function () {
    return nuevaRef.key;
  });
}

// actualizar(ref, cambios): escritura campo por campo (nunca reescribe el nodo entero).
function actualizar(ref, cambios) {
  return ref.update(cambios);
}

// eliminar(ref): borra el nodo.
function eliminar(ref) {
  return ref.remove();
}

// actualizarMultiple(cambiosPorRuta): UNA sola escritura atómica multi-ruta desde la raíz,
// p.ej. { "listas/x/info": {...}, "listas/x/miembros/uid": {...} }.
function actualizarMultiple(cambiosPorRuta) {
  return _baseDatos().ref().update(cambiosPorRuta);
}

// programarRender(clave, fn): agrupa varias peticiones de repintado de la misma vista en
// un solo frame, para no redibujar de más cuando llegan varios eventos "value" juntos.
var _renderesProgramados = new Map();
function programarRender(clave, fn) {
  if (_renderesProgramados.has(clave)) return;
  _renderesProgramados.set(clave, fn);
  requestAnimationFrame(function () {
    var funcionFinal = _renderesProgramados.get(clave);
    _renderesProgramados.delete(clave);
    funcionFinal();
  });
}
~~~~

### `js/auth.js`
Única diferencia con el original: `asegurarRol` es opcional (solo se llama si existe `roles.js`).

~~~~javascript
// Login/logout con Google. Identidad = auth.uid verificado por Firebase; no hay usuarios
// anónimos ni contraseñas propias (ver §4 de AGENTS.md).

function _esStandalone() {
  return (
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true
  );
}

// iniciarSesionConGoogle(): popup normal; si está bloqueado o la app corre instalada como
// PWA, usa redirect (necesario porque muchos navegadores bloquean popups en standalone).
function iniciarSesionConGoogle() {
  var proveedor = new firebase.auth.GoogleAuthProvider();
  if (_esStandalone()) {
    return firebase.auth().signInWithRedirect(proveedor);
  }
  return firebase.auth().signInWithPopup(proveedor).catch(function (error) {
    if (error.code === "auth/popup-blocked" || error.code === "auth/cancelled-popup-request") {
      return firebase.auth().signInWithRedirect(proveedor);
    }
    throw error;
  });
}

// cerrarSesion(): además borra la caché local de listas para no dejar datos en un
// dispositivo compartido (ver §4 del documento base).
function cerrarSesion() {
  return firebase.auth().signOut().then(function () {
    try {
      Object.keys(localStorage)
        .filter(function (k) {
          return k.indexOf("cache:") === 0;
        })
        .forEach(function (k) {
          localStorage.removeItem(k);
        });
    } catch (e) {}
  });
}

// Crea usuarios/{uid} en el primer login; en logins siguientes solo actualiza los datos
// de perfil que pueden cambiar (nombre, correo, foto), sin tocar "creado".
function _crearOActualizarPerfil(usuario) {
  var ref = refNodo("usuarios/" + usuario.uid);
  return ref.once("value").then(function (snap) {
    var cambios = {
      nombre: usuario.displayName || "",
      email: usuario.email || "",
      foto: usuario.photoURL || ""
    };
    if (!snap.exists()) cambios.creado = firebase.database.ServerValue.TIMESTAMP;
    return ref.update(cambios);
  });
}

// requerirSesion(cb): espera a onAuthStateChanged. cb(null) si no hay sesión (mostrar
// pantalla de bienvenida); cb(usuario) con sesión activa, ya con el perfil al corriente.
function requerirSesion(cb) {
  firebase.auth().onAuthStateChanged(function (usuario) {
    if (!usuario) {
      cb(null);
      return;
    }
    // Perfil y rol (invitado si es la primera vez) antes de mostrar nada: las reglas exigen
    // roles/{uid} para casi todo. asegurarRol vive en roles.js (se carga después, pero esto
    // corre ya con todos los scripts cargados).
    // Con tiempo límite: si la base no responde (red lenta o bloqueada en iOS), antes el callback
    // nunca se llamaba y la app se quedaba en blanco. La UI ya sabe vivir con rol/perfil tardíos.
    // Si la app usa roles (roles.js), aquí se asegura el rol; sin roles.js, se omite.
    var avisado = false;
    function avisar() {
      if (avisado) return;
      avisado = true;
      cb(usuario);
    }
    var limite = setTimeout(avisar, 8000);
    _crearOActualizarPerfil(usuario)
      .catch(function () {})
      .then(function () {
        return typeof asegurarRol === "function" ? asegurarRol(usuario) : null;
      })
      .catch(function (e) {
        console.error("No se pudo registrar el rol", e);
      })
      .then(function () {
        clearTimeout(limite);
        avisar();
      });
  });
}

// Completa el flujo de signInWithRedirect al cargar la página (necesario en Safari/iOS y
// en la PWA instalada, donde el popup no es viable). Si falla, se avisa con el código del
// error (antes solo iba a la consola, que en la app anclada del iPhone no se ve).
firebase.auth().getRedirectResult().catch(function (error) {
  console.error("Error de login (redirect):", error);
  if (typeof mostrarToast === "function") {
    mostrarToast("No se pudo iniciar sesión (" + (error && error.code ? error.code : "error") + ")", { duracionMs: 10000 });
  }
});
~~~~

### `js/roles.js` (OPCIONAL: solo si la lógica lleva roles administrador/participante/invitado)
Debe coincidir con `ADMIN_RAIZ` de `scripts/generar-reglas.py`; añade una prueba que lo verifique. Si no usas roles, no crees este archivo ni las reglas de `roles/`.

~~~~javascript
// Roles de la aplicación (administrador / participante / invitado) y si la cuenta está
// activa. La autoridad son las reglas (database.rules.json, generadas por
// scripts/generar-reglas.py): esto solo decide qué mostrar.
//
// - El administrador RAÍZ es la cuenta de ADMIN_RAIZ con correo verificado: no depende de
//   roles/{uid}, así que nadie puede quitárselo. Debe coincidir con ADMIN_RAIZ del generador
//   de reglas (lo verifica pruebas/logica.test.js).
// - Una cuenta nueva se da de alta como "invitado" activo (asegurarRol, desde auth.js): entra
//   y usa las listas a las que la inviten, pero no crea listas hasta que un administrador la
//   autorice como participante.

const ADMIN_RAIZ = "<<CAMBIAR: correo del administrador raíz>>";

const ETIQUETAS_ROL = {
  admin: "Administrador",
  participante: "Participante",
  invitado: "Invitado"
};

// rolEfectivo(nodoRol, email, emailVerificado) → { rol, activo, esAdmin, esRaiz, puedeCrear,
// sinNodo }. nodoRol: el valor de roles/{uid} ({} si aún no existe o aún no llega: sinNodo
// avisa para no mostrar "desactivada" por un instante mientras carga).
function rolEfectivo(nodoRol, email, emailVerificado) {
  var esRaiz = email === ADMIN_RAIZ && emailVerificado === true;
  var nodo = nodoRol && typeof nodoRol === "object" ? nodoRol : {};
  var rol = esRaiz ? "admin" : (ETIQUETAS_ROL[nodo.rol] ? nodo.rol : "invitado");
  var activo = esRaiz || nodo.activo === true;
  return {
    rol: rol,
    activo: activo,
    esRaiz: esRaiz,
    esAdmin: activo && rol === "admin",
    puedeCrear: activo && (rol === "admin" || rol === "participante"),
    sinNodo: !esRaiz && !nodo.rol
  };
}

// asegurarRol(usuario): crea roles/{uid} como invitado activo si no existe (primer ingreso).
// El administrador raíz no lo necesita (su papel viene del correo en las reglas); crearle un
// nodo "invitado" lo haría aparecer como "pendiente de autorización".
function asegurarRol(usuario) {
  if (rolEfectivo({}, usuario.email, usuario.emailVerified).esRaiz) return Promise.resolve();
  var ref = refNodo("roles/" + usuario.uid);
  return ref.once("value").then(function (snap) {
    if (snap.exists()) return;
    return ref.set({ rol: "invitado", activo: true });
  });
}

// escucharRol(usuario, cb): cb(rolEfectivo) ahora y en cada cambio (p. ej. cuando el
// administrador autoriza o desactiva la cuenta, se refleja sin recargar). Devuelve detener().
function escucharRol(usuario, cb) {
  return escuchar(refNodo("roles/" + usuario.uid), function (nodo) {
    cb(rolEfectivo(nodo, usuario.email, usuario.emailVerified));
  });
}

// montarCuentaConRol(usuario, alCambiar): monta la hoja "Mi cuenta" con el rol y la vuelve a
// montar si el rol cambia; alCambiar(rol) opcional. Devuelve detener().
function montarCuentaConRol(usuario, alCambiar) {
  montarMenuCuenta(usuario);
  return escucharRol(usuario, function (rol) {
    montarMenuCuenta(usuario, rol);
    if (alCambiar) alCambiar(rol);
  });
}

// htmlCuentaDesactivada(): lo que ve una cuenta desactivada (las reglas ya le niegan todo).
function htmlCuentaDesactivada() {
  return (
    '<div class="contenedor"><div class="tarjeta tarjeta-vacia">' +
    '<span class="circulo-vacio" aria-hidden="true">' + icono("user", 26) + "</span>" +
    '<p class="titulo-vacio">Tu cuenta está desactivada</p>' +
    "<p>Pide al administrador de la aplicación que la vuelva a activar.</p>" +
    "</div></div>"
  );
}
~~~~

### `js/iconos.js`
Subconjunto de los íconos originales (los SVG son los oficiales de Lucide, sin cambios). Para más íconos: `npm pack lucide-static@1.52.0`, abre el `.svg` de `icons/<nombre>.svg` y copia SOLO su contenido interior como una línea más de `ICONOS_LUCIDE`. Nunca escribas un ícono a mano. El ícono `shopping-cart` de la pantalla de bienvenida es de ejemplo: cámbialo por uno acorde a la app.

~~~~javascript
// SVG oficiales de Lucide (paquete npm lucide-static v1.52.0, licencia ISC), solo el
// contenido interior de cada <svg>; icono() pone el <svg> con viewBox 24, stroke y tamaño.
// SUBCONJUNTO de los íconos del proyecto original (los usados por la infraestructura y los más
// comunes). Embebidos (sin CDN) por la CSP. Para agregar uno: copiarlo de
// node_modules/lucide-static/icons/<nombre>.svg — no escribirlo a mano.
const ICONOS_LUCIDE = {
  "plus": '<path d="M5 12h14" /><path d="M12 5v14" />',
  "minus": '<path d="M5 12h14" />',
  "x": '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
  "check": '<path d="M20 6 9 17l-5-5" />',
  "save": '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />',
  "pencil": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />',
  "trash-2": '<path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
  "help-circle": '<circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" />',
  "wifi": '<path d="M12 20h.01" /><path d="M2 8.82a15 15 0 0 1 20 0" /><path d="M5 12.859a10 10 0 0 1 14 0" /><path d="M8.5 16.429a5 5 0 0 1 7 0" />',
  "wifi-off": '<path d="M12 20h.01" /><path d="M8.5 16.429a5 5 0 0 1 7 0" /><path d="M5 12.859a10 10 0 0 1 5.17-2.69" /><path d="M19 12.859a10 10 0 0 0-2.007-1.523" /><path d="M2 8.82a15 15 0 0 1 4.177-2.643" /><path d="M22 8.82a15 15 0 0 0-11.288-3.764" /><path d="m2 2 20 20" />',
  "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />',
  "chevron-left": '<path d="m15 18-6-6 6-6" />',
  "list": '<path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" />',
  "star": '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />',
  "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />',
  "log-out": '<path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />',
  "user": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />',
  "shopping-cart": '<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18" /><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" /><circle cx="18" cy="20" r="2" /><circle cx="8" cy="20" r="2" />',
  "copy": '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  "share-2": '<circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" x2="15.42" y1="13.51" y2="17.49" /><line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />',
  "moon": '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />',
  "sun": '<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />',
  "search": '<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />',
  "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" />',
  "check-check": '<path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" />',
  "monitor": '<rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" />',
  "sparkles": '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" />',
  "circle-check": '<circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" />',
  "tag": '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />',
  "image": '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /> <circle cx="9" cy="9" r="2" /> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  "link": '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /> <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />',
  "history": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />'
};

// icono(nombre, tamano): devuelve el <svg> listo para insertar en HTML.
function icono(nombre, tamano) {
  tamano = tamano || 20;
  var interior = ICONOS_LUCIDE[nombre];
  if (!interior) return "";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + tamano + '" height="' + tamano +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    interior + "</svg>";
}

// iconoTexto(nombre, texto, tamano): icono + texto, para botones con etiqueta visible.
function iconoTexto(nombre, texto, tamano) {
  return icono(nombre, tamano) + "<span>" + texto + "</span>";
}
~~~~

### `js/render-utils.js`
Incluye `esc`, `urlSegura`, `formatoMoneda`, `abrirModal`, `confirmarCierreConCambios`, `mostrarToast`, la barra inferior flotante y el menú de cuenta. El menú de cuenta enlaza `usuarios.html` solo para un administrador (si no usas roles, ese enlace nunca aparece). Los textos que mencionen listas o artículos son del ejemplo.

~~~~javascript
// Utilidades compartidas de render, usadas por todas las vistas. Se carga antes que ellas.

// esc(texto): escapa para insertar de forma segura dentro de HTML. Usar SIEMPRE que se
// interpole un dato en innerHTML (nombre de artículo, de lista, de persona, etc.).
function esc(texto) {
  if (texto === null || texto === undefined) return "";
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// urlSegura(url): solo deja pasar http/https; cualquier otra cosa (javascript:, data:, etc.)
// se convierte en "#" para que nunca se pueda inyectar un esquema peligroso en un href/src.
function urlSegura(url) {
  try {
    var u = new URL(url, window.location.origin);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch (e) {}
  return "#";
}

// formatoMoneda(valor, moneda): usa Intl con la moneda de la lista (MXN por defecto).
function formatoMoneda(valor, moneda) {
  var n = Number(valor) || 0;
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: moneda || "MXN" }).format(n);
}

// hoyLocalISO(): "hoy" con la hora local del dispositivo, nunca con una zona fija.
function hoyLocalISO() {
  var d = new Date();
  var mes = String(d.getMonth() + 1).padStart(2, "0");
  var dia = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mes + "-" + dia;
}

// ===== Modal =====
// Pila de modales abiertos: Escape y el clic fuera solo afectan al de ARRIBA (p. ej. la
// confirmación "¿Guardar cambios?" encima de un formulario), y el scroll de la página se
// libera solo cuando se cierra el último.
var _pilaModales = [];

// abrirModal(html, alCerrar, opciones): monta un modal genérico. Devuelve { cerrar, elemento }.
// alCerrar(motivo) se llama siempre al cerrar ("manual" | "escape" | "fondo" | "programatico").
// opciones.hayCambios() + opciones.guardar(): si al tocar fuera o con Escape hay cambios sin
// guardar, NO se cierra: se pregunta Guardar / Descartar / Seguir editando (pedido del
// usuario: no perder lo capturado por un toque fuera de la ventana).
function abrirModal(html, alCerrar, opciones) {
  opciones = opciones || {};
  var fondo = document.createElement("div");
  fondo.className = "fondo-modal";
  fondo.innerHTML = '<div class="caja-modal" role="dialog" aria-modal="true">' + html + "</div>";
  document.body.appendChild(fondo);
  document.body.style.overflow = "hidden";
  var api;

  function cerrarYa(motivo) {
    if (!fondo.isConnected) return;
    fondo.remove();
    var i = _pilaModales.indexOf(api);
    if (i !== -1) _pilaModales.splice(i, 1);
    if (!_pilaModales.length) document.body.style.overflow = "";
    document.removeEventListener("keydown", alTecla);
    if (typeof alCerrar === "function") alCerrar(motivo || "programatico");
  }

  function cerrar(motivo) {
    if ((motivo === "fondo" || motivo === "escape") && typeof opciones.hayCambios === "function" && opciones.hayCambios()) {
      confirmarCierreConCambios(opciones.hayCambios, function () { cerrarYa("manual"); }, opciones.guardar);
      return;
    }
    cerrarYa(motivo);
  }

  function esElDeArriba() {
    return _pilaModales[_pilaModales.length - 1] === api;
  }

  function alTecla(ev) {
    if (ev.key === "Escape" && esElDeArriba()) cerrar("escape");
  }

  fondo.addEventListener("mousedown", function (ev) {
    if (ev.target === fondo && esElDeArriba()) cerrar("fondo");
  });
  document.addEventListener("keydown", alTecla);

  api = { cerrar: cerrar, elemento: fondo };
  _pilaModales.push(api);

  var primerCampo = fondo.querySelector("input, select, textarea, button");
  if (primerCampo) primerCampo.focus();

  return api;
}

// confirmarCierreConCambios(hayCambios, cerrarModal, guardar): si el formulario tiene cambios
// sin guardar, pregunta Guardar / Descartar / Seguir editando; si no, cierra directo.
// "Guardar" solo llama guardar(): cada formulario se cierra solo si guarda bien (si falla la
// validación se queda abierto con su mensaje, en vez de perder lo capturado).
// Tocar fuera o Escape en esta confirmación = seguir editando.
function confirmarCierreConCambios(hayCambios, cerrarModal, guardar) {
  if (!hayCambios()) {
    cerrarModal();
    return;
  }
  var confirmacion = abrirModal(
    '<h3>¿Guardar cambios?</h3><p class="texto-suave">Tienes cambios sin guardar en este formulario.</p>' +
      '<div class="fila-botones fila-botones-confirmar">' +
      '<button type="button" class="btn-texto" data-accion="seguir">Seguir editando</button>' +
      '<button type="button" class="btn btn-secundario" data-accion="descartar">Descartar</button>' +
      (typeof guardar === "function" ? '<button type="button" class="btn" data-accion="guardar">Guardar</button>' : "") +
      "</div>",
    null
  );
  confirmacion.elemento.addEventListener("click", function (ev) {
    var accion = ev.target.closest("[data-accion]");
    if (!accion) return;
    confirmacion.cerrar("manual");
    if (accion.dataset.accion === "guardar") guardar();
    else if (accion.dataset.accion === "descartar") cerrarModal();
  });
}

// ===== Toasts =====
function contenedorToasts() {
  var c = document.querySelector(".contenedor-toasts");
  if (!c) {
    c = document.createElement("div");
    c.className = "contenedor-toasts";
    c.setAttribute("role", "status");
    c.setAttribute("aria-live", "polite");
    document.body.appendChild(c);
  }
  return c;
}

// mostrarToast(texto, opciones): opciones.accion = { etiqueta, alActivar } para Deshacer.
// Solo hay UN aviso a la vez: el nuevo reemplaza al anterior (al agregar varias cosas
// seguidas, apilarlos tapaba la lista; el Deshacer que vale es el de la última acción).
function mostrarToast(texto, opciones) {
  opciones = opciones || {};
  Array.prototype.forEach.call(contenedorToasts().querySelectorAll(".toast"), function (previo) {
    if (previo._quitar) previo._quitar();
    else previo.remove();
  });
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = "<span>" + esc(texto) + "</span>";
  if (opciones.accion) {
    var boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = opciones.accion.etiqueta || "Deshacer";
    boton.addEventListener("click", function () {
      opciones.accion.alActivar();
      quitar();
    });
    toast.appendChild(boton);
  }
  contenedorToasts().appendChild(toast);
  var tiempo = opciones.duracionMs || (opciones.accion ? 6000 : 2500);
  var temporizador = setTimeout(quitar, tiempo);
  function quitar() {
    clearTimeout(temporizador);
    toast.remove();
  }
  toast._quitar = quitar;
  return { quitar: quitar };
}

// ===== Barra inferior flotante =====
// Una sola barra flotante (estilo Instagram / iOS) concentra todos los controles globales:
// pestañas de la pantalla, ayuda, estado+versión y cuenta. La acción principal (+) va en
// un botón circular aparte, a la derecha de la barra. Cada control vive en su "ranura"
// (data-ranura) para que cada script monte o quite solo lo suyo, en cualquier orden.
function barraInferior() {
  var envoltura = document.querySelector(".envoltura-barra");
  if (envoltura) return envoltura;
  envoltura = document.createElement("div");
  envoltura.className = "envoltura-barra";
  envoltura.innerHTML =
    '<nav class="barra-flotante" aria-label="Barra de controles">' +
    '<div class="ranura-barra" data-ranura="pestanas"></div>' +
    '<div class="ranura-barra" data-ranura="ayuda"></div>' +
    '<div class="ranura-barra" data-ranura="estado"></div>' +
    '<div class="ranura-barra" data-ranura="cuenta"></div>' +
    "</nav>" +
    '<div class="ranura-barra" data-ranura="principal"></div>';
  document.body.appendChild(envoltura);
  return envoltura;
}

function ranuraBarra(nombre) {
  return barraInferior().querySelector('[data-ranura="' + nombre + '"]');
}

// vaciarRanura(nombre): quita lo montado en esa ranura (al cambiar de pantalla o sesión).
function vaciarRanura(nombre) {
  ranuraBarra(nombre).innerHTML = "";
}

// montarPestanas(html): html de los <a class="item-barra"> de navegación de la pantalla.
// Una pestaña con aria-disabled="true" y data-nombre="..." avisa que llega pronto (en vez de
// no hacer nada); la pestaña activa (aria-current="page") solo sube al inicio, sin recargar.
function montarPestanas(html) {
  var ranura = ranuraBarra("pestanas");
  ranura.innerHTML = html;
  if (ranura.dataset.escuchando) return;
  ranura.dataset.escuchando = "1";
  ranura.addEventListener("click", function (ev) {
    var pestana = ev.target.closest(".item-barra");
    if (!pestana) return;
    if (pestana.getAttribute("aria-disabled") === "true") {
      ev.preventDefault();
      mostrarToast((pestana.dataset.nombre || "Esta sección") + " llega en una próxima versión");
    } else if (pestana.getAttribute("aria-current") === "page") {
      ev.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
}

// montarAccionPrincipal(nombreIcono, etiqueta, alActivar): el botón circular "+". Devuelve
// el botón; vaciarRanura("principal") lo quita.
function montarAccionPrincipal(nombreIcono, etiqueta, alActivar) {
  var ranura = ranuraBarra("principal");
  ranura.innerHTML =
    '<button type="button" class="btn-accion-principal" aria-label="' + esc(etiqueta) + '" title="' + esc(etiqueta) + '">' +
    icono(nombreIcono, 26) +
    "</button>";
  var boton = ranura.firstChild;
  boton.addEventListener("click", alActivar);
  return boton;
}

// montarBotonAyuda(contenidoHtml): ayuda contextual de la pantalla actual (reemplaza la previa).
function montarBotonAyuda(contenidoHtml) {
  var ranura = ranuraBarra("ayuda");
  ranura.innerHTML =
    '<button type="button" class="item-barra" aria-label="Ayuda de esta pantalla" title="Ayuda de esta pantalla">' +
    icono("help-circle", 22) +
    "</button>";
  var boton = ranura.firstChild;
  boton.addEventListener("click", function () {
    var ayuda = abrirModal('<div class="texto-ayuda">' + contenidoHtml + '</div><div class="fila-botones">' +
      '<button type="button" class="btn" data-cerrar>Entendido</button></div>', null);
    ayuda.elemento.querySelector("[data-cerrar]").addEventListener("click", function () {
      ayuda.cerrar("manual");
    });
  });
  return boton;
}

// ===== Apariencia (claro / oscuro / sistema) =====
// Vive en la hoja "Mi cuenta" y no en la barra: con las 4 pestañas de una lista y los 3
// controles globales no cabe un botón más en un iPhone SE. La preferencia se guarda en este
// dispositivo (localStorage, vía tema.js) y se aplica al instante, sin recargar.
var _OPCIONES_TEMA = [
  { valor: "sistema", etiqueta: "Sistema", icono: "monitor" },
  { valor: "claro", etiqueta: "Claro", icono: "sun" },
  { valor: "oscuro", etiqueta: "Oscuro", icono: "moon" }
];

function selectorTema() {
  var actual = window.obtenerPreferenciaTema ? window.obtenerPreferenciaTema() : "sistema";
  return (
    '<p class="etiqueta-seccion" id="titulo-apariencia">Apariencia</p>' +
    '<div class="selector-vista selector-tema" role="radiogroup" aria-labelledby="titulo-apariencia">' +
    _OPCIONES_TEMA.map(function (o) {
      var activa = o.valor === actual;
      return (
        '<button type="button" role="radio" data-tema="' + o.valor + '" aria-checked="' + (activa ? "true" : "false") + '"' +
        (activa ? ' class="activa"' : "") + ">" + icono(o.icono, 18) + "<span>" + o.etiqueta + "</span></button>"
      );
    }).join("") +
    "</div>"
  );
}

function conectarSelectorTema(contenedor) {
  contenedor.addEventListener("click", function (ev) {
    var boton = ev.target.closest("[data-tema]");
    if (!boton || !window.establecerPreferenciaTema) return;
    window.establecerPreferenciaTema(boton.dataset.tema);
    contenedor.querySelectorAll("[data-tema]").forEach(function (b) {
      var activa = b === boton;
      b.classList.toggle("activa", activa);
      b.setAttribute("aria-checked", activa ? "true" : "false");
    });
  });
}

// montarMenuCuenta(usuario, rol): foto del usuario en la barra; al tocarla abre una hoja con
// su nombre, correo, rol, apariencia y "Cerrar sesión" (y "Administrar usuarios" si es
// administrador). rol = rolEfectivo() de roles.js (opcional). Con usuario null, lo quita.
function montarMenuCuenta(usuario, rol) {
  var ranura = ranuraBarra("cuenta");
  if (!usuario) {
    ranura.innerHTML = "";
    return null;
  }
  ranura.innerHTML =
    '<button type="button" class="item-barra" aria-label="Mi cuenta" title="Mi cuenta">' +
    (usuario.photoURL
      ? '<img class="foto-cuenta" src="' + esc(urlSegura(usuario.photoURL)) + '" alt="" width="28" height="28" referrerpolicy="no-referrer">'
      : icono("user", 22)) +
    "</button>";
  var boton = ranura.firstChild;
  var foto = boton.querySelector("img");
  if (foto) {
    // Sin onerror inline (CSP): si la foto no carga, se cambia por el ícono genérico.
    foto.addEventListener("error", function () {
      foto.outerHTML = icono("user", 22);
    });
  }
  boton.addEventListener("click", function () {
    var modal = abrirModal(
      '<div class="cabecera-cuenta">' +
        (usuario.photoURL
          ? '<img class="foto-cuenta foto-cuenta-grande" src="' + esc(urlSegura(usuario.photoURL)) + '" alt="" width="56" height="56" referrerpolicy="no-referrer">'
          : "") +
        "<div><h3>" + esc(usuario.displayName || "Mi cuenta") + "</h3>" +
        '<p class="texto-suave">' + esc(usuario.email || "") + "</p>" +
        (rol ? '<p class="pildora-rol' + (rol.esAdmin ? " pildora-rol-admin" : "") + '">' +
          esc((typeof ETIQUETAS_ROL !== "undefined" && ETIQUETAS_ROL[rol.rol]) || rol.rol) +
          (rol.esRaiz ? " (raíz)" : "") + (rol.activo ? "" : " · desactivada") + "</p>" : "") +
        "</div>" +
        "</div>" +
        (rol && rol.esAdmin
          ? '<a class="btn btn-secundario btn-ancho-completo enlace-admin" href="usuarios.html">' + icono("users", 18) + "<span>Administrar usuarios</span></a>"
          : "") +
        selectorTema() +
        '<div class="fila-botones">' +
        '<button type="button" class="btn btn-secundario" data-cerrar>Cerrar</button>' +
        '<button type="button" class="btn btn-peligro" data-salir>' + icono("log-out", 18) + "<span>Cerrar sesión</span></button>" +
        "</div>",
      null
    );
    conectarSelectorTema(modal.elemento);
    modal.elemento.querySelector("[data-cerrar]").addEventListener("click", function () {
      modal.cerrar("manual");
    });
    modal.elemento.querySelector("[data-salir]").addEventListener("click", function () {
      modal.cerrar("manual");
      cerrarSesion();
    });
  });
  return boton;
}
~~~~

### `js/arranque.js`
Guardián de arranque: se carga PRIMERO en cada página (justo tras `<div id="app">`). Si `#app` queda vacío (el SDK de Firebase no cargó, un script falló o el login no respondió en 12 s) muestra el motivo y los botones Reintentar / Limpiar caché, en vez de una página en blanco (en la app anclada del iPhone no hay consola). No lo quites. Usa la clase `.diagnostico-arranque` del CSS base.

~~~~javascript
// Guardián de arranque: se carga PRIMERO en cada página, antes que Firebase y el resto. Si la
// app se queda en blanco (#app vacío) —el SDK de Firebase no cargó, un script falló, o el login
// nunca respondió— muestra una pantalla con el motivo en vez de dejar solo la barra con la
// versión (en la app anclada del iPhone no hay consola donde ver el error).
// No usa nada de los demás archivos a propósito: debe funcionar cuando todo lo demás falla.
(function () {
  var errores = [];
  var mostrado = false;
  var ESPERA_MS = 12000; // tiempo máximo para que la página pinte algo tras cargar

  function registrar(texto) {
    texto = String(texto || "").slice(0, 300);
    if (texto && errores.indexOf(texto) === -1 && errores.length < 6) errores.push(texto);
  }

  window.addEventListener("error", function (ev) {
    var donde = ev && ev.filename ? " (" + String(ev.filename).split("/").pop() + ":" + ev.lineno + ")" : "";
    if (ev && ev.target && ev.target !== window && ev.target.src) {
      // Falla de carga de un <script> (red, bloqueador de contenido…): el evento no es ErrorEvent.
      registrar("No cargó " + String(ev.target.src).replace(/\?.*$/, ""));
    } else {
      registrar((ev && ev.message ? ev.message : "Error de script") + donde);
    }
  }, true);
  window.addEventListener("unhandledrejection", function (ev) {
    var r = ev && ev.reason;
    registrar("Promesa rechazada: " + (r && (r.code || r.message) ? (r.code || "") + " " + (r.message || "") : r));
  });

  function vacio() {
    var app = document.getElementById("app");
    return !!app && app.children.length === 0;
  }

  function limpiarYReiniciar() {
    var tareas = [];
    try {
      if ("serviceWorker" in navigator) {
        tareas.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
          return Promise.all(rs.map(function (r) { return r.unregister(); }));
        }));
      }
      if (window.caches) {
        tareas.push(caches.keys().then(function (ns) {
          return Promise.all(ns.map(function (n) { return caches.delete(n); }));
        }));
      }
    } catch (e) {}
    Promise.all(tareas.map(function (t) { return t.catch(function () {}); })).then(function () {
      window.location.reload();
    });
  }

  function mostrarFallo(motivo) {
    if (mostrado || !vacio()) return;
    mostrado = true;
    var app = document.getElementById("app");
    var caja = document.createElement("div");
    caja.className = "contenedor";
    var tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta tarjeta-vacia";
    tarjeta.setAttribute("role", "alert");

    var titulo = document.createElement("p");
    titulo.className = "titulo-vacio";
    titulo.textContent = "La aplicación no terminó de cargar";
    var detalle = document.createElement("p");
    detalle.textContent = motivo;
    tarjeta.appendChild(titulo);
    tarjeta.appendChild(detalle);

    if (errores.length) {
      var diag = document.createElement("pre");
      diag.className = "diagnostico-arranque";
      diag.textContent = errores.join("\n");
      tarjeta.appendChild(diag);
    }

    var fila = document.createElement("div");
    fila.className = "fila-botones fila-botones-confirmar";
    var reintentar = document.createElement("button");
    reintentar.type = "button";
    reintentar.className = "btn";
    reintentar.textContent = "Reintentar";
    reintentar.addEventListener("click", function () { window.location.reload(); });
    var limpiar = document.createElement("button");
    limpiar.type = "button";
    limpiar.className = "btn btn-secundario";
    limpiar.textContent = "Limpiar caché y reintentar";
    limpiar.addEventListener("click", limpiarYReiniciar);
    fila.appendChild(reintentar);
    fila.appendChild(limpiar);
    tarjeta.appendChild(fila);

    caja.appendChild(tarjeta);
    app.appendChild(caja);
  }

  function revisar(forzar) {
    if (!vacio()) return;
    if (typeof firebase === "undefined") {
      mostrarFallo("No se pudo cargar Firebase (www.gstatic.com). Revisa la conexión, el modo de ahorro de datos o algún bloqueador de contenido, y reintenta.");
    } else if (forzar) {
      mostrarFallo("El inicio de sesión no respondió a tiempo. Revisa la conexión y reintenta.");
    }
  }

  window.addEventListener("load", function () {
    // Con todos los scripts ya ejecutados: si Firebase no existe, es un fallo seguro.
    setTimeout(function () { revisar(false); }, 0);
    setTimeout(function () { revisar(true); }, ESPERA_MS);
  });
})();
~~~~

### `js/version.js`

~~~~javascript
// Estado de conexión + versión en la barra inferior (tocar = forzar actualización) y
// registro del Service Worker. Usa barraInferior() de render-utils.js (se carga antes).
(function () {
  function montarEstadoYVersion() {
    var ranura = ranuraBarra("estado");
    ranura.innerHTML =
      '<button type="button" class="item-barra item-estado">' +
      '<span class="punto-estado" aria-hidden="true"></span>' +
      '<span class="texto-version">v' + esc(APP_VERSION) + "</span>" +
      "</button>";
    var boton = ranura.firstChild;
    var punto = boton.querySelector(".punto-estado");
    boton.addEventListener("click", forzarActualizacion);

    // Conexión REAL con la base (.info/connected). navigator.onLine solo dice si hay red: en un
    // iPhone con la red filtrada (VPN, Relay privado, bloqueador) el punto salía verde y la app no
    // podía leer nada. Se da 8 s de gracia al arranque antes de marcarlo como caído.
    var servidorConectado = null;
    var desdeArranque = Date.now();
    function sinServidor() {
      return servidorConectado === false && Date.now() - desdeArranque > 8000;
    }
    try {
      if (typeof firebase !== "undefined" && firebase.database) {
        firebase.database().ref(".info/connected").on("value", function (snap) {
          servidorConectado = snap.val() === true;
          actualizar();
          if (!servidorConectado) {
            setTimeout(actualizar, 8100);
            setTimeout(function () { if (servidorConectado === false && navigator.onLine) pasarAModoCompatible(); }, 10000);
          }
        });
      }
    } catch (e) {}

    // Si en 10 s no hay conexión con la base y hay red, se prueba UNA vez con long polling (se
    // recuerda en localStorage; tocar la versión o abrir ?conexion=auto lo vuelve a automático).
    function pasarAModoCompatible() {
      try {
        if (localStorage.getItem("conexionLP") === "1" || sessionStorage.getItem("lpIntentado")) return;
        sessionStorage.setItem("lpIntentado", "1");
        localStorage.setItem("conexionLP", "1");
        window.location.reload();
      } catch (e) {}
    }

    function actualizar() {
      var enLinea = navigator.onLine && !sinServidor();
      var estado = !navigator.onLine ? "Sin conexión" : sinServidor() ? "Sin conexión con el servidor" : "En línea";
      punto.classList.toggle("punto-estado-sin-conexion", !enLinea);
      boton.title = estado + " · v" + APP_VERSION + " · tocar para forzar actualización";
      boton.setAttribute("aria-label", estado + ". Versión " + APP_VERSION + ", tocar para forzar actualización");
    }
    window.addEventListener("online", actualizar);
    window.addEventListener("offline", actualizar);
    actualizar();
  }

  async function forzarActualizacion() {
    try {
      localStorage.removeItem("conexionLP");
      sessionStorage.removeItem("lpIntentado");
    } catch (e) {}
    try {
      if ("serviceWorker" in navigator) {
        var registros = await navigator.serviceWorker.getRegistrations();
        for (var i = 0; i < registros.length; i++) await registros[i].unregister();
      }
      if (window.caches) {
        var nombres = await caches.keys();
        for (var j = 0; j < nombres.length; j++) await caches.delete(nombres[j]);
      }
    } catch (e) {}
    window.location.reload();
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    montarEstadoYVersion();
  } else {
    document.addEventListener("DOMContentLoaded", montarEstadoYVersion);
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
})();
~~~~

### `js/app-version.js`
Lo sube solo el hook de git (ver `scripts/bump-version.py`). Empieza en 1.

~~~~javascript
// La sube el hook .githooks/pre-commit (scripts/bump-version.py) cuando el commit toca
// archivos .js o .css. No editar a mano.
const APP_VERSION = "1";
~~~~

### `sw.js`
Solo cambió la lista `ARCHIVOS_APP_SHELL` (la tuya empieza mínima). Tiene tres correcciones de producción que no debes quitar: `cache: "reload"` en `install`, un `?v=` ajeno va directo a la red, y `clone()` ANTES de devolver la respuesta.

~~~~javascript
// Service Worker: cachea el "app shell" por versión. HTML = red primero (con
// ignoreSearch, para no duplicar entradas por ?v=N); CSS/JS = caché primero, pero SOLO
// dentro del caché de ESTA versión (así cada vN sirve exactamente sus propios archivos).
// IMPORTANTE: cada archivo .js/.css nuevo debe agregarse también aquí.
const APP_VERSION = "1";
const NOMBRE_CACHE = "app-shell-v" + APP_VERSION;

const ARCHIVOS_APP_SHELL = [
  "/",
  "/index.html",
  "/historial.html",
  "/manifest.json",
  "/css/estilos.css",
  "/js/tema.js",
  "/js/arranque.js",
  "/js/firebase-config.js",
  "/js/db.js",
  "/js/auth.js",
  "/js/iconos.js",
  "/js/render-utils.js",
  "/js/pagina-inicio.js",
  "/js/app-version.js",
  "/js/version.js",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
  // <<CAMBIAR: agrega aquí CADA .html, .js y .css nuevo (y /js/roles.js si lo creas)>>
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(NOMBRE_CACHE).then(function (cache) {
      // cache: "reload" salta la caché HTTP del navegador: sin esto, addAll() puede guardar
      // en el caché de la versión nueva una copia vieja (Firebase sirve JS/CSS con max-age).
      return cache.addAll(
        ARCHIVOS_APP_SHELL.map(function (url) {
          return new Request(url, { cache: "reload" });
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(
        nombres
          .filter(function (nombre) {
            return nombre !== NOMBRE_CACHE;
          })
          .map(function (nombre) {
            return caches.delete(nombre);
          })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var esHtml = req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/";

  if (esHtml) {
    ev.respondWith(
      fetch(req)
        .then(function (respuesta) {
          // Clonar YA, antes de devolverla: si se clona dentro del .then() asíncrono, la
          // página ya consumió el cuerpo y clone() truena ("body is already used").
          if (respuesta.ok) {
            var copia = respuesta.clone();
            caches.open(NOMBRE_CACHE).then(function (cache) {
              cache.put(req, copia);
            });
          }
          return respuesta;
        })
        .catch(function () {
          return caches.match(req, { ignoreSearch: true });
        })
    );
    return;
  }

  // Un ?v=N de OTRA versión (p.ej. el HTML nuevo pidiendo ?v=7 mientras este SW todavía es
  // el v6) va directo a la red: con ignoreSearch se serviría el archivo viejo de este caché.
  var versionPedida = url.searchParams.get("v");
  if (versionPedida && versionPedida !== APP_VERSION) {
    ev.respondWith(fetch(req));
    return;
  }

  ev.respondWith(
    caches.open(NOMBRE_CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (enCache) {
        if (enCache) return enCache;
        return fetch(req).then(function (respuesta) {
          if (respuesta.ok) cache.put(req, respuesta.clone());
          return respuesta;
        });
      });
    })
  );
});
~~~~

### `.githooks/pre-commit`
Actívalo una vez por clon: `git config core.hooksPath .githooks` (y `chmod +x .githooks/pre-commit`).

~~~~sh
#!/bin/sh
# Activar una vez por clon: git config core.hooksPath .githooks
python3 "$(git rev-parse --show-toplevel)/scripts/bump-version.py" || python "$(git rev-parse --show-toplevel)/scripts/bump-version.py"
~~~~

### `scripts/bump-version.py`

~~~~python
#!/usr/bin/env python3
"""Sube APP_VERSION en js/app-version.js y sw.js, y el ?v=N de los <script>/<link> en los
HTML, cuando el commit toca archivos .js o .css. Lo invoca .githooks/pre-commit."""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARCHIVO_VERSION = RAIZ / "js" / "app-version.js"
ARCHIVO_SW = RAIZ / "sw.js"
PATRON_VERSION_JS = re.compile(r'const APP_VERSION = "(\d+)";')
PATRON_VERSION_SW = re.compile(r'const APP_VERSION = "(\d+)";')
PATRON_QUERY = re.compile(r'(\.(?:js|css))\?v=\d+')


def archivos_staged():
    salida = subprocess.run(
        ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
        cwd=RAIZ, capture_output=True, text=True, check=True,
    ).stdout
    return [l for l in salida.splitlines() if l]


def toca_js_o_css(archivos):
    return any(a.endswith(".js") or a.endswith(".css") for a in archivos if a != "js/app-version.js")


def version_actual():
    texto = ARCHIVO_VERSION.read_text(encoding="utf-8")
    m = PATRON_VERSION_JS.search(texto)
    return int(m.group(1)) if m else 0


def escribir_version(nueva):
    texto = ARCHIVO_VERSION.read_text(encoding="utf-8")
    texto = PATRON_VERSION_JS.sub('const APP_VERSION = "%d";' % nueva, texto)
    ARCHIVO_VERSION.write_text(texto, encoding="utf-8")

    if ARCHIVO_SW.exists():
        texto_sw = ARCHIVO_SW.read_text(encoding="utf-8")
        texto_sw = PATRON_VERSION_SW.sub('const APP_VERSION = "%d";' % nueva, texto_sw)
        ARCHIVO_SW.write_text(texto_sw, encoding="utf-8")

    for html in RAIZ.glob("*.html"):
        texto_html = html.read_text(encoding="utf-8")
        nuevo_html = PATRON_QUERY.sub(lambda m: m.group(1) + "?v=%d" % nueva, texto_html)
        if nuevo_html != texto_html:
            html.write_text(nuevo_html, encoding="utf-8")


def main():
    archivos = archivos_staged()
    if not toca_js_o_css(archivos):
        return 0
    nueva = version_actual() + 1
    escribir_version(nueva)
    archivos_a_agregar = ["js/app-version.js", "sw.js"] + [str(h.name) for h in RAIZ.glob("*.html")]
    subprocess.run(["git", "add"] + archivos_a_agregar, cwd=RAIZ, check=False)
    print("bump-version: APP_VERSION -> %d" % nueva)
    return 0


if __name__ == "__main__":
    sys.exit(main())
~~~~

### `scripts/generar-iconos.py`
Genera íconos PLACEHOLDER (un carrito sobre el color primario). Cambia `dibujar()` por la figura de la app, o pídeme el diseño final. Requiere `pip install Pillow`.

~~~~python
#!/usr/bin/env python3
"""Genera icons/icon-*.png (PLACEHOLDER: un carrito simple, no un diseño final).

Toma los colores de los tokens de css/estilos.css (--color-primario y
--color-texto-sobre-primario del bloque :root) para no duplicarlos. Requiere Pillow.
Uso: python3 scripts/generar-iconos.py
"""
import re
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
TAMANOS = [16, 32, 48, 180, 192, 512]
SUPER = 4  # se dibuja a 4x y se reduce, para bordes suaves


def token(nombre):
    css = (RAIZ / "css" / "estilos.css").read_text(encoding="utf-8")
    bloque = css[css.index(":root {"):css.index("\n}", css.index(":root {"))]
    m = re.search(r"--" + re.escape(nombre) + r":\s*(#[0-9A-Fa-f]{6})", bloque)
    if not m:
        raise SystemExit("No encontré el token --" + nombre)
    h = m.group(1)
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def dibujar(lado, fondo, tinta):
    L = lado * SUPER
    img = Image.new("RGB", (L, L), fondo)
    d = ImageDraw.Draw(img)
    u = L / 24.0  # mismas proporciones que el ícono shopping-cart de Lucide (viewBox 24)
    g = max(1, round(1.9 * u))
    # Margen de seguridad: el carrito ocupa el ~60% central (sirve también como "maskable").
    def p(x, y):
        return (L * 0.2 + x * u * 0.6, L * 0.2 + y * u * 0.6 + u * 0.6)
    d.line([p(2, 2), p(4.5, 2), p(7, 14.5), p(18.5, 14.5), p(20.5, 6), p(5.3, 6)], fill=tinta, width=g, joint="curve")
    for cx in (8, 18):
        x, y = p(cx, 19)
        r = 1.6 * u * 0.6
        d.ellipse([x - r, y - r, x + r, y + r], fill=tinta)
    return img.resize((lado, lado), Image.LANCZOS)


def main():
    fondo, tinta = token("color-primario"), token("color-texto-sobre-primario")
    for t in TAMANOS:
        destino = RAIZ / "icons" / ("icon-%d.png" % t)
        destino.parent.mkdir(exist_ok=True)  # en un repo nuevo icons/ aún no existe
        dibujar(t, fondo, tinta).save(destino, optimize=True)
        print("escrito", destino.relative_to(RAIZ))


if __name__ == "__main__":
    main()
~~~~

### `scripts/generar-reglas.py` (REFERENCIA del patrón; consérvalo como punto de partida)
Genera `database.rules.json`. Trae los patrones ya probados: roles y administrador raíz, perfil propio, miembros de un recurso (dueño/editor), invitaciones de un solo uso, actividad temporal, presencia, validación campo por campo y escritura multi-ruta. **Conserva solo los nodos que la lógica de la app nueva necesite** y reemplaza los de listas/artículos por los de la app; cada nodo nuevo lleva su prueba en `pruebas/reglas/reglas.test.js`. Recuerda: `.validate` no se evalúa al borrar, y `newData.parent()` se cuenta desde el nodo de la regla.

~~~~python
#!/usr/bin/env python3
"""Genera database.rules.json. NO editar database.rules.json a mano: editar este archivo y
correr `python3 scripts/generar-reglas.py`, luego `cd pruebas/reglas && npm test`.

Las reglas de Realtime Database no tienen funciones; expresiones como "es administrador" o
"es miembro activo de la lista" se repiten en muchos lugares. Aquí se definen una sola vez.

Modelo (ver AGENTS.md §5):
- roles/{uid}: { rol: "admin"|"participante"|"invitado", activo, actualizado?, actualizadoPor? }
  Un usuario nuevo solo puede crearse a sí mismo como invitado activo. Los administradores
  cambian rol/activo de los DEMÁS. El administrador raíz es la cuenta de ADMIN_RAIZ (por
  correo verificado de Google): no depende de roles/, así que nadie puede quitárselo.
- Invitado: entra y puede unirse a listas por invitación; NO crea listas.
- Participante / admin: crean listas. Solo el dueño elimina su lista.
- Miembros de una lista: dueño y editores. Los editores hacen todo menos eliminar la lista
  (renombran, invitan, quitan miembros que no son el dueño). Cualquiera puede salirse menos
  el dueño.
- Desactivado (activo: false): no lee ni escribe ninguna lista.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ADMIN_RAIZ = "<<CAMBIAR: correo del administrador raíz>>"
SIETE_DIAS_MS = 7 * 24 * 3600 * 1000
HORAS_23_MS = 23 * 3600 * 1000  # el cliente borra la actividad de > 24 h; margen de reloj

SUPER = f"(auth.token.email === '{ADMIN_RAIZ}' && auth.token.email_verified === true)"
ROL_APP = "root.child('roles/' + auth.uid + '/rol').val()"
ACTIVO_NODO = "root.child('roles/' + auth.uid + '/activo').val() === true"
ACTIVO = f"({SUPER} || {ACTIVO_NODO})"
ADMIN = f"({SUPER} || ({ROL_APP} === 'admin' && {ACTIVO_NODO}))"
PUEDE_CREAR = f"({SUPER} || (({ROL_APP} === 'admin' || {ROL_APP} === 'participante') && {ACTIVO_NODO}))"


def rol_en_lista(lista_expr):
    return f"root.child('listas/' + {lista_expr} + '/miembros/' + auth.uid + '/rol').val()"


MI_ROL = rol_en_lista("$listaId")
ES_MIEMBRO = "root.child('listas/' + $listaId + '/miembros/' + auth.uid).exists()"
MIEMBRO_ACTIVO = f"(auth != null && {ACTIVO} && {ES_MIEMBRO})"


def o(*partes):
    return "(" + " || ".join("(" + p + ")" for p in partes) + ")"


def y(*partes):
    return " && ".join(partes)


def cadena(campo, maximo, minimo=0):
    base = f"newData.child('{campo}').isString() && newData.child('{campo}').val().length <= {maximo}"
    return base + (f" && newData.child('{campo}').val().length >= {minimo}" if minimo else "")


INV = "root.child('invitaciones/' + newData.child('codigo').val())"
# Al unirse, la misma escritura multi-ruta debe marcar la invitación como usada por mí:
# newData.parent() x4 = la raíz DESPUÉS de la escritura
# (listas/$listaId/miembros/$uid → miembros → $listaId → listas → raíz).
INV_NUEVA = "newData.parent().parent().parent().parent().child('invitaciones/' + newData.child('codigo').val())"

reglas = {
    "rules": {
        ".read": False,
        ".write": False,
        "roles": {
            ".read": f"auth != null && {ADMIN}",
            "$uid": {
                ".read": "auth != null && auth.uid === $uid",
                ".write": y("auth != null", o(
                    # Alta propia: solo como invitado activo, y solo si no existe.
                    "auth.uid === $uid && !data.exists() && newData.child('rol').val() === 'invitado' && newData.child('activo').val() === true",
                    # Los administradores cambian a los demás (nunca a sí mismos).
                    # (no se borran: .validate no corre al borrar; para quitar acceso, activo: false)
                    f"{ADMIN} && auth.uid !== $uid && newData.exists()",
                )),
                ".validate": y(
                    "newData.hasChildren(['rol', 'activo'])",
                    "(newData.child('rol').val() === 'admin' || newData.child('rol').val() === 'participante' || newData.child('rol').val() === 'invitado')",
                    "newData.child('activo').isBoolean()",
                ),
                "rol": {".validate": "newData.isString()"},
                "activo": {".validate": "newData.isBoolean()"},
                "actualizado": {".validate": "newData.isNumber()"},
                "actualizadoPor": {".validate": "newData.isString() && newData.val().length <= 128"},
                "$otro": {".validate": False},
            },
        },
        "usuarios": {
            ".read": f"auth != null && {ADMIN}",
            "$uid": {
                ".read": "auth != null && auth.uid === $uid",
                ".write": "auth != null && auth.uid === $uid",
            },
        },
        "listasDeUsuario": {
            "$uid": {
                ".read": "auth != null && auth.uid === $uid",
                "$listaId": {
                    ".write": y("auth != null", o(
                        "auth.uid === $uid",
                        f"{MI_ROL} === 'dueno'",
                        # Un editor que quita a un miembro también le quita la lista del índice.
                        f"!newData.exists() && {MI_ROL} === 'editor'",
                    )),
                },
            },
        },
        "listas": {
            "$listaId": {
                ".read": y("auth != null", ACTIVO, "data.child('miembros/' + auth.uid).exists()"),
                # Eliminar la lista completa: solo el dueño (el nodo entero desaparece).
                ".write": y("auth != null", ACTIVO, "!newData.exists()", "data.child('miembros/' + auth.uid + '/rol').val() === 'dueno'"),
                "info": {
                    ".write": y("auth != null", ACTIVO, o(
                        f"!data.exists() && newData.child('creadaPor').val() === auth.uid && {PUEDE_CREAR}",
                        f"data.exists() && newData.exists() && ({MI_ROL} === 'dueno' || {MI_ROL} === 'editor') && newData.child('creadaPor').val() === data.child('creadaPor').val()",
                    )),
                    ".validate": "newData.hasChildren(['nombre', 'moneda', 'creadaPor']) && newData.child('nombre').isString() && newData.child('nombre').val().length > 0 && newData.child('nombre').val().length <= 80",
                    # Pasillos personalizados de la lista (renombrar/crear/eliminar). Si no existe el
                    # nodo rigen los 14 por defecto. Que un pasillo esté vacío para eliminarlo lo
                    # verifica el cliente: una regla no puede consultar los artículos por pasillo.
                    "categorias": {
                        "$cat": {
                            ".validate": "$cat.matches(/^[a-z0-9_]{1,40}$/) && newData.hasChildren(['nombre'])",
                            "nombre": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 40"},
                            "$otro": {".validate": False},
                        },
                    },
                },
                "miembros": {
                    "$uid": {
                        ".write": y("auth != null", ACTIVO, o(
                            # Quien crea la lista se da de alta como dueño (lista aún sin info).
                            f"auth.uid === $uid && !data.exists() && newData.child('rol').val() === 'dueno' && !root.child('listas/' + $listaId + '/info').exists() && {PUEDE_CREAR}",
                            # Unirse con una invitación vigente, no usada, de ESTA lista, marcándola
                            # como usada por mí en la misma escritura (un solo uso).
                            y("auth.uid === $uid", "!data.exists()", "newData.child('rol').val() === 'editor'",
                              "root.child('listas/' + $listaId + '/info').exists()",
                              f"{INV}.child('listaId').val() === $listaId",
                              f"{INV}.child('expira').val() > now",
                              f"!{INV}.child('usadaPor').exists()",
                              f"{INV_NUEVA}.child('usadaPor').val() === auth.uid"),
                            # Salirse (menos el dueño).
                            "auth.uid === $uid && !newData.exists() && data.child('rol').val() !== 'dueno'",
                            # El dueño administra a los demás (solo como editores, o quitarlos).
                            f"{MI_ROL} === 'dueno' && auth.uid !== $uid && (!newData.exists() || newData.child('rol').val() === 'editor')",
                            # Un editor quita a otros miembros que no son el dueño.
                            f"{MI_ROL} === 'editor' && auth.uid !== $uid && !newData.exists() && data.child('rol').val() !== 'dueno'",
                        )),
                        ".validate": y(
                            "newData.hasChildren(['rol'])",
                            "(newData.child('rol').val() === 'dueno' || newData.child('rol').val() === 'editor')",
                        ),
                        "rol": {".validate": "newData.isString()"},
                        "nombre": {".validate": "newData.isString() && newData.val().length <= 120"},
                        "email": {".validate": "newData.isString() && newData.val().length <= 200"},
                        "foto": {".validate": "newData.isString() && newData.val().length <= 2000"},
                        "desde": {".validate": "newData.isNumber()"},
                        "codigo": {".validate": "newData.isString() && newData.val().length <= 64"},
                        "$otro": {".validate": False},
                    },
                },
                "articulos": {
                    ".write": o(
                        MIEMBRO_ACTIVO,
                        # Duplicar una lista: sus artículos se escriben en la MISMA escritura que
                        # crea la lista (info + yo como dueño), cuando aún no soy miembro en la
                        # base. Solo si la lista no existía y la estoy creando yo.
                        y("auth != null", ACTIVO,
                          "!data.parent().child('info').exists()",
                          "newData.parent().child('info/creadaPor').val() === auth.uid",
                          "newData.parent().child('miembros/' + auth.uid + '/rol').val() === 'dueno'"),
                    ),
                    "$articuloId": {
                        ".validate": "!newData.exists() || newData.hasChildren(['nombre', 'categoria', 'comprado'])",
                        "nombre": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"},
                        "cantidad": {".validate": "newData.isNumber() && newData.val() > 0 && newData.val() <= 9999"},
                        "unidad": {".validate": "newData.isString() && newData.val().length <= 20"},
                        "categoria": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 40"},
                        "precio": {".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() < 10000000"},
                        "notas": {".validate": "newData.isString() && newData.val().length <= 200"},
                        "comprado": {".validate": "newData.isBoolean()"},
                        "favorito": {".validate": "newData.isBoolean()"},
                        # Foto: URL https de Firebase Storage o de un sitio externo (ver js/fotos.js).
                        "fotoUrl": {".validate": "newData.isString() && newData.val().matches(/^https:\\/\\/.*/) && newData.val().length <= 1000"},
                        "compradoPor": {".validate": "newData.isString() && newData.val().length <= 128"},
                        "agregadoPor": {".validate": "newData.isString() && newData.val().length <= 128"},
                        "creado": {".validate": "newData.isNumber()"},
                        "plantillaId": {".validate": "newData.isString() && newData.val().length <= 40"},
                        "$otro": {".validate": False},
                    },
                },
                # Registro TEMPORAL de quién marcó/desmarcó qué (coordinación durante la compra).
                # Cada quien escribe solo sus eventos; cualquier miembro borra los de más de 23 h
                # (el cliente borra los de más de 24 h al abrir la lista).
                "actividad": {
                    ".indexOn": ["ts"],
                    "$evento": {
                        ".write": y(MIEMBRO_ACTIVO, o(
                            "!data.exists() && newData.child('uid').val() === auth.uid",
                            f"!newData.exists() && data.child('ts').val() < now - {HORAS_23_MS}",
                        )),
                        ".validate": y(
                            "newData.hasChildren(['uid', 'nombre', 'accion', 'articuloId', 'articulo', 'ts'])",
                            "(newData.child('accion').val() === 'marco' || newData.child('accion').val() === 'desmarco')",
                            "newData.child('ts').isNumber() && newData.child('ts').val() <= now",
                            cadena("nombre", 120), cadena("articulo", 120, 1), cadena("articuloId", 64, 1),
                        ),
                        "uid": {".validate": "newData.isString()"},
                        "nombre": {".validate": "newData.isString()"},
                        "accion": {".validate": "newData.isString()"},
                        "articuloId": {".validate": "newData.isString()"},
                        "articulo": {".validate": "newData.isString()"},
                        "ts": {".validate": "newData.isNumber()"},
                        "$otro": {".validate": False},
                    },
                },
                # Quién tiene la lista abierta ahora (se borra solo al desconectarse).
                "presencia": {
                    "$uid": {
                        ".write": y(MIEMBRO_ACTIVO, "auth.uid === $uid"),
                        ".validate": "!newData.exists() || (newData.hasChildren(['nombre', 'visto']) && " + cadena("nombre", 120) + ")",
                        "nombre": {".validate": "newData.isString()"},
                        "foto": {".validate": "newData.isString() && newData.val().length <= 2000"},
                        "visto": {".validate": "newData.isNumber()"},
                        "$otro": {".validate": False},
                    },
                },
                "catalogo": {".write": MIEMBRO_ACTIVO},
                "plantillas": {".write": MIEMBRO_ACTIVO},
            },
        },
        "invitaciones": {
            "$codigo": {
                ".read": "auth != null",
                ".write": y("auth != null", ACTIVO, o(
                    # Crear: dueño o editor de la lista; caduca en 7 días como máximo.
                    y("!data.exists()", "newData.child('creadaPor').val() === auth.uid",
                      "(" + rol_en_lista("newData.child('listaId').val()") + " === 'dueno' || " + rol_en_lista("newData.child('listaId').val()") + " === 'editor')",
                      "newData.child('expira').val() > now", f"newData.child('expira').val() <= now + {SIETE_DIAS_MS + 60000}",
                      "!newData.child('usadaPor').exists()"),
                    # Usarla (una vez): solo se agrega usadaPor = yo; lo demás no cambia.
                    y("data.exists()", "newData.exists()", "!data.child('usadaPor').exists()",
                      "newData.child('usadaPor').val() === auth.uid", "data.child('expira').val() > now",
                      "newData.child('listaId').val() === data.child('listaId').val()",
                      "newData.child('listaNombre').val() === data.child('listaNombre').val()",
                      "newData.child('creadaPor').val() === data.child('creadaPor').val()",
                      "newData.child('creadaPorNombre').val() === data.child('creadaPorNombre').val()",
                      "newData.child('creada').val() === data.child('creada').val()",
                      "newData.child('expira').val() === data.child('expira').val()"),
                    # Borrarla: quien la creó o el dueño de la lista.
                    "data.exists() && !newData.exists() && (data.child('creadaPor').val() === auth.uid || " + rol_en_lista("data.child('listaId').val()") + " === 'dueno')",
                )),
                ".validate": y(
                    "$codigo.length >= 22 && $codigo.length <= 64",
                    "newData.hasChildren(['listaId', 'listaNombre', 'creadaPor', 'creadaPorNombre', 'creada', 'expira'])",
                    cadena("listaId", 64, 1), cadena("listaNombre", 80, 1), cadena("creadaPorNombre", 120),
                    "newData.child('creada').isNumber() && newData.child('expira').isNumber()",
                ),
                "listaId": {".validate": "newData.isString()"},
                "listaNombre": {".validate": "newData.isString()"},
                "creadaPor": {".validate": "newData.isString()"},
                "creadaPorNombre": {".validate": "newData.isString()"},
                "creada": {".validate": "newData.isNumber()"},
                "expira": {".validate": "newData.isNumber()"},
                "usadaPor": {".validate": "newData.isString() && newData.val().length <= 128"},
                "$otro": {".validate": False},
            },
        },
    }
}

destino = RAIZ / "database.rules.json"
destino.write_text(json.dumps(reglas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("escrito", destino.relative_to(RAIZ), "(", len(destino.read_text()), "bytes )")
~~~~

### `storage.rules` (OPCIONAL: solo si la lógica sube archivos)
Las reglas de Storage no pueden consultar Realtime Database; documenta ese límite en `SEGURIDAD.md`.

~~~~plaintext
// Reglas de Firebase Storage (fotos de los artículos). Se publican con el workflow
// (deploy --only storage) una vez que Storage está activado en la consola de Firebase.
//
// LÍMITE CONOCIDO: las reglas de Storage no pueden consultar Realtime Database, así que no
// se puede exigir "ser miembro de esa lista". Se exige sesión, que el archivo lo suba su dueño
// (el nombre empieza con su uid), que sea una imagen y que pese menos de 2 MB. Leer una foto
// requiere sesión (además de conocer su URL, que lleva un token largo e impredecible).
// Ver SEGURIDAD.md.
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /listas/{listaId}/fotos/{archivo} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && archivo.matches(request.auth.uid + '-.*\\.jpg')
        && request.resource.contentType == 'image/jpeg'
        && request.resource.size < 2 * 1024 * 1024;
      // Solo quien la subió la borra (el cliente borra lo que subió y descartó).
      allow delete: if request.auth != null && archivo.matches(request.auth.uid + '-.*');
    }
  }
}
~~~~

### `.github/workflows/firebase-hosting-merge.yml`
El paso de Storage está en `continue-on-error`: si no usas Storage, bórralo. Aunque falle sin avisar, **lee el log** de cada corrida: "success" no prueba que las reglas se publicaron.

~~~~yaml
name: Deploy a Firebase Hosting en push a main

on:
  push:
    branches: [main]

jobs:
  despliegue:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Publicar reglas de Realtime Database
        uses: w9jds/firebase-action@master
        with:
          args: deploy --only database
        env:
          GCP_SA_KEY: ${{ secrets.<<CAMBIAR: nombre del secreto, p. ej. FIREBASE_SERVICE_ACCOUNT_MIAPP>> }}
          PROJECT_ID: <<CAMBIAR: id del proyecto>>

      # Las reglas de Storage solo se pueden publicar cuando Storage ya está activado en la consola
      # de Firebase; mientras no, este paso falla y NO debe detener el deploy del sitio.
      - name: Publicar reglas de Storage
        continue-on-error: true
        uses: w9jds/firebase-action@master
        with:
          args: deploy --only storage
        env:
          GCP_SA_KEY: ${{ secrets.<<CAMBIAR: nombre del secreto, p. ej. FIREBASE_SERVICE_ACCOUNT_MIAPP>> }}
          PROJECT_ID: <<CAMBIAR: id del proyecto>>

      - name: Deploy a Firebase Hosting
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: "${{ secrets.GITHUB_TOKEN }}"
          firebaseServiceAccount: "${{ secrets.<<CAMBIAR: nombre del secreto, p. ej. FIREBASE_SERVICE_ACCOUNT_MIAPP>> }}"
          channelId: live
          projectId: <<CAMBIAR: id del proyecto>>
~~~~

### `manifest.json`
`background_color` y `theme_color` son los tokens `--color-fondo` y `--color-primario` en claro; si cambias la paleta, cámbialos también aquí y en el `<meta name="theme-color">`.

~~~~json
{
  "name": "<<CAMBIAR: nombre visible>>",
  "short_name": "<<CAMBIAR: nombre corto>>",
  "description": "<<CAMBIAR: una frase>>",
  "start_url": "/index.html",
  "scope": "/",
  "display": "standalone",
  "background_color": "#F3F5F0",
  "theme_color": "#17803D",
  "lang": "es-MX",
  "icons": [
    {
      "src": "icons/icon-16.png",
      "sizes": "16x16",
      "type": "image/png"
    },
    {
      "src": "icons/icon-32.png",
      "sizes": "32x32",
      "type": "image/png"
    },
    {
      "src": "icons/icon-48.png",
      "sizes": "48x48",
      "type": "image/png"
    },
    {
      "src": "icons/icon-180.png",
      "sizes": "180x180",
      "type": "image/png"
    },
    {
      "src": "icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    }
  ]
}
~~~~

### `index.html`
Plantilla de TODAS las páginas: mismo `<head>`, mismas fuentes, mismo orden de carga (§3.2). Sin scripts ni estilos inline. Quita `js/roles.js` si no hay roles. Una pantalla con Storage agrega `firebase-storage-compat.js` solo en su HTML.

~~~~html
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title><<CAMBIAR: nombre visible>></title>
<meta name="theme-color" content="#17803D">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="icon" href="icons/icon-32.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/estilos.css?v=1">
<script src="js/tema.js"></script>
</head>
<body>
<div id="app"></div>
<script src="js/arranque.js?v=1"></script>

<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js"></script>
<script src="js/firebase-config.js?v=1"></script>
<script src="js/db.js?v=1"></script>
<script src="js/auth.js?v=1"></script>
<script src="js/roles.js?v=1"></script>
<script src="js/iconos.js?v=1"></script>
<script src="js/render-utils.js?v=1"></script>
<!-- <<CAMBIAR: aquí van catálogos, lógica pura y vistas de la app (antes de app-version.js) -->
<script src="js/app-version.js?v=1"></script>
<script src="js/version.js?v=1"></script>
<script src="js/pagina-inicio.js?v=1"></script>
</body>
</html>
~~~~

### `js/pagina-inicio.js`
Arranque de `index.html` (login con Google o la vista principal). Se conserva el patrón: `requerirSesion` → limpiar la vista anterior, los toasts y las ranuras de la barra → montar. Nótese `var boton = ev.currentTarget` ANTES del `catch` asíncrono (si no, `currentTarget` es `null`).

~~~~javascript
// Arranque de index.html: pantalla de bienvenida (sin sesión) o la vista principal (con sesión).
// Vive en un archivo aparte (y no inline en el HTML) porque la CSP de firebase.json no
// permite scripts inline.
(function () {
  var app = document.getElementById("app");
  var limpiarVistaActual = null;

  function mostrarBienvenida() {
    app.innerHTML =
      '<div class="pantalla-bienvenida">' +
      '<span class="baldosa" aria-hidden="true">' + icono("shopping-cart", 32) + "</span>" +
      "<h1><<CAMBIAR: nombre visible>></h1>" +
      '<p class="texto-suave"><<CAMBIAR: una frase>></p>' +
      '<button type="button" class="btn-google" id="boton-google">' +
      '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.6-6.6C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.7 6c1.8-5.4 6.9-9.7 13.7-9.7z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.7c4.3-4 6.9-9.9 6.9-17.4z"/><path fill="#FBBC05" d="M10.3 19.2A14.5 14.5 0 0 0 9.5 24c0 1.7.3 3.3.8 4.8l-7.7 6A24 24 0 0 1 0 24c0-3.9.9-7.6 2.6-10.8z"/><path fill="#34A853" d="M24 48c6.2 0 11.6-2 15.3-5.6l-7.4-5.7c-2 1.4-4.7 2.2-7.9 2.2-6.8 0-12-4.3-13.7-9.7l-7.7 6C6.5 42.6 14.6 48 24 48z"/></svg>' +
      "<span>Continuar con Google</span>" +
      "</button>" +
      "</div>";
    document.getElementById("boton-google").addEventListener("click", function (ev) {
      var boton = ev.currentTarget; // currentTarget es null fuera del despacho síncrono
      boton.disabled = true;        // del evento: hay que guardarlo antes del await/catch.
      iniciarSesionConGoogle().catch(function (error) {
        console.error("Error de login:", error);
        mostrarToast("No se pudo iniciar sesión. Intenta de nuevo.");
        boton.disabled = false;
      });
    });
  }

  function mostrarApp(usuario) {
    // <<CAMBIAR: aquí se monta la vista principal de la app (cuando llegue la lógica), p. ej.
    // limpiarVistaActual = montarVistaX(contenedorVista, usuario); y se vacían sus ranuras de la barra al salir>>
    app.innerHTML = '<div class="contenedor"><div class="tarjeta tarjeta-vacia">' +
      '<span class="circulo-vacio" aria-hidden="true">' + icono("circle-check", 26) + "</span>" +
      '<p class="titulo-vacio">Sesión iniciada</p><p>La pantalla principal se construye con la lógica de la app.</p></div></div>';
    montarMenuCuenta(usuario);
  }

  requerirSesion(function (usuario) {
    if (limpiarVistaActual) {
      limpiarVistaActual();
      limpiarVistaActual = null;
    }
    document.querySelectorAll(".contenedor-toasts").forEach(function (el) {
      el.remove();
    });
    vaciarRanura("ayuda");
    vaciarRanura("principal");
    montarMenuCuenta(null);
    if (usuario) mostrarApp(usuario);
    else mostrarBienvenida();
  });
})();
~~~~

### `css/estilos.css` (base común)
Solo la parte común: tokens claro/oscuro, reseteo, botones, barra inferior flotante, tarjetas, formularios, modal, toast, login, estado vacío, píldora de rol y utilidades. Los estilos propios de cada pantalla de la app se agregan después, SIN hex fuera de `:root`, y cada pareja de color nueva entra a `pruebas/contraste.js`.

~~~~css
/* <<CAMBIAR: app>> — dirección visual "Mercado fresco" (Fase 2.1).
   Reglas: todo color de marca en hex vive SOLO en los bloques de tokens (:root y
   :root[data-modo="oscuro"]); el resto del archivo usa var(). Cada pareja texto/fondo nueva
   se agrega a pruebas/contraste.js y se verifica (≥ 4.5:1 texto, ≥ 3:1 íconos/texto grande).
   Nada de style="" inline: la CSP lo bloquea (ver AGENTS.md §2). */

/* ===== Tokens ===== */
:root {
  --color-fondo: #F3F5F0;
  --color-superficie: #FFFFFF;
  --color-texto: #15211A;
  --color-texto-suave: #56655B;
  --color-primario: #17803D;
  --color-primario-oscuro: #0F5C2B;      /* acciones de texto, pestaña activa */
  --color-texto-sobre-primario: #FFFFFF;
  --color-tinte-primario: #E4F2E7;       /* estados activos */
  --color-borde: #E3E8E1;
  --color-segmento: #E8ECE6;             /* riel del selector de vista */
  --color-segmento-activo: #FFFFFF;      /* opción elegida del selector */
  --color-peligro: #B42318;
  --color-texto-sobre-peligro: #FFFFFF;
  --color-toast-fondo: #15211A;
  --color-toast-texto: #FFFFFF;
  --color-toast-accion: #86E0A6;
  --color-velo-modal: rgba(21, 33, 26, 0.45);
  /* Botón "Continuar con Google": colores de la guía de marca de Google, iguales en ambos modos. */
  --google-fondo: #FFFFFF;
  --google-texto: #1F1F1F;
  --color-barra: rgba(255, 255, 255, 0.86);
  --borde-barra: rgba(255, 255, 255, 0.9);
  --sombra: 0 1px 2px rgba(21, 33, 26, 0.06);
  --sombra-elevada: 0 10px 30px rgba(21, 33, 26, 0.16);
  --sombra-segmento: 0 1px 3px rgba(21, 33, 26, 0.12);
  --sombra-barra: 0 8px 28px rgba(21, 33, 26, 0.18), 0 1px 3px rgba(21, 33, 26, 0.10);


  --radio: 20px;
  --radio-chico: 14px;
  --radio-segmento: 12px;
  --espacio: 12px;
  --fuente-titulos: "Bricolage Grotesque", "Figtree", system-ui, sans-serif;
  --fuente-texto: "Figtree", system-ui, sans-serif;
  --alto-barra: 60px;
}

:root[data-modo="oscuro"] {
  --color-fondo: #121815;
  --color-superficie: #1B231E;
  --color-texto: #E8EFE9;
  --color-texto-suave: #9DB0A3;
  --color-primario: #3DBE6E;
  --color-primario-oscuro: #7FD9A0;
  --color-texto-sobre-primario: #15211A;
  --color-tinte-primario: #1D3B29;
  --color-borde: #2A352E;
  --color-segmento: #222C26;
  --color-segmento-activo: #34443B;
  --color-peligro: #F1907C;
  --color-texto-sobre-peligro: #15211A;
  --color-toast-fondo: #E8EFE9;
  --color-toast-texto: #121815;
  --color-toast-accion: #0F5C2B;
  --color-velo-modal: rgba(0, 0, 0, 0.6);
  --color-barra: rgba(27, 35, 30, 0.86);
  --borde-barra: rgba(232, 239, 233, 0.1);
  --sombra: 0 1px 2px rgba(0, 0, 0, 0.3);
  --sombra-elevada: 0 10px 30px rgba(0, 0, 0, 0.5);
  --sombra-segmento: 0 1px 3px rgba(0, 0, 0, 0.4);
  --sombra-barra: 0 8px 28px rgba(0, 0, 0, 0.45), 0 1px 3px rgba(0, 0, 0, 0.30);

}


/* ===== Reseteo base ===== */
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
body {
  background: var(--color-fondo);
  color: var(--color-texto);
  font-family: var(--fuente-texto);
  font-size: 16px;
  line-height: 1.45;
  min-height: 100vh;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 {
  font-family: var(--fuente-titulos);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
  margin: 0 0 8px;
}
h1 { font-size: 36px; }
h3 { font-size: 22px; font-weight: 700; }
a { color: var(--color-primario-oscuro); }
button { font-family: inherit; }
input, select, textarea {
  font-family: inherit;
  font-size: 16px; /* evita el zoom automático de iOS */
}

.contenedor {
  max-width: 640px;
  margin: 0 auto;
  padding: var(--espacio);
  padding-left: calc(var(--espacio) + env(safe-area-inset-left));
  padding-right: calc(var(--espacio) + env(safe-area-inset-right));
  padding-bottom: calc(var(--alto-barra) + 40px + env(safe-area-inset-bottom));
  padding-top: calc(var(--espacio) + env(safe-area-inset-top));
}
.subtitulo { margin: -2px 0 var(--espacio); color: var(--color-texto-suave); }
.saludo { margin: 8px 0 0; color: var(--color-texto-suave); font-weight: 500; }

/* ===== Botones ===== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: var(--radio-chico);
  border: none;
  background: var(--color-primario);
  color: var(--color-texto-sobre-primario);
  font-size: 16px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  min-height: 44px;
}
.btn:hover { background: var(--color-primario-oscuro); }
:root[data-modo="oscuro"] .btn:hover { background: var(--color-primario); filter: brightness(1.08); }
.btn:focus-visible, button:focus-visible, a:focus-visible, input:focus-visible,
select:focus-visible, textarea:focus-visible {
  outline: 2px solid var(--color-primario-oscuro);
  outline-offset: 2px;
}
.btn-secundario {
  background: var(--color-superficie);
  color: var(--color-texto);
  border: 1.5px solid var(--color-borde);
}
.btn-secundario:hover { background: var(--color-fondo); }
.btn-peligro { background: var(--color-peligro); color: var(--color-texto-sobre-peligro); }
.btn-peligro:hover { background: var(--color-peligro); filter: brightness(0.92); }
.btn-texto {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: none;
  color: var(--color-primario-oscuro);
  font-weight: 600;
  padding: 10px 8px;
  min-height: 44px;
  cursor: pointer;
}
.btn-ancho-completo { width: 100%; }

.btn-accion-icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--color-texto-suave);
  cursor: pointer;
}
.btn-accion-icono:hover { background: var(--color-tinte-primario); color: var(--color-texto); }

/* ===== Barra inferior flotante (estilo Instagram / iOS) ===== */
/* Envoltura a todo lo ancho que no captura toques; solo la barra y el "+" sí. */
.envoltura-barra {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(12px + env(safe-area-inset-bottom));
  padding: 0 calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  z-index: 40;
  pointer-events: none;
}
.barra-flotante, .btn-accion-principal { pointer-events: auto; }
.barra-flotante {
  display: flex;
  align-items: center;
  min-width: 0;
  height: var(--alto-barra);
  padding: 0 6px;
  border-radius: 999px;
  background: var(--color-barra);
  border: 1px solid var(--borde-barra);
  box-shadow: var(--sombra-barra);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
}
.ranura-barra { display: flex; align-items: center; }
.ranura-barra:empty { display: none; }
/* Separador fino entre las pestañas de la pantalla y los controles globales. */
.barra-flotante [data-ranura="pestanas"]:not(:empty) {
  padding-right: 4px;
  margin-right: 4px;
  border-right: 1px solid var(--color-borde);
}
.item-barra {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 42px;
  height: 44px;
  padding: 0 4px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--color-texto-suave);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
}
.item-barra:hover { color: var(--color-texto); }
.item-barra:active { transform: scale(0.92); }
.item-barra.activo {
  background: var(--color-tinte-primario);
  color: var(--color-primario-oscuro);
  padding: 0 12px;
}
.item-barra[aria-disabled="true"] { opacity: 0.45; cursor: default; }
.pestanas-vista { display: flex; align-items: center; gap: 2px; }
.item-barra:not(.activo) .etiqueta-barra { display: none; }
.contador-barra {
  min-width: 20px;
  padding: 0 6px;
  line-height: 20px;
  background: var(--color-primario);
  color: var(--color-texto-sobre-primario);
}
.item-estado { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.punto-estado {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primario);
}
.punto-estado-sin-conexion { background: var(--color-peligro); }
.btn-accion-principal {
  flex: none;
  width: var(--alto-barra);
  height: var(--alto-barra);
  border-radius: 50%;
  border: none;
  background: var(--color-primario);
  color: var(--color-texto-sobre-primario);
  box-shadow: var(--sombra-barra);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.1s ease, background-color 0.15s ease;
}
.btn-accion-principal:hover { background: var(--color-primario-oscuro); }
:root[data-modo="oscuro"] .btn-accion-principal:hover { background: var(--color-primario); filter: brightness(1.08); }
.btn-accion-principal:active { transform: scale(0.92); }
/* La etiqueta de la pestaña activa no cabe junto a los 7 controles en pantallas de menos
   de 375 px (iPhone SE): ahí la pestaña activa queda solo con ícono (y su aria-label). */
@media (max-width: 374px) {
  .etiqueta-barra { display: none; }
  .item-barra { min-width: 40px; padding: 0 3px; }
  .item-barra.activo { padding: 0 8px; }
  .barra-flotante { padding: 0 4px; }
}

/* ===== Tarjetas ===== */
.tarjeta {
  background: var(--color-superficie);
  border-radius: var(--radio);
  padding: 14px;
  margin-bottom: var(--espacio);
  box-shadow: var(--sombra);
}
/* Baldosa de ícono (44–48 px en tarjetas; 30 px en encabezados de sección). */
.baldosa {
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: var(--radio-chico);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-tinte-primario);
  color: var(--color-primario-oscuro);
}

/* ===== Formularios ===== */
.campo { margin-bottom: var(--espacio); }
.campo label { display: block; font-weight: 600; margin-bottom: 4px; }
.campo input, .campo select, .campo textarea {
  width: 100%;
  min-height: 46px;
  padding: 10px 12px;
  border-radius: var(--radio-chico);
  border: 1.5px solid var(--color-borde);
  background: var(--color-superficie);
  color: var(--color-texto);
}
.campo textarea { resize: vertical; line-height: 1.4; }
.fila-botones { display: flex; gap: 8px; justify-content: flex-end; align-items: center; margin-top: var(--espacio); }

/* ===== Modal ===== */
.fondo-modal {
  position: fixed;
  inset: 0;
  background: var(--color-velo-modal);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 100;
  animation: aparecerFondo 0.15s ease-out;
}
@keyframes aparecerFondo { from { opacity: 0; } to { opacity: 1; } }
.caja-modal {
  background: var(--color-fondo);
  border-radius: 22px 22px 0 0;
  padding: 18px 16px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: var(--sombra-elevada);
  animation: subirModal 0.2s ease-out;
}
@keyframes subirModal { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@media (min-width: 640px) {
  .fondo-modal { align-items: center; }
  .caja-modal { border-radius: 22px; }
}

/* ===== Toast ===== */
.contenedor-toasts {
  position: fixed;
  bottom: calc(var(--alto-barra) + 24px + env(safe-area-inset-bottom));
  left: 0;
  right: 0;
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  /* Debajo del modal (100) y encima de la barra (40): un aviso de una acción anterior no
     debe tapar el formulario que se está llenando. */
  z-index: 90;
  pointer-events: none;
}
.toast {
  background: var(--color-toast-fondo);
  color: var(--color-toast-texto);
  padding: 8px 8px 8px 16px;
  min-height: 44px;
  border-radius: var(--radio-chico);
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: var(--sombra-elevada);
  font-weight: 500;
  pointer-events: auto;
  animation: aparecerToast 0.2s ease-out;
}
@keyframes aparecerToast { from { transform: translateY(8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.toast button {
  background: transparent;
  border: none;
  color: var(--color-toast-accion);
  font-weight: 700;
  min-height: 36px;
  padding: 0 8px;
  cursor: pointer;
}

/* ===== Pantalla de bienvenida / login ===== */
.pantalla-bienvenida {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--espacio);
  gap: var(--espacio);
}
.pantalla-bienvenida h1 { font-size: 38px; }
.pantalla-bienvenida .baldosa { width: 64px; height: 64px; border-radius: 20px; }
.btn-google {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px;
  border-radius: 999px;
  border: 1.5px solid var(--color-borde);
  background: var(--google-fondo);
  color: var(--google-texto);
  font-weight: 600;
  cursor: pointer;
  min-height: 48px;
}
.btn-google:hover { box-shadow: var(--sombra-elevada); }

.foto-cuenta { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; display: block; }
.foto-cuenta-grande { width: 56px; height: 56px; }
.cabecera-cuenta { display: flex; align-items: center; gap: var(--espacio); }
.cabecera-cuenta h3, .cabecera-cuenta p { margin: 0; overflow-wrap: anywhere; }
.etiqueta-seccion { margin: 18px 0 6px; font-weight: 700; font-size: 14px; }
.selector-tema { margin-bottom: 0; }

/* Estado vacío en tarjeta, con ícono en círculo de tinte primario. */
.tarjeta-vacia {
  text-align: center;
  padding: 28px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.tarjeta-vacia p { margin: 0; color: var(--color-texto-suave); }
.tarjeta-vacia .titulo-vacio { color: var(--color-texto); font-weight: 700; font-size: 17px; }
.circulo-vacio {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--color-tinte-primario);
  color: var(--color-primario-oscuro);
  display: flex;
  align-items: center;
  justify-content: center;
}


.pildora-rol {
  display: inline-block;
  margin: 4px 0 0;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--color-segmento);
  color: var(--color-texto);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  align-self: flex-start; /* en columnas flex no se estira a todo lo ancho */
}
.pildora-rol-admin { background: var(--color-tinte-primario); color: var(--color-primario-oscuro); }

/* ===== Utilidades ===== */
.texto-suave { color: var(--color-texto-suave); }
.oculto { display: none !important; }
.vacio { text-align: center; color: var(--color-texto-suave); padding: 32px var(--espacio); }
.texto-ayuda p { margin: 0 0 10px; }

/* Reemplazan style="" inline (bloqueado por la CSP: style-src sin 'unsafe-inline'). */
.enlace-con-icono { display: inline-flex; align-items: center; gap: 4px; }
.enlace-regreso { font-weight: 600; text-decoration: none; padding-left: 0; }


/* Pantalla de fallo de arranque (js/arranque.js) */
.diagnostico-arranque {
  margin: 8px 0;
  padding: 10px 12px;
  max-width: 100%;
  overflow-x: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  text-align: left;
  background: var(--color-fondo);
  border-radius: 12px;
  color: var(--color-texto);
  font-size: 12px;
}
~~~~

# ANEXO B — Plantillas de pruebas (código real del proyecto de referencia)

### `pruebas/e2e/servidor.py`
Sirve el repo con las cabeceras de `firebase.json` aplicadas por ruta. Uso: `python3 pruebas/e2e/servidor.py [puerto]` (8767 por defecto).

~~~~python
# Sirve el repo con las mismas cabeceras que firebase.json, aplicadas POR RUTA como Firebase
# Hosting ("/", "**/*.@(html)", "**/*.@(json)", "**"), para que las pruebas detecten lo que
# solo falla en producción (CSP: scripts/estilos inline, etc.).
# Uso: python3 pruebas/e2e/servidor.py [puerto]   (por defecto 8767)
import http.server, json, os, re, sys
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8767
REGLAS = json.load(open(os.path.join(RAIZ, "firebase.json")))["hosting"]["headers"]


def coincide(fuente, ruta):
    if fuente == "**":
        return True
    if fuente == "/":
        return ruta == "/"
    m = re.fullmatch(r"\*\*/\*\.@\(([\w|]+)\)", fuente)
    if m:
        return any(ruta.endswith("." + ext) for ext in m.group(1).split("|"))
    raise SystemExit("Patrón de firebase.json no soportado por este servidor: " + fuente)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RAIZ, **k)

    def end_headers(self):
        ruta = self.path.split("?")[0]
        puestas = set()
        for regla in REGLAS:
            if coincide(regla["source"], ruta):
                for h in regla["headers"]:
                    if h["key"] not in puestas:
                        self.send_header(h["key"], h["value"])
                        puestas.add(h["key"])
        if "Cache-Control" not in puestas:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(("127.0.0.1", PUERTO), H).serve_forever()
~~~~

### `pruebas/e2e/mock-firebase.js`
Reemplaza al SDK de Firebase en las pruebas del navegador: Auth con un usuario fijo (`window.__USUARIO_MOCK`) y una Realtime Database en memoria con `on/off/once/set/update/remove/push/transaction`, `update` multi-ruta desde la raíz, `ServerValue.TIMESTAMP`, `onDisconnect`, consultas `orderByChild().endAt().limitToLast()`, y Storage simulado. NO aplica las reglas. Amplíalo solo cuando la app use algo que no cubra.

~~~~javascript
// Mock en memoria del SDK compat de Firebase (Auth + Realtime Database) para las pruebas
// de Playwright: reemplaza a firebase-app-compat.js (los de auth/database se sirven vacíos).
// Implementa lo que usa la app: on/off/once/set/update/remove/push, update multi-ruta desde
// la raíz y ServerValue.TIMESTAMP. NO aplica database.rules.json (eso se prueba aparte con
// el emulador, en pruebas/reglas). window.__USUARIO_MOCK define la sesión; window.__mockBD
// expone la base y un contador de escrituras para verificar "una sola escritura".
(function () {
  // La base sobrevive a la navegación entre páginas (index.html → lista.html) guardándose en
  // sessionStorage, como si viviera en un servidor.
  var CLAVE = "__mockBD_arbol";
  var arbol = {};
  try {
    arbol = JSON.parse(sessionStorage.getItem(CLAVE) || "{}");
  } catch (e) {}
  function persistir() {
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(arbol));
    } catch (e) {}
  }
  var oyentes = [];
  var escrituras = [];
  var contadorPush = 0;
  var TIMESTAMP = { ".sv": "timestamp" };

  function partes(ruta) {
    return String(ruta || "").split("/").filter(Boolean);
  }
  function clonar(v) {
    return v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));
  }
  function leer(ruta) {
    var n = arbol;
    var p = partes(ruta);
    for (var i = 0; i < p.length; i++) {
      if (n === null || typeof n !== "object" || !(p[i] in n)) return null;
      n = n[p[i]];
    }
    return clonar(n);
  }
  function resolverServidor(v) {
    if (v && typeof v === "object") {
      if (v[".sv"] === "timestamp") return Date.now();
      var r = {};
      Object.keys(v).forEach(function (k) {
        var x = resolverServidor(v[k]);
        if (x !== null && x !== undefined) r[k] = x;
      });
      return Object.keys(r).length ? r : null;
    }
    return v === undefined ? null : v;
  }
  function escribir(ruta, valor) {
    var p = partes(ruta);
    valor = resolverServidor(clonar(valor));
    if (!p.length) {
      arbol = valor || {};
      return;
    }
    var n = arbol;
    for (var i = 0; i < p.length - 1; i++) {
      if (!n[p[i]] || typeof n[p[i]] !== "object") n[p[i]] = {};
      n = n[p[i]];
    }
    if (valor === null) delete n[p[p.length - 1]];
    else n[p[p.length - 1]] = valor;
    podar(arbol);
  }
  // Como en Firebase, un nodo que queda sin hijos deja de existir.
  function podar(n) {
    Object.keys(n).forEach(function (k) {
      if (n[k] && typeof n[k] === "object") {
        podar(n[k]);
        if (!Object.keys(n[k]).length) delete n[k];
      }
    });
  }
  function notificar() {
    persistir();
    // Como Firebase: un oyente "value" solo se llama si SU valor cambió (si no, p. ej. el de
    // .info/connected se dispararía con cada escritura y la presencia se re-anunciaría en ciclo).
    oyentes.slice().forEach(function (o) {
      setTimeout(function () {
        if (oyentes.indexOf(o) === -1) return;
        var snap = instantanea(o.ruta, o.filtro);
        var firma = JSON.stringify(snap.val());
        if (firma === o.ultimo) return;
        o.ultimo = firma;
        o.cb(snap);
      }, 0);
    });
  }
  // filtro: { hijo, hasta, ultimos } para orderByChild(hijo).endAt(hasta).limitToLast(ultimos).
  function filtrar(v, filtro) {
    if (!filtro || !v || typeof v !== "object") return v;
    var claves = Object.keys(v).filter(function (k) {
      var x = v[k] && v[k][filtro.hijo];
      return filtro.hasta === undefined || (typeof x === "number" && x <= filtro.hasta);
    });
    claves.sort(function (a, b) { return ((v[a] || {})[filtro.hijo] || 0) - ((v[b] || {})[filtro.hijo] || 0); });
    if (filtro.ultimos) claves = claves.slice(-filtro.ultimos);
    var r = {};
    claves.forEach(function (k) { r[k] = v[k]; });
    return claves.length ? r : null;
  }
  function instantanea(ruta, filtro) {
    // .info/connected: el mock siempre está "conectado".
    var v = ruta === ".info/connected" ? true : filtrar(leer(ruta), filtro);
    return { key: partes(ruta).pop() || null, val: function () { return clonar(v); }, exists: function () { return v !== null; } };
  }
  function unir(base, rel) {
    return partes(base).concat(partes(rel)).join("/");
  }
  // Llaves cronológicas como las de push(): ordenarlas como texto = orden de creación.
  function llavePush() {
    contadorPush++;
    return "-M" + Date.now().toString(36).padStart(9, "0") + String(contadorPush).padStart(6, "0");
  }

  // Consulta mínima: orderByChild(hijo) + endAt(valor) + limitToLast(n) (lo que usa la app).
  function consulta(ruta, filtro) {
    return {
      toString: function () { return "mock://" + ruta; },
      endAt: function (v) { return consulta(ruta, Object.assign({}, filtro, { hasta: v })); },
      limitToLast: function (n) { return consulta(ruta, Object.assign({}, filtro, { ultimos: n })); },
      on: function (ev, cb) {
        var o = { ruta: ruta, cb: cb, filtro: filtro };
        oyentes.push(o);
        setTimeout(function () {
          if (oyentes.indexOf(o) === -1) return;
          var snap = instantanea(ruta, filtro);
          o.ultimo = JSON.stringify(snap.val());
          cb(snap);
        }, 5);
        return cb;
      },
      off: function (ev, cb) {
        oyentes = oyentes.filter(function (o) { return !(o.ruta === ruta && (!cb || o.cb === cb)); });
      },
      once: function () { return Promise.resolve(instantanea(ruta, filtro)); }
    };
  }

  function ref(ruta) {
    ruta = partes(ruta).join("/");
    return {
      key: partes(ruta).pop() || null,
      toString: function () { return "mock://" + ruta; },
      child: function (r) { return ref(unir(ruta, r)); },
      push: function () { return ref(unir(ruta, llavePush())); },
      on: function (ev, cb) {
        var o = { ruta: ruta, cb: cb };
        oyentes.push(o);
        setTimeout(function () {
          if (oyentes.indexOf(o) === -1) return;
          var snap = instantanea(ruta);
          o.ultimo = JSON.stringify(snap.val());
          cb(snap);
        }, 5);
        return cb;
      },
      off: function (ev, cb) {
        oyentes = oyentes.filter(function (o) { return !(o.ruta === ruta && (!cb || o.cb === cb)); });
      },
      once: function () { return Promise.resolve(instantanea(ruta)); },
      orderByChild: function (hijo) { return consulta(ruta, { hijo: hijo }); },
      onDisconnect: function () {
        return {
          remove: function () { return Promise.resolve(); },
          set: function () { return Promise.resolve(); },
          cancel: function () { return Promise.resolve(); }
        };
      },
      // transaction(fn): fn(valorActual) → nuevo valor, o undefined para cancelar.
      transaction: function (fn) {
        var nuevo = fn(leer(ruta));
        if (nuevo === undefined) return Promise.resolve({ committed: false, snapshot: instantanea(ruta) });
        escrituras.push({ tipo: "transaction", ruta: ruta });
        escribir(ruta, nuevo);
        notificar();
        return Promise.resolve({ committed: true, snapshot: instantanea(ruta) });
      },
      set: function (v) {
        escrituras.push({ tipo: "set", ruta: ruta });
        escribir(ruta, v);
        notificar();
        return Promise.resolve();
      },
      update: function (cambios) {
        escrituras.push({ tipo: "update", ruta: ruta, rutas: Object.keys(cambios).length });
        Object.keys(cambios).forEach(function (k) { escribir(unir(ruta, k), cambios[k]); });
        notificar();
        return Promise.resolve();
      },
      remove: function () {
        escrituras.push({ tipo: "remove", ruta: ruta });
        escribir(ruta, null);
        notificar();
        return Promise.resolve();
      }
    };
  }

  var usuario = window.__USUARIO_MOCK || null;
  try {
    var otro = sessionStorage.getItem("__usuarioMock");
    if (otro) usuario = JSON.parse(otro);
  } catch (e) {}
  var oyentesAuth = [];
  var auth = {
    onAuthStateChanged: function (cb) { oyentesAuth.push(cb); setTimeout(function () { cb(usuario); }, 0); },
    getRedirectResult: function () { return Promise.resolve(null); },
    signOut: function () { usuario = null; oyentesAuth.forEach(function (cb) { cb(null); }); return Promise.resolve(); },
    signInWithPopup: function () { return Promise.reject(new Error("mock: sin login real")); },
    signInWithRedirect: function () { return Promise.reject(new Error("mock: sin login real")); }
  };
  var bd = { ref: function (r) { return ref(r || ""); } };

  window.__mockBD = {
    leer: leer,
    escrituras: escrituras,
    // Simula que OTRA persona escribe (multi-ruta), para probar avisos en vivo.
    escribirComoOtro: function (cambios) {
      Object.keys(cambios).forEach(function (k) { escribir(k, cambios[k]); });
      notificar();
    },
    sembrar: function (datos) { arbol = clonar(datos) || {}; notificar(); }
  };
  // firebase.database().INTERNAL.forceLongPolling() del SDK real (db.js lo usa en el modo compatible).
  bd.INTERNAL = { forceLongPolling: function () { window.__LP = true; } };
  window.firebase = {
    initializeApp: function () {},
    auth: Object.assign(function () { return auth; }, { GoogleAuthProvider: function () {} }),
    database: Object.assign(function () { return bd; }, { ServerValue: { TIMESTAMP: TIMESTAMP } }),
    // Storage simulado: guarda lo subido en window.__mockStorage y devuelve una URL data: de
    // la propia imagen (la CSP del servidor de pruebas permite data:).
    storage: function () {
      return {
        ref: function (ruta) {
          return {
            put: function (blob, meta) {
              return new Promise(function (ok, mal) {
                if (window.__mockStorageFalla) return mal({ code: "storage/unauthorized" });
                var lector = new FileReader();
                lector.onload = function () {
                  window.__mockStorage = window.__mockStorage || {};
                  window.__mockStorage[ruta] = { tipo: (meta || {}).contentType, bytes: blob.size, url: lector.result };
                  ok({});
                };
                lector.readAsDataURL(blob);
              });
            },
            getDownloadURL: function () { return Promise.resolve(window.__mockStorage[ruta].url); },
            delete: function () { delete (window.__mockStorage || {})[ruta]; return Promise.resolve(); }
          };
        }
      };
    }
  };
})();
~~~~

### `pruebas/contraste.js`
Lee los tokens del CSS (no hay copia de colores), verifica WCAG ≥ 4.5:1 texto / ≥ 3:1 íconos en claro y oscuro, escribe `pruebas/contraste-resultados.md` y falla si hay un hex fuera de los tokens. La lista `PAREJAS` es la del proyecto de referencia: conserva las parejas de tokens genéricas, reescribe las descripciones de uso y AGREGA una pareja por cada combinación texto/fondo nueva de tu CSS.

~~~~javascript
// Contraste WCAG 2.x de los tokens de css/estilos.css, en modo claro y oscuro.
// Uso: node pruebas/contraste.js   → imprime la tabla, escribe pruebas/contraste-resultados.md
// y termina con código 1 si alguna pareja no cumple su umbral.
// Lee los valores directamente del CSS (no hay copia de los colores aquí), así que cambiar un
// token y no correr este script deja la tabla desactualizada: correrlo en cada cambio visual.
// También falla si aparece un color hex fuera de los bloques de tokens.
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(RAIZ, "css", "estilos.css"), "utf8");

// ===== Lectura de tokens =====
function bloque(selector) {
  const i = css.indexOf(selector + " {");
  if (i === -1) throw new Error("No se encontró el bloque " + selector);
  const ini = css.indexOf("{", i) + 1;
  const fin = css.indexOf("\n}", ini);
  return { texto: css.slice(ini, fin), ini, fin };
}
function tokensDe(texto) {
  const t = {};
  for (const m of texto.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/--([\w-]+):\s*([^;]+);/g)) t[m[1]] = m[2].trim();
  return t;
}
const bClaro = bloque(":root");
const bOscuro = bloque(':root[data-modo="oscuro"]');
const claro = tokensDe(bClaro.texto);
const oscuro = Object.assign({}, claro, tokensDe(bOscuro.texto)); // oscuro hereda lo no redefinido

// ===== Color =====
function parsear(valor, tokens, prof = 0) {
  if (prof > 10) throw new Error("var() circular: " + valor);
  valor = valor.trim();
  const v = /^var\(--([\w-]+)\)$/.exec(valor);
  if (v) {
    if (!(v[1] in tokens)) throw new Error("token inexistente: --" + v[1]);
    return parsear(tokens[v[1]], tokens, prof + 1);
  }
  let m = /^#([0-9a-f]{6})$/i.exec(valor);
  if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  m = /^#([0-9a-f]{3})$/i.exec(valor);
  if (m) return parsear("#" + m[1].split("").map((c) => c + c).join(""), tokens);
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(valor);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  throw new Error("color no reconocido: " + valor);
}
// Un color translúcido se evalúa compuesto sobre lo que tiene debajo.
function sobre(c, base) {
  if (c.a >= 1) return c;
  return { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 };
}
function luminancia(c) {
  const f = (x) => {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const hex = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();

// ===== Parejas a verificar =====
// [texto, fondo, umbral, uso, base opcional para el fondo translúcido]
const TEXTO = 4.5, UI = 3;
const PAREJAS = [
  ["color-texto", "color-fondo", TEXTO, "Texto sobre el fondo de página"],
  ["color-texto", "color-superficie", TEXTO, "Texto en tarjetas, chips y filas"],
  ["color-texto-suave", "color-fondo", TEXTO, "Subtítulos sobre el fondo"],
  ["color-texto-suave", "color-superficie", TEXTO, "Detalle de artículo y lo marcado (Toda la lista)"],
  ["color-texto-suave", "color-segmento", TEXTO, "Pestaña inactiva del selector de vista"],
  ["color-texto", "color-segmento-activo", TEXTO, "Opción elegida del selector (vista / apariencia)"],
  ["color-texto", "color-segmento", TEXTO, "Contador, <code> y botón (−) de cantidad sobre el riel gris"],
  ["color-texto-suave", "color-superficie", TEXTO, "Unidad del contador de cantidad (pza, kg…) en la fila"],
  ["color-texto-suave", "color-fondo", TEXTO, "'$' y placeholder del campo de precio (fondo del campo)"],
  ["color-primario-oscuro", "color-tinte-primario", TEXTO, "Chip 'Solo sin precio' activo"],
  ["color-primario", "color-fondo", UI, "Borde de campo guardado (componente)"],
  ["color-peligro", "color-fondo", UI, "Borde de precio inválido (componente)"],
  ["color-primario-oscuro", "color-tinte-primario", TEXTO, "Iniciales del avatar, píldora 'Dueño'/'Administrador', usuario pendiente"],
  ["color-texto", "color-tinte-primario", TEXTO, "Texto de la tarjeta 'Invita a alguien' y fila de usuario pendiente"],
  ["color-texto-suave", "color-tinte-primario", TEXTO, "Correo en la fila de un usuario pendiente (sobre tinte)"],
  ["color-primario-oscuro", "color-superficie", TEXTO, "'por Ana' en el renglón del artículo"],
  ["color-primario-oscuro", "color-fondo", TEXTO, "Enlaces y acciones de texto sobre el fondo"],
  ["color-primario-oscuro", "color-superficie", TEXTO, "Acciones de texto en tarjetas"],
  ["color-primario-oscuro", "color-tinte-primario", TEXTO, "Pestaña activa de la barra / ícono del estado vacío"],
  ["color-texto-sobre-primario", "color-primario", TEXTO, "Botón primario, tarjeta de resumen, contador verde"],
  ["color-texto-sobre-peligro", "color-peligro", TEXTO, "Botón 'Cerrar sesión'"],
  ["color-peligro", "color-fondo", TEXTO, "Mensaje de error del formulario (fondo del modal)"],
  ["color-peligro", "color-superficie", UI, "Ícono de eliminar y punto 'Sin conexión'"],
  ["color-toast-texto", "color-toast-fondo", TEXTO, "Texto del toast"],
  ["color-toast-accion", "color-toast-fondo", TEXTO, "Acción 'Deshacer' del toast"],
  ["google-texto", "google-fondo", TEXTO, "Botón 'Continuar con Google'"],
  ["color-texto-suave", "color-barra", TEXTO, "Íconos y 'vN' de la barra (sobre fondo de página)", "color-fondo"],
  ["color-texto-suave", "color-barra", TEXTO, "Íconos y 'vN' de la barra (sobre texto oscuro debajo, peor caso)", "color-texto"],
  ["color-primario-oscuro", "color-tinte-primario", TEXTO, "Etiqueta de la pestaña activa (tinte opaco sobre la barra)"],
  ["color-primario", "color-superficie", UI, "Casilla marcada, borde del campo con foco (componente)"],
  ["color-primario", "color-fondo", UI, "Botón primario / tarjeta de resumen contra el fondo de página"],
  ["color-primario", "color-barra", UI, "Punto 'En línea' en la barra", "color-fondo"],
  ["color-texto-suave", "color-superficie", UI, "Borde de la casilla sin marcar (componente)"],
  ["color-primario-oscuro", "color-superficie", UI, "Anillo de foco (componente)"],
];
const PASILLOS = [...css.matchAll(/--pasillo-([\w]+)-tinte:/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i);
for (const p of PASILLOS) {
  // ≥ 4.5 y no 3: la tinta también se usa para el NÚMERO de pendientes del índice (texto).
  PAREJAS.push(["pasillo-" + p + "-tinta", "pasillo-" + p + "-tinte", TEXTO, "Pasillo " + p + ": ícono y número sobre su tinte"]);
}

// ===== Cálculo =====
const filas = [];
let fallas = 0;
for (const [modoNombre, tokens] of [["claro", claro], ["oscuro", oscuro]]) {
  for (const [fg, bg, umbral, uso, base] of PAREJAS) {
    const cBase = base ? parsear("var(--" + base + ")", tokens) : null;
    const cBg = cBase ? sobre(parsear("var(--" + bg + ")", tokens), cBase) : parsear("var(--" + bg + ")", tokens);
    const cFg = sobre(parsear("var(--" + fg + ")", tokens), cBg);
    const r = contraste(cFg, cBg);
    const ok = r >= umbral;
    if (!ok) fallas++;
    filas.push({ modo: modoNombre, fg, bg: bg + (base ? " sobre " + base : ""), hexFg: hex(cFg), hexBg: hex(cBg), r, umbral, ok, uso });
  }
}

// ===== Hex fuera de los bloques de tokens =====
const fueraDeTokens = [];
const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
for (const m of sinComentarios.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
  const dentro = (m.index > bClaro.ini && m.index < bClaro.fin) || (m.index > bOscuro.ini && m.index < bOscuro.fin);
  if (!dentro) fueraDeTokens.push(m[0] + " (línea " + css.slice(0, m.index).split("\n").length + ")");
}

// ===== Salida =====
const lineas = [
  "# Contraste de tokens (WCAG 2.x)",
  "",
  "Generado por `node pruebas/contraste.js` a partir de `css/estilos.css`. No editar a mano.",
  "Umbral: **4.5:1** texto normal, **3:1** íconos/componentes. Los fondos translúcidos se",
  "evalúan compuestos sobre la base indicada.",
  "",
  "| Modo | Texto | Fondo | Colores | Contraste | Umbral | Resultado | Uso |",
  "|---|---|---|---|---|---|---|---|",
  ...filas.map((f) => `| ${f.modo} | \`--${f.fg}\` | \`--${f.bg.replace(" sobre ", "` sobre `--")}\` | ${f.hexFg} / ${f.hexBg} | ${f.r.toFixed(2)}:1 | ${f.umbral}:1 | ${f.ok ? "OK" : "**FALLA**"} | ${f.uso} |`),
  "",
  fueraDeTokens.length ? "**Hex fuera de los bloques de tokens:** " + fueraDeTokens.join(", ") : "Hex fuera de los bloques de tokens: ninguno.",
  "",
];
fs.writeFileSync(path.join(__dirname, "contraste-resultados.md"), lineas.join("\n"));
for (const f of filas) {
  console.log(`${f.ok ? "OK   " : "FALLA"} ${f.modo.padEnd(6)} ${f.r.toFixed(2).padStart(5)}:1 (≥${f.umbral})  ${f.hexFg}/${f.hexBg}  ${f.uso}`);
}
if (fueraDeTokens.length) console.log("Hex fuera de tokens:", fueraDeTokens.join(", "));
console.log(`${filas.length} parejas, ${fallas} fallas. Resultados en pruebas/contraste-resultados.md`);
process.exit(fallas || fueraDeTokens.length ? 1 : 0);
~~~~

### `pruebas/reglas/package.json`

~~~~json
{
  "name": "pruebas-reglas-listadecompras",
  "private": true,
  "description": "Pruebas de database.rules.json contra el Emulador de Firebase. Ver pruebas/README.md.",
  "scripts": {
    "test": "node correr.js"
  },
  "devDependencies": {
    "@firebase/rules-unit-testing": "^5.0.2",
    "firebase": "^12.0.0",
    "firebase-tools": "^15.32.1"
  }
}
~~~~

### `pruebas/reglas/correr.js`
Arranca el `.jar` del Emulador de Realtime Database (lo descarga `firebase-tools` la primera vez en `~/.cache/firebase/emulators/`) y corre `reglas.test.js`. Necesita Java 11+. No uses `firebase emulators:exec` (en la sesión en la nube su llamada local pasa por el proxy y falla con "request blocked").

~~~~javascript
// Arranca el Emulador de Realtime Database (el .jar que descarga firebase-tools) y corre
// reglas.test.js contra él. Se arranca el .jar directo, y no con `firebase emulators:exec`,
// porque en el entorno en la nube el CLI manda su llamada local para cargar las reglas por el
// proxy de salida y recibe "request blocked"; la librería de pruebas carga las reglas sola.
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dirEmuladores = path.join(os.homedir(), ".cache", "firebase", "emulators");
function buscarJar() {
  if (!fs.existsSync(dirEmuladores)) return null;
  const jars = fs.readdirSync(dirEmuladores).filter((f) => /^firebase-database-emulator-v.*\.jar$/.test(f)).sort();
  return jars.length ? path.join(dirEmuladores, jars[jars.length - 1]) : null;
}

let jar = buscarJar();
if (!jar) {
  spawnSync("npx", ["firebase", "setup:emulators:database"], { cwd: __dirname, stdio: "inherit" });
  jar = buscarJar();
}
if (!jar) {
  console.error("No se encontró el .jar del emulador en " + dirEmuladores);
  process.exit(1);
}

const puerto = process.env.PUERTO_EMULADOR || "9000";
const emulador = spawn("java", ["-jar", jar, "--host", "127.0.0.1", "--port", puerto], { stdio: "ignore" });

async function esperarEmulador() {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch("http://127.0.0.1:" + puerto + "/.json?ns=espera");
      return;
    } catch (e) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error("El emulador no respondió en 30 s");
}

esperarEmulador()
  .then(() => {
    const r = spawnSync(process.execPath, ["--test", path.join(__dirname, "reglas.test.js")], {
      stdio: "inherit",
      env: Object.assign({}, process.env, { FIREBASE_DATABASE_EMULATOR_HOST: "127.0.0.1:" + puerto }),
    });
    emulador.kill();
    process.exit(r.status === null ? 1 : r.status);
  })
  .catch((e) => {
    console.error(e.message);
    emulador.kill();
    process.exit(1);
  });
~~~~

### `pruebas/reglas/reglas.test.js` (ENCABEZADO y ejemplos; los casos reales son los de TUS reglas)
El encabezado es el real (semilla, helpers `bd`, `bdRaiz`, `sembrar`, `leerSinReglas`, ciclo del emulador). La `semilla()` y los helpers de dominio (`articulo`, `invitacion`, `unirse`) son de la lista de compras: reemplázalos por los de la app. Cada prueba arranca de una base limpia con la misma semilla.

~~~~javascript
// Pruebas de database.rules.json contra el Emulador de Realtime Database.
// Correr desde pruebas/reglas: npm install && npm test  (ver pruebas/README.md).
// Cada prueba arranca de una base limpia con la misma semilla.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { ref, get, set, update, remove } = require("firebase/database");

let entorno;
const L1 = "L1";

// alice = participante, dueña de L1; bob = INVITADO (sin autorizar) y editor de L1;
// carol y dave = participantes sin relación con L1; eve = invitada sin relación;
// zoe = participante DESACTIVADA, editora de L1; adminA = administrador por rol.
// "raiz" = la cuenta de ADMIN_RAIZ (<<CAMBIAR: correo del administrador raíz>>, correo verificado).
const ROLES = {
  alice: { rol: "participante", activo: true },
  bob: { rol: "invitado", activo: true },
  carol: { rol: "participante", activo: true },
  dave: { rol: "participante", activo: true },
  eve: { rol: "invitado", activo: true },
  zoe: { rol: "participante", activo: false },
  adminA: { rol: "admin", activo: true },
};
const AHORA = Date.now();
function semilla() {
  return {
    roles: ROLES,
    usuarios: { alice: { nombre: "Alice" }, bob: { nombre: "Bob" } },
    listasDeUsuario: { alice: { L1: true }, bob: { L1: true } },
    listas: {
      L1: {
        info: { nombre: "Súper", moneda: "MXN", creadaPor: "alice", creada: 1 },
        miembros: { alice: { rol: "dueno" }, bob: { rol: "editor" }, zoe: { rol: "editor" } },
        actividad: {
          viejo: { uid: "alice", nombre: "Alice", accion: "marco", articuloId: "a1", articulo: "Leche", ts: AHORA - 25 * 3600 * 1000 },
          reciente: { uid: "alice", nombre: "Alice", accion: "marco", articuloId: "a1", articulo: "Leche", ts: AHORA - 60 * 1000 },
        },
        articulos: {
          a1: { nombre: "Leche", categoria: "refris", comprado: true, compradoPor: "alice", agregadoPor: "alice", creado: 1 },
        },
      },
    },
  };
}

const bd = (uid) => (uid ? entorno.authenticatedContext(uid) : entorno.unauthenticatedContext()).database();
const bdRaiz = (verificado = true) => entorno.authenticatedContext("raiz", { email: "<<CAMBIAR: correo del administrador raíz>>", email_verified: verificado }).database();
const CODIGO = "c".repeat(22);
const invitacion = (extra) => Object.assign({ listaId: "L1", listaNombre: "Súper", creadaPor: "bob", creadaPorNombre: "Bob", creada: AHORA, expira: AHORA + 6 * 24 * 3600 * 1000 }, extra);
async function sembrar(ruta, valor) {
  await entorno.withSecurityRulesDisabled((ctx) => set(ref(ctx.database(), ruta), valor));
}
// Unirse = UNA escritura multi-ruta: miembro + marcar invitación usada + índice propio.
const unirse = (uid, codigo = CODIGO, lista = "L1", marcar = true) => {
  const c = {};
  c["listas/" + lista + "/miembros/" + uid] = { rol: "editor", nombre: uid, codigo };
  if (marcar) c["invitaciones/" + codigo + "/usadaPor"] = uid;
  c["listasDeUsuario/" + uid + "/" + lista] = true;
  return update(ref(bd(uid)), c);
};
// withSecurityRulesDisabled no devuelve el valor del callback: se captura aquí.
async function leerSinReglas(ruta) {
  let valor;
  await entorno.withSecurityRulesDisabled(async (ctx) => {
    valor = (await get(ref(ctx.database(), ruta))).val();
  });
  return valor;
}
const articulo = (extra) => Object.assign({ nombre: "Pan", categoria: "panaderia", comprado: false, cantidad: 1, unidad: "pieza", agregadoPor: "bob", creado: 2 }, extra);

test.before(async () => {
  const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || "127.0.0.1:9000").split(":");
  entorno = await initializeTestEnvironment({
    projectId: "demo-nueva-app",
    database: {
      host,
      port: Number(port),
      rules: fs.readFileSync(path.join(__dirname, "..", "..", "database.rules.json"), "utf8"),
    },
  });
});

test.beforeEach(async () => {
  await entorno.clearDatabase();
  await entorno.withSecurityRulesDisabled((ctx) => set(ref(ctx.database()), semilla()));
});

test.after(async () => {
  if (entorno) await entorno.cleanup();
});

// ===== Ejemplos de casos (patrón: éxito del permitido, falla del que no) =====
test("un usuario nuevo solo puede crearse a sí mismo como invitado activo", async () => {
  await assertSucceeds(set(ref(bd("nuevo"), "roles/nuevo"), { rol: "invitado", activo: true }));
  await assertFails(set(ref(bd("nuevo2"), "roles/nuevo2"), { rol: "admin", activo: true }), "no puede darse admin");
});

test("sin sesión no se lee ni se escribe nada", async () => {
  await assertFails(get(ref(bd(null), "listas/L1/info")));
  await assertFails(set(ref(bd(null), "listas/L1/articulos/x"), articulo()));
});

test("un miembro activo escribe campo por campo; un desactivado, no", async () => {
  await assertSucceeds(update(ref(bd("bob"), "listas/L1/articulos/a1"), { comprado: false }));
  await assertFails(update(ref(bd("zoe"), "listas/L1/articulos/a1"), { comprado: false }), "zoe está desactivada");
});

// Las pruebas con ESCRITURA MULTI-RUTA se hacen sobre la raíz: update(ref(bd("bob")), { "ruta/a": v1, "ruta/b": v2 }).
~~~~

### `pruebas/logica.test.js` (ENCABEZADO: cómo se prueba la lógica pura)
Los scripts se cargan en un `vm` como los carga el navegador (clásicos, un solo scope), de modo que si dos archivos declaran lo mismo, la prueba lo detecta. Los objetos creados dentro del `vm` se pasan por JSON (`plano`) para comparar con `deepStrictEqual`.

~~~~javascript
// Pruebas de la lógica pura (js/<<CAMBIAR: catalogo>>.js + js/<<CAMBIAR: logica-pura>>.js).
// Correr con: node --test pruebas/
// Carga los archivos tal cual los carga el navegador (scripts clásicos, un solo scope).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const raiz = path.join(__dirname, "..");
const ctx = vm.createContext({});
for (const f of ["js/<<CAMBIAR: catalogo>>.js", "js/<<CAMBIAR: logica-pura>>.js"]) {
  vm.runInContext(fs.readFileSync(path.join(raiz, f), "utf8"), ctx, { filename: f });
}
// const de nivel superior no queda como propiedad del contexto: se leen evaluándolas.
const g = (expr) => vm.runInContext(expr, ctx);
const L = new Proxy({}, { get: (_, nombre) => g(nombre) });
// Los objetos creados dentro del vm tienen otro Object.prototype: se pasan por JSON para
// que deepStrictEqual compare solo el contenido.
const plano = (x) => JSON.parse(JSON.stringify(x));

// (aquí van los test(...) de la lógica de la app; ejemplo del patrón de una prueba:)
test("ejemplo: una función pura de la lógica", () => {
  assert.equal(L.normalizar("  Hola  "), "hola");
});
~~~~

### `pruebas/e2e/<<nombre>>.js` (PLANTILLA de una prueba de navegador)
Corre cada flujo en 390, 320 y 1280 px, en claro y oscuro, con el SDK simulado, y falla ante cualquier error de página o de consola (incluidas las violaciones de CSP). Playwright viene preinstalado en el entorno de la nube de Claude Code (no ejecutes `playwright install`); si `require("playwright")` no resuelve, usa la ruta global del `catch`. Comprobaciones útiles que ya se usaron: `window.__mockBD.leer(ruta)`, `window.__mockBD.escrituras.length` (verificar "UNA sola escritura") y `window.__mockBD.escribirComoOtro({...})` (simular a otra persona).

~~~~javascript
// Consola de comandos: copiar el prompt para Claude, pegar comandos, vista previa renglón por
// renglón, ejecutar (UNA escritura, con registro de actividad) y Deshacer. Firebase simulado
// (mock-firebase.js). Uso: python3 pruebas/e2e/servidor.py &  y  node pruebas/e2e/comandos.js
const fs = require("fs");
const path = require("path");
let playwright;
try {
  playwright = require("playwright");
} catch (e) {
  playwright = require("/opt/node22/lib/node_modules/playwright");
}
const { chromium } = playwright;
const assert = require("assert/strict");

const BASE = process.env.BASE || "http://127.0.0.1:8767";
const CAPTURAS = process.env.CAPTURAS || path.join(__dirname, "capturas");
const mock = fs.readFileSync(path.join(__dirname, "mock-firebase.js"), "utf8");
fs.mkdirSync(CAPTURAS, { recursive: true });
const pausa = (page, ms) => page.waitForTimeout(ms || 250);
const leerBD = (page, ruta) => page.evaluate((r) => window.__mockBD.leer(r), ruta);
const ultimoToast = (page) => page.$$eval(".toast span", (t) => (t.length ? t[t.length - 1].textContent : null));

async function correr(browser, ancho, modo) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: ancho, height: 860 }, hasTouch: ancho < 600, permissions: ["clipboard-read", "clipboard-write"] });
  const errores = [];
  ctx.on("weberror", (e) => errores.push("error de página: " + e.error().message));
  ctx.on("console", (m) => { if (m.type() === "error") errores.push("consola: " + m.text()); });
  await ctx.addInitScript((m) => {
    window.__USUARIO_MOCK = { uid: "u1", displayName: "Prueba", email: "<<CAMBIAR: correo del administrador raíz>>", emailVerified: true, photoURL: "" };
    try { localStorage.setItem("preferenciaTema", m); } catch (e) {}
  }, modo);
  await ctx.route(/gstatic\.com\/firebasejs\//, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*app-compat/, (r) => r.fulfill({ contentType: "text/javascript", body: mock }));
  const page = await ctx.newPage();
  const paso = (t) => console.log("  [" + ancho + "px " + modo + "] " + t);

  // <<CAMBIAR: pasos de la prueba: entrar, interactuar, comprobar>>
  await page.goto(BASE + "/index.html");
  await pausa(page, 400);
  // con __USUARIO_MOCK la pantalla inicial ya muestra la sesión iniciada
  await page.waitForSelector(".tarjeta-vacia");
  assert.match(await page.textContent("#app"), /Sesión iniciada/);
  paso("la pantalla inicial carga con sesión");

  assert.deepEqual(errores, []);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  let fallo = null;
  try {
    for (const [ancho, modo] of [[390, "claro"], [320, "oscuro"], [1280, "claro"]]) {
      console.log("<<CAMBIAR: nombre>> " + ancho + " px, modo " + modo);
      await correr(browser, ancho, modo);
    }
  } catch (e) {
    fallo = e;
  }
  await browser.close();
  if (fallo) {
    console.error("FALLÓ:", fallo.stack || fallo.message);
    process.exit(1);
  }
  console.log("<<CAMBIAR: nombre>>: todo pasó. Capturas en " + CAPTURAS);
})();
~~~~
