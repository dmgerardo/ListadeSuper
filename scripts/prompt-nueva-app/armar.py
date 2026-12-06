#!/usr/bin/env python3
"""Regenera PROMPT_NUEVA_APP.md: la prosa de scripts/prompt-nueva-app/prosa.md + los Anexos A y B,
que se arman con el CÓDIGO ACTUAL de este repo (para que el prompt autosuficiente no se desfase de
la infraestructura). Uso: python3 scripts/prompt-nueva-app/armar.py
Cada archivo se incrusta tal cual salvo los cambios marcados en el código (valores del proyecto →
<<CAMBIAR: ...>>, ícono/sw/css reducidos a la parte común). Si cambias un archivo de infraestructura
(db.js, render-utils.js, sw.js, firebase.json, tokens del CSS...), corre este script y haz commit."""
import re, json
from pathlib import Path

R = Path(__file__).resolve().parent.parent.parent
prosa = (Path(__file__).resolve().parent / "prosa.md").read_text(encoding="utf-8").rstrip() + "\n"

def leer(ruta):
    return (R / ruta).read_text(encoding="utf-8")

def reemplazar(texto, a, b, veces=1):
    assert a in texto, "no está: " + a[:60]
    return texto.replace(a, b, veces)

# ---------- anexos ----------
def bloque(titulo, lenguaje, contenido, nota=""):
    assert "~~~~" not in contenido, titulo
    return "\n### " + titulo + "\n" + (nota + "\n" if nota else "") + "\n~~~~" + lenguaje + "\n" + contenido.rstrip("\n") + "\n~~~~\n"

A = []
A.append("\n# ANEXO A — Archivos de infraestructura (código real del proyecto de referencia)\n")
A.append("Crea cada archivo con exactamente este contenido. Donde aparece `<<CAMBIAR: ...>>` sustituye el valor.\n"
         "Los comentarios de los archivos están en español y explican el porqué: consérvalos.\n")

# firebase.json
A.append(bloque("`firebase.json`", "json", leer("firebase.json"),
  "Si la app no usa Storage, borra la sección `\"storage\"` y `storage.rules` de `ignore`. Si necesitas ampliar la CSP, hazlo con el mínimo y explica el motivo."))
A.append(bloque("`.firebaserc`", "json", '{\n  "projects": {\n    "default": "<<CAMBIAR: id del proyecto de Firebase>>"\n  }\n}\n',
  "Pon el id REAL antes de correr `npm test` en `pruebas/reglas` (firebase-tools valida el id y falla con \"Invalid project id\" si queda el marcador)."))
gi = leer(".gitignore")
gi = reemplazar(gi, "pilo-compras-*.json", "<<CAMBIAR: id-del-proyecto>>-*.json")
A.append(bloque("`.gitignore`", "gitignore", gi))

# firebase-config
fc = leer("js/firebase-config.js")
fc = fc.replace("""  apiKey: "AIzaSyD1ERJUwaqmiFtwCAghWhKNn3ILlhB-g84",
  authDomain: _HOST_APP === "pilo-compras.web.app" || _HOST_APP === "pilo-compras.firebaseapp.com"
    ? _HOST_APP
    : "pilo-compras.firebaseapp.com",
  databaseURL: "https://pilo-compras-default-rtdb.firebaseio.com",
  projectId: "pilo-compras",
  storageBucket: "pilo-compras.firebasestorage.app",
  messagingSenderId: "346092505338",
  appId: "1:346092505338:web:3e36f29ec24475fbcce143"
};""", """  apiKey: "<<CAMBIAR: apiKey>>",
  authDomain: _HOST_APP === "<<CAMBIAR: id>>.web.app" || _HOST_APP === "<<CAMBIAR: id>>.firebaseapp.com"
    ? _HOST_APP
    : "<<CAMBIAR: id>>.firebaseapp.com",
  databaseURL: "<<CAMBIAR: databaseURL>>",
  projectId: "<<CAMBIAR: id>>",
  storageBucket: "<<CAMBIAR: storageBucket (o quítalo si no hay Storage)>>",
  messagingSenderId: "<<CAMBIAR: messagingSenderId>>",
  appId: "<<CAMBIAR: appId>>"
};""")
fc = fc.replace("pilo-compras.web.app", "<<CAMBIAR: id>>.web.app").replace("pilo-compras.firebaseapp.com", "<<CAMBIAR: id>>.firebaseapp.com")
assert "pilo-compras" not in fc and "AIza" not in fc, "quedó un valor del proyecto de referencia"
A.append(bloque("`js/tema.js`", "javascript", leer("js/tema.js")))
A.append(bloque("`js/firebase-config.js`", "javascript", fc,
  "El `authDomain` solo coincide con el dominio de la app cuando es de Hosting (por qué: §5.1). Si usas dominio propio, agrégalo en la condición."))
A.append(bloque("`js/db.js`", "javascript", leer("js/db.js")))
au = leer("js/auth.js")
au = reemplazar(au, """    // Con tiempo límite: si la base no responde (red lenta o bloqueada en iOS), antes el callback
    // nunca se llamaba y la app se quedaba en blanco. La UI ya sabe vivir con rol/perfil tardíos.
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
        return asegurarRol(usuario);
      })""", """    // Con tiempo límite: si la base no responde (red lenta o bloqueada en iOS), antes el callback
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
      })""")
A.append(bloque("`js/auth.js`", "javascript", au, "Única diferencia con el original: `asegurarRol` es opcional (solo se llama si existe `roles.js`)."))
ro = leer("js/roles.js").replace('const ADMIN_RAIZ = "dmgerardo@gmail.com";', 'const ADMIN_RAIZ = "<<CAMBIAR: correo del administrador raíz>>";')
assert "dmgerardo" not in ro
A.append(bloque("`js/roles.js` (OPCIONAL: solo si la lógica lleva roles administrador/participante/invitado)", "javascript", ro,
  "Debe coincidir con `ADMIN_RAIZ` de `scripts/generar-reglas.py`; añade una prueba que lo verifique. Si no usas roles, no crees este archivo ni las reglas de `roles/`."))
# iconos: subconjunto
ic = leer("js/iconos.js").split("\n")
conservar = {"plus","minus","x","check","save","pencil","trash-2","help-circle","wifi","wifi-off","refresh-cw","chevron-left","list","star","users","log-out","user","shopping-cart","copy","share-2","moon","sun","search","monitor","sparkles","circle-check","history","clipboard-list","check-check","tag","image","link"}
salida = []
quitados = []
for linea in ic:
    m = re.match(r'^  "([a-z0-9-]+)": ', linea)
    if m and m.group(1) not in conservar:
        quitados.append(m.group(1)); continue
    salida.append(linea)
ic_txt = "\n".join(salida)
ic_txt = reemplazar(ic_txt, "// Embebidos (sin CDN) por la CSP.", "// SUBCONJUNTO de los íconos del proyecto original (los usados por la infraestructura y los más\n// comunes). Embebidos (sin CDN) por la CSP.")
A.append(bloque("`js/iconos.js`", "javascript", ic_txt,
  "Subconjunto de los íconos originales (los SVG son los oficiales de Lucide, sin cambios). Para más íconos: `npm pack lucide-static@1.52.0`, abre el `.svg` de `icons/<nombre>.svg` y copia SOLO su contenido interior como una línea más de `ICONOS_LUCIDE`. Nunca escribas un ícono a mano. El ícono `shopping-cart` de la pantalla de bienvenida es de ejemplo: cámbialo por uno acorde a la app."))
A.append(bloque("`js/render-utils.js`", "javascript", leer("js/render-utils.js"),
  "Incluye `esc`, `urlSegura`, `formatoMoneda`, `abrirModal`, `confirmarCierreConCambios`, `mostrarToast`, la barra inferior flotante y el menú de cuenta. El menú de cuenta enlaza `usuarios.html` solo para un administrador (si no usas roles, ese enlace nunca aparece). Los textos que mencionen listas o artículos son del ejemplo."))
A.append(bloque("`js/arranque.js`", "javascript", leer("js/arranque.js"),
  "Guardián de arranque: se carga PRIMERO en cada página (justo tras `<div id=\"app\">`). Si `#app` queda vacío (el SDK de Firebase no cargó, un script falló o el login no respondió en 12 s) muestra el motivo y los botones Reintentar / Limpiar caché, en vez de una página en blanco (en la app anclada del iPhone no hay consola). No lo quites. Usa la clase `.diagnostico-arranque` del CSS base."))
A.append(bloque("`js/version.js`", "javascript", leer("js/version.js")))
A.append(bloque("`js/app-version.js`", "javascript", re.sub(r'APP_VERSION = "\d+"', 'APP_VERSION = "1"', leer("js/app-version.js")),
  "Lo sube solo el hook de git (ver `scripts/bump-version.py`). Empieza en 1."))

sw = leer("sw.js")
sw = re.sub(r"const ARCHIVOS_APP_SHELL = \[.*?\n\];", """const ARCHIVOS_APP_SHELL = [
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
];""", sw, flags=re.S)
sw = re.sub(r'const APP_VERSION = "\d+";', 'const APP_VERSION = "1";', sw)
assert 'APP_VERSION = "1"' in sw and "/js/vista-articulos.js" not in sw
A.append(bloque("`sw.js`", "javascript", sw, "Solo cambió la lista `ARCHIVOS_APP_SHELL` (la tuya empieza mínima). Tiene tres correcciones de producción que no debes quitar: `cache: \"reload\"` en `install`, un `?v=` ajeno va directo a la red, y `clone()` ANTES de devolver la respuesta."))

# scripts
A.append(bloque("`.githooks/pre-commit`", "sh", leer(".githooks/pre-commit"), "Actívalo una vez por clon: `git config core.hooksPath .githooks` (y `chmod +x .githooks/pre-commit`)."))
A.append(bloque("`scripts/bump-version.py`", "python", leer("scripts/bump-version.py")))
gi_py = reemplazar(leer("scripts/generar-iconos.py"), '        destino = RAIZ / "icons" / ("icon-%d.png" % t)\n', '        destino = RAIZ / "icons" / ("icon-%d.png" % t)\n        destino.parent.mkdir(exist_ok=True)  # en un repo nuevo icons/ aún no existe\n')
A.append(bloque("`scripts/generar-iconos.py`", "python", gi_py,
  "Genera íconos PLACEHOLDER (un carrito sobre el color primario). Cambia `dibujar()` por la figura de la app, o pídeme el diseño final. Requiere `pip install Pillow`."))
gr = leer("scripts/generar-reglas.py").replace('ADMIN_RAIZ = "dmgerardo@gmail.com"', 'ADMIN_RAIZ = "<<CAMBIAR: correo del administrador raíz>>"')
assert "dmgerardo" not in gr
A.append(bloque("`scripts/generar-reglas.py` (REFERENCIA del patrón; consérvalo como punto de partida)", "python", gr,
  "Genera `database.rules.json`. Trae los patrones ya probados: roles y administrador raíz, perfil propio, miembros de un recurso (dueño/editor), invitaciones de un solo uso, actividad temporal, presencia, validación campo por campo y escritura multi-ruta. **Conserva solo los nodos que la lógica de la app nueva necesite** y reemplaza los de listas/artículos por los de la app; cada nodo nuevo lleva su prueba en `pruebas/reglas/reglas.test.js`. Recuerda: `.validate` no se evalúa al borrar, y `newData.parent()` se cuenta desde el nodo de la regla."))
A.append(bloque("`storage.rules` (OPCIONAL: solo si la lógica sube archivos)", "plaintext", leer("storage.rules"),
  "Las reglas de Storage no pueden consultar Realtime Database; documenta ese límite en `SEGURIDAD.md`."))
wf = leer(".github/workflows/firebase-hosting-merge.yml")
wf = wf.replace("FIREBASE_SERVICE_ACCOUNT_LISTADESUPER", "<<CAMBIAR: nombre del secreto, p. ej. FIREBASE_SERVICE_ACCOUNT_MIAPP>>").replace("PROJECT_ID: pilo-compras", "PROJECT_ID: <<CAMBIAR: id del proyecto>>").replace("projectId: pilo-compras", "projectId: <<CAMBIAR: id del proyecto>>")
assert "pilo-compras" not in wf and "LISTADESUPER" not in wf
A.append(bloque("`.github/workflows/firebase-hosting-merge.yml`", "yaml", wf,
  "El paso de Storage está en `continue-on-error`: si no usas Storage, bórralo. Aunque falle sin avisar, **lee el log** de cada corrida: \"success\" no prueba que las reglas se publicaron."))

mf = json.loads(leer("manifest.json"))
mf["name"] = "<<CAMBIAR: nombre visible>>"; mf["short_name"] = "<<CAMBIAR: nombre corto>>"; mf["description"] = "<<CAMBIAR: una frase>>"
A.append(bloque("`manifest.json`", "json", json.dumps(mf, indent=2, ensure_ascii=False) + "\n",
  "`background_color` y `theme_color` son los tokens `--color-fondo` y `--color-primario` en claro; si cambias la paleta, cámbialos también aquí y en el `<meta name=\"theme-color\">`."))

# index.html
ix = re.sub(r'\?v=\d+', '?v=@V@', leer("index.html"))
ix = ix.replace("<title>ListadeCompras — Mis listas</title>", "<title><<CAMBIAR: nombre visible>></title>")
for s in ['<script src="js/catalogo-categorias.js?v=@V@"></script>\n', '<script src="js/logica-articulos.js?v=@V@"></script>\n', '<script src="js/vista-listas.js?v=@V@"></script>\n']:
    ix = reemplazar(ix, s, "")
ix = reemplazar(ix, '<script src="js/app-version.js?v=@V@"></script>', '<!-- <<CAMBIAR: aquí van catálogos, lógica pura y vistas de la app (antes de app-version.js) -->\n<script src="js/app-version.js?v=@V@"></script>')
ix = ix.replace("?v=@V@", "?v=1")
A.append(bloque("`index.html`", "html", ix,
  "Plantilla de TODAS las páginas: mismo `<head>`, mismas fuentes, mismo orden de carga (§3.2). Sin scripts ni estilos inline. Quita `js/roles.js` si no hay roles. Una pantalla con Storage agrega `firebase-storage-compat.js` solo en su HTML."))

# pagina-inicio.js adaptada
pi = leer("js/pagina-inicio.js")
i0 = pi.index("  function mostrarApp(usuario) {")
i1 = pi.index("  requerirSesion(function (usuario) {")
pi = pi[:i0] + """  function mostrarApp(usuario) {
    // <<CAMBIAR: aquí se monta la vista principal de la app (cuando llegue la lógica), p. ej.
    // limpiarVistaActual = montarVistaX(contenedorVista, usuario); y se vacían sus ranuras de la barra al salir>>
    app.innerHTML = '<div class="contenedor"><div class="tarjeta tarjeta-vacia">' +
      '<span class="circulo-vacio" aria-hidden="true">' + icono("circle-check", 26) + "</span>" +
      '<p class="titulo-vacio">Sesión iniciada</p><p>La pantalla principal se construye con la lógica de la app.</p></div></div>';
    montarMenuCuenta(usuario);
  }

""" + pi[i1:]
pi = reemplazar(pi, '"<h1>ListadeCompras</h1>"', '"<h1><<CAMBIAR: nombre visible>></h1>"')
pi = reemplazar(pi, '"<p class=\\"texto-suave\\">Listas de compra compartidas, en tiempo real, con tu familia o tu equipo.</p>"', '"<p class=\\"texto-suave\\"><<CAMBIAR: una frase>></p>"') if '"<p class=\\"texto-suave\\">Listas' in pi else pi.replace("Listas de compra compartidas, en tiempo real, con tu familia o tu equipo.", "<<CAMBIAR: una frase>>")
pi = pi.replace("// Arranque de index.html: pantalla de bienvenida (sin sesión) o \"Mis listas\" (con sesión).", "// Arranque de index.html: pantalla de bienvenida (sin sesión) o la vista principal (con sesión).")
pi = pi.replace('    app.innerHTML = \'<div data-contenedor-vista></div>\';\n    var contenedorVista = app.querySelector("[data-contenedor-vista]");\n', "")
A.append(bloque("`js/pagina-inicio.js`", "javascript", pi,
  "Arranque de `index.html` (login con Google o la vista principal). Se conserva el patrón: `requerirSesion` → limpiar la vista anterior, los toasts y las ranuras de la barra → montar. Nótese `var boton = ev.currentTarget` ANTES del `catch` asíncrono (si no, `currentTarget` es `null`)."))

# CSS
css = leer("css/estilos.css").split("\n")
def rango(a, b):  # 1-indexado inclusivo
    return css[a - 1:b]
tokens = [l for l in rango(1, 118) if "pasillo" not in l.lower() and "alto-indice" not in l]
tokens = [l.replace("ListadeCompras — dirección visual", "<<CAMBIAR: app>> — dirección visual") for l in tokens]
iarr = next(i for i, l in enumerate(css) if "Pantalla de fallo de arranque" in l)
partes = tokens + rango(119, 470) + [""] + rango(857, 878) + [""] + rango(897, 909) + [""] + rango(1047, 1056) + [""] + css[iarr:]
css_txt = "\n".join(partes) + "\n"
css_txt = css_txt.replace("30 px en encabezados de pasillo", "30 px en encabezados de sección")
assert css_txt.count("{") == css_txt.count("}"), "llaves desbalanceadas"
assert "pasillo" not in css_txt.lower(), [l for l in css_txt.split("\n") if "pasillo" in l.lower()]
A.append(bloque("`css/estilos.css` (base común)", "css", css_txt,
  "Solo la parte común: tokens claro/oscuro, reseteo, botones, barra inferior flotante, tarjetas, formularios, modal, toast, login, estado vacío, píldora de rol y utilidades. Los estilos propios de cada pantalla de la app se agregan después, SIN hex fuera de `:root`, y cada pareja de color nueva entra a `pruebas/contraste.js`."))

# ---------- Anexo B ----------
B = ["\n# ANEXO B — Plantillas de pruebas (código real del proyecto de referencia)\n"]
B.append(bloque("`pruebas/e2e/servidor.py`", "python", leer("pruebas/e2e/servidor.py"), "Sirve el repo con las cabeceras de `firebase.json` aplicadas por ruta. Uso: `python3 pruebas/e2e/servidor.py [puerto]` (8767 por defecto)."))
B.append(bloque("`pruebas/e2e/mock-firebase.js`", "javascript", leer("pruebas/e2e/mock-firebase.js"),
  "Reemplaza al SDK de Firebase en las pruebas del navegador: Auth con un usuario fijo (`window.__USUARIO_MOCK`) y una Realtime Database en memoria con `on/off/once/set/update/remove/push/transaction`, `update` multi-ruta desde la raíz, `ServerValue.TIMESTAMP`, `onDisconnect`, consultas `orderByChild().endAt().limitToLast()`, y Storage simulado. NO aplica las reglas. Amplíalo solo cuando la app use algo que no cubra."))
B.append(bloque("`pruebas/contraste.js`", "javascript", leer("pruebas/contraste.js"),
  "Lee los tokens del CSS (no hay copia de colores), verifica WCAG ≥ 4.5:1 texto / ≥ 3:1 íconos en claro y oscuro, escribe `pruebas/contraste-resultados.md` y falla si hay un hex fuera de los tokens. La lista `PAREJAS` es la del proyecto de referencia: conserva las parejas de tokens genéricas, reescribe las descripciones de uso y AGREGA una pareja por cada combinación texto/fondo nueva de tu CSS."))
B.append(bloque("`pruebas/reglas/package.json`", "json", leer("pruebas/reglas/package.json")))
B.append(bloque("`pruebas/reglas/correr.js`", "javascript", leer("pruebas/reglas/correr.js"),
  "Arranca el `.jar` del Emulador de Realtime Database (lo descarga `firebase-tools` la primera vez en `~/.cache/firebase/emulators/`) y corre `reglas.test.js`. Necesita Java 11+. No uses `firebase emulators:exec` (en la sesión en la nube su llamada local pasa por el proxy y falla con \"request blocked\")."))
rt = leer("pruebas/reglas/reglas.test.js").split("\n")
cab = "\n".join(rt[:rt.index("// ===== Fase 1: listas, miembros, perfil =====") ]) if "// ===== Fase 1: listas, miembros, perfil =====" in rt else "\n".join(rt[:96])
cab = cab.replace("dmgerardo@gmail.com", "<<CAMBIAR: correo del administrador raíz>>").replace("demo-pilo-compras", "demo-nueva-app")
assert "dmgerardo" not in cab
ejemplos = """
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
"""
B.append(bloque("`pruebas/reglas/reglas.test.js` (ENCABEZADO y ejemplos; los casos reales son los de TUS reglas)", "javascript", cab.rstrip("\n") + "\n" + ejemplos,
  "El encabezado es el real (semilla, helpers `bd`, `bdRaiz`, `sembrar`, `leerSinReglas`, ciclo del emulador). La `semilla()` y los helpers de dominio (`articulo`, `invitacion`, `unirse`) son de la lista de compras: reemplázalos por los de la app. Cada prueba arranca de una base limpia con la misma semilla."))

lg = leer("pruebas/logica.test.js").split("\n")
lg_cab = "\n".join(lg[:21]).replace("js/catalogo-categorias.js", "js/<<CAMBIAR: catalogo>>.js").replace("js/logica-articulos.js", "js/<<CAMBIAR: logica-pura>>.js")
B.append(bloque("`pruebas/logica.test.js` (ENCABEZADO: cómo se prueba la lógica pura)", "javascript", lg_cab + """
// (aquí van los test(...) de la lógica de la app; ejemplo del patrón de una prueba:)
test("ejemplo: una función pura de la lógica", () => {
  assert.equal(L.normalizar("  Hola  "), "hola");
});
""", "Los scripts se cargan en un `vm` como los carga el navegador (clásicos, un solo scope), de modo que si dos archivos declaran lo mismo, la prueba lo detecta. Los objetos creados dentro del `vm` se pasan por JSON (`plano`) para comparar con `deepStrictEqual`."))

e2e = leer("pruebas/e2e/comandos.js").split("\n")
i_paso = next(i for i, l in enumerate(e2e) if l.strip().startswith("const paso ="))
i_fin = next(i for i, l in enumerate(e2e) if l.strip() == "assert.deepEqual(errores, []);")
plantilla = "\n".join(e2e[:i_paso + 1]) + """

  // <<CAMBIAR: pasos de la prueba: entrar, interactuar, comprobar>>
  await page.goto(BASE + "/index.html");
  await pausa(page, 400);
  // con __USUARIO_MOCK la pantalla inicial ya muestra la sesión iniciada
  await page.waitForSelector(".tarjeta-vacia");
  assert.match(await page.textContent("#app"), /Sesión iniciada/);
  paso("la pantalla inicial carga con sesión");

""" + "\n".join(e2e[i_fin:]).replace("Comandos", "<<CAMBIAR: nombre>>").replace("comandos.js", "<<CAMBIAR: archivo>>.js")
plantilla = plantilla.replace("dmgerardo@gmail.com", "<<CAMBIAR: correo del administrador raíz>>")
plantilla = plantilla.replace("Consola de comandos: copiar el prompt para Claude, pegar comandos, vista previa renglón por renglón, ejecutar (UNA escritura, con registro de actividad) y Deshacer.", "<<CAMBIAR: qué cubre esta prueba>>")
B.append(bloque("`pruebas/e2e/<<nombre>>.js` (PLANTILLA de una prueba de navegador)", "javascript", plantilla,
  "Corre cada flujo en 390, 320 y 1280 px, en claro y oscuro, con el SDK simulado, y falla ante cualquier error de página o de consola (incluidas las violaciones de CSP). Playwright viene preinstalado en el entorno de la nube de Claude Code (no ejecutes `playwright install`); si `require(\"playwright\")` no resuelve, usa la ruta global del `catch`. Comprobaciones útiles que ya se usaron: `window.__mockBD.leer(ruta)`, `window.__mockBD.escrituras.length` (verificar \"UNA sola escritura\") y `window.__mockBD.escribirComoOtro({...})` (simular a otra persona)."))

(R / "PROMPT_NUEVA_APP.md").write_text(prosa + "".join(A) + "".join(B), encoding="utf-8")
print("quitados de iconos:", len(quitados))
