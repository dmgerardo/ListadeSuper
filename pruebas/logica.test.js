// Pruebas de la lógica pura (js/catalogo-categorias.js + js/logica-articulos.js).
// Correr con: node --test pruebas/
// Carga los archivos tal cual los carga el navegador (scripts clásicos, un solo scope).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const raiz = path.join(__dirname, "..");
const ctx = vm.createContext({});
for (const f of ["js/catalogo-categorias.js", "js/logica-articulos.js"]) {
  vm.runInContext(fs.readFileSync(path.join(raiz, f), "utf8"), ctx, { filename: f });
}
// const de nivel superior no queda como propiedad del contexto: se leen evaluándolas.
const g = (expr) => vm.runInContext(expr, ctx);
const L = new Proxy({}, { get: (_, nombre) => g(nombre) });
// Los objetos creados dentro del vm tienen otro Object.prototype: se pasan por JSON para
// que deepStrictEqual compare solo el contenido.
const plano = (x) => JSON.parse(JSON.stringify(x));

test("catálogo: 14 categorías del usuario, todas con nombre", () => {
  const orden = g("CATEGORIAS_ORDEN_DEFECTO");
  assert.equal(orden.length, 14);
  assert.equal(orden[0], "especiales");
  assert.equal(orden[13], "farmacia");
  for (const id of orden) assert.ok(g("CATEGORIAS_NOMBRES")[id], id);
  assert.equal(g("UNIDADES_DEFECTO").length, 11);
});

test("normalizarNombre quita acentos, mayúsculas y espacios de más", () => {
  assert.equal(L.normalizarNombre("  Plátanos   Tabasco "), "platanos tabasco");
  assert.equal(L.normalizarNombre("Champiñones"), "champinones");
  assert.equal(L.normalizarNombre(null), "");
});

test("interpretarTextoRapido", () => {
  const casos = [
    ["leche", { nombre: "leche", cantidad: 1, unidad: "pieza" }],
    ["2 kg tomate", { nombre: "tomate", cantidad: 2, unidad: "kg" }],
    ["1 kg de tomate", { nombre: "tomate", cantidad: 1, unidad: "kg" }],
    ["3 limones", { nombre: "limones", cantidad: 3, unidad: "pieza" }],
    ["1.5 l leche", { nombre: "leche", cantidad: 1.5, unidad: "l" }],
    ["1,5 litros leche", { nombre: "leche", cantidad: 1.5, unidad: "l" }],
    ["1/2 kg queso", { nombre: "queso", cantidad: 0.5, unidad: "kg" }],
    ["2 Latas chipotle", { nombre: "chipotle", cantidad: 2, unidad: "lata" }],
    ["7up", { nombre: "7up", cantidad: 1, unidad: "pieza" }],
    ["2 kg", { nombre: "kg", cantidad: 2, unidad: "pieza" }], // sin nombre: la unidad es el nombre
    ["0 manzanas", { nombre: "0 manzanas", cantidad: 1, unidad: "pieza" }],
    ["  2   paquetes   tortillas ", { nombre: "tortillas", cantidad: 2, unidad: "paquete" }],
  ];
  for (const [entrada, esperado] of casos) {
    assert.deepEqual(plano(L.interpretarTextoRapido(entrada)), esperado, entrada);
  }
});

test("ordenCategoriasEfectivo: alfabético por nombre (sin acentos), ignora el orden guardado", () => {
  const nombres = g("CATEGORIAS_NOMBRES");
  const r = plano(L.ordenCategoriasEfectivo(["farmacia", "limpieza"]));
  assert.equal(r.length, 14);
  assert.deepEqual(r.slice(0, 5), ["abarrotes", "botanas_semillas", "carniceria", "condimentos_aceites", "especiales"]);
  assert.deepEqual(r.slice(-3), ["refris", "salchichoneria", "verduras"]);
  assert.deepEqual(plano(L.ordenCategoriasEfectivo(undefined)), r);
  assert.deepEqual(plano(L.ordenCategoriasEfectivo({ 1: "frutas", 0: "limpieza" })), r);
  // Frutas antes que "Frutas de temporada"; Panadería (con tilde) entre Limpieza y Personal.
  assert.ok(r.indexOf("frutas") < r.indexOf("frutas_temporada"));
  assert.ok(r.indexOf("limpieza") < r.indexOf("panaderia") && r.indexOf("panaderia") < r.indexOf("personal"));
  assert.ok(nombres.panaderia);
});

test("agruparArticulos: orden de pasillos, orden de creación, filtros", () => {
  const arts = {
    "-b": { nombre: "Peras", categoria: "frutas", comprado: true },
    "-a": { nombre: "Plátanos", categoria: "frutas", comprado: false },
    "-c": { nombre: "Pinol", categoria: "limpieza", comprado: false },
    "-d": { nombre: "Raro", categoria: "id_inexistente", comprado: false },
    "-e": { nombre: "", categoria: "frutas" }, // sin nombre: se ignora
  };
  const todo = plano(L.agruparArticulos(arts, ["limpieza"]));
  assert.deepEqual(todo.map((g) => g.categoria), ["especiales", "frutas", "limpieza"]);
  assert.deepEqual(todo[1].articulos.map((a) => a.nombre), ["Peras", "Plátanos"]); // alfabético, no de llave
  assert.equal(todo[0].articulos[0].nombre, "Raro"); // categoría desconocida → Especiales
  const pendientes = plano(L.agruparArticulos(arts, [], { soloPendientes: true }));
  assert.equal(pendientes.find((g) => g.categoria === "frutas").articulos.length, 1);
  const filtrado = plano(L.agruparArticulos(arts, [], { filtro: "PLATANO" }));
  assert.equal(filtrado.length, 1);
  assert.equal(filtrado[0].articulos[0].nombre, "Plátanos");
});

test("totalesLista: solo pendientes con precio, en centavos exactos", () => {
  const r = plano(L.totalesLista({
    a: { nombre: "A", comprado: false, cantidad: 3, precio: 0.1 },  // 0.30
    b: { nombre: "B", comprado: false, cantidad: 1, precio: 0.2 },  // 0.20
    c: { nombre: "C", comprado: false, cantidad: 2.5, precio: 39.9 }, // 99.75
    d: { nombre: "D", comprado: false, precio: 12 },                 // sin cantidad = 1 → 12
    e: { nombre: "E", comprado: false },                             // sin precio
    f: { nombre: "F", comprado: true, cantidad: 10, precio: 100 },   // marcado: no cuenta
    g: { nombre: "G", comprado: false, cantidad: 2, precio: "" },    // precio vacío = sin precio
  }));
  assert.deepEqual(r, { pendientes: 6, marcados: 1, total: 112.25, sinPrecio: 2 });
  assert.equal(L.totalesLista({}).total, 0);
});

test("parsearNotaImportada con la nota real del usuario", () => {
  const texto = fs.readFileSync(path.join(__dirname, "nota-ejemplo.txt"), "utf8");
  const r = plano(L.parsearNotaImportada(texto));
  // Conteos por sección hechos a mano sobre la nota (Farmacia trae Tempra dos veces).
  const esperado = {
    especiales: 1, frutas_temporada: 6, frutas: 13, verduras: 23, carniceria: 7,
    salchichoneria: 7, refris: 8, condimentos_aceites: 12, abarrotes: 42,
    botanas_semillas: 4, panaderia: 7, limpieza: 16, personal: 17, farmacia: 8,
  };
  const conteo = {};
  for (const a of r.articulos) conteo[a.categoria] = (conteo[a.categoria] || 0) + 1;
  assert.deepEqual(conteo, esperado);
  assert.equal(r.articulos.length, 171);
  // Título, instrucción y nota de "especiales" se ignoran (y se muestran en la vista previa).
  assert.deepEqual(r.ignorados, [
    "Lista del súper",
    "\"no-marcado\" significa \"por comprar\", antes de ir al super hay que \"desmarcar\" lo que necesitemos comprar",
    "poner compras de única ocasión",
  ]);
  // Repetido en la misma sección: una vez. En secciones distintas: en ambas.
  assert.equal(r.articulos.filter((a) => a.nombre === "Tempra").length, 1);
  assert.deepEqual(r.articulos.filter((a) => a.nombre === "Bicarbonato").map((a) => a.categoria), ["limpieza", "farmacia"]);
  // Se conserva el orden y el texto tal cual (espacios de más colapsados).
  assert.deepEqual(r.articulos[0], { nombre: "Capacillos p cupcake", categoria: "especiales" });
  assert.ok(r.articulos.some((a) => a.nombre === "Lechuga"));
  assert.ok(r.articulos.some((a) => a.nombre === "Leche Entera 2 Santa Clara"));
});

test("parsearNotaImportada: otras viñetas, casillas y artículos antes de cualquier sección", () => {
  const r = plano(L.parsearNotaImportada("- Uno\n• Dos\n- [ ] Tres\n- [x] Cuatro\n☐ Cinco\nFrutas:\n1. Seis\n*\n" + "* " + "x".repeat(200)));
  assert.deepEqual(r.articulos.map((a) => a.nombre).slice(0, 6), ["Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis"]);
  assert.equal(r.articulos[0].categoria, "especiales");
  assert.equal(r.articulos[5].categoria, "frutas");
  assert.equal(r.articulos[6].nombre.length, 120); // recortado al límite de las reglas
});

test("separarRepetidos y buscarPorNombre", () => {
  const existentes = { "-1": { nombre: "Plátanos", categoria: "frutas" } };
  const r = plano(L.separarRepetidos([{ nombre: "platanos", categoria: "frutas" }, { nombre: "Plátanos", categoria: "especiales" }], existentes));
  assert.equal(r.repetidos.length, 1);
  assert.equal(r.aAgregar[0].categoria, "especiales");
  assert.equal(L.buscarPorNombre(existentes, " PLATANOS "), "-1");
  assert.equal(L.buscarPorNombre(existentes, "pera"), null);
  assert.equal(L.buscarPorNombre(existentes, ""), null);
});

test("textoCantidad", () => {
  assert.equal(L.textoCantidad(1, "pieza"), "");
  assert.equal(L.textoCantidad(undefined, undefined), "");
  assert.equal(L.textoCantidad(2, "pieza"), "2 piezas");
  assert.equal(L.textoCantidad(1, "lata"), "1 lata");
  assert.equal(L.textoCantidad(3, "lata"), "3 latas");
  assert.equal(L.textoCantidad(1.5, "kg"), "1.5 kg");
  assert.equal(L.textoCantidad(0.333333, "kg"), "0.33 kg");
  assert.equal(L.textoCantidad(2, "l"), "2 l");
});

test("cada pasillo tiene un ícono que existe en js/iconos.js", () => {
  const ctxIconos = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(raiz, "js/iconos.js"), "utf8"), ctxIconos);
  const iconos = vm.runInContext("ICONOS_LUCIDE", ctxIconos);
  const mapa = g("CATEGORIAS_ICONOS");
  for (const id of g("CATEGORIAS_ORDEN_DEFECTO")) {
    assert.ok(mapa[id], "sin ícono: " + id);
    assert.ok(iconos[mapa[id]], "ícono inexistente en iconos.js: " + mapa[id]);
  }
});

test("siguienteCantidad: paso por unidad, sin llegar a 0 ni pasar de 9999", () => {
  const S = (c, u, d) => L.siguienteCantidad(c, u, d);
  assert.equal(S(1, "pieza", 1), 2);
  assert.equal(S(2, "pieza", -1), 1);
  assert.equal(S(1, "pieza", -1), null);       // no baja de 1 pieza
  assert.equal(S(undefined, undefined, 1), 2); // sin cantidad/unidad = 1 pieza
  assert.equal(S(0.5, "kg", 1), 1);
  assert.equal(S(1, "kg", -1), 0.5);
  assert.equal(S(0.5, "kg", -1), null);
  assert.equal(S(2, "l", 1), 2.5);
  assert.equal(S(100, "g", 1), 200);
  assert.equal(S(100, "g", -1), null);
  assert.equal(S(250, "ml", 1), 300);          // fuera de paso: al múltiplo de arriba
  assert.equal(S(250, "ml", -1), 200);         // y al de abajo
  assert.equal(S(0.3, "kg", 1), 0.5);
  assert.equal(S(0.3, "kg", -1), null);        // abajo de 0.3 kg sería 0
  assert.equal(S(1.5, "pieza", 1), 2);
  assert.equal(S(9999, "pieza", 1), null);
  // Sin errores de punto flotante tras muchos toques.
  let c = 0.5;
  for (let i = 0; i < 7; i++) c = S(c, "kg", 1);
  assert.equal(c, 4);
});

test("etiquetaUnidad: explícita y en plural (solo pieza se abrevia)", () => {
  assert.equal(L.etiquetaUnidad(1, "pieza"), "pza");
  assert.equal(L.etiquetaUnidad(2, "pieza"), "pzas");
  assert.equal(L.etiquetaUnidad(1, undefined), "pza");
  assert.equal(L.etiquetaUnidad(3, "paquete"), "paquetes");
  assert.equal(L.etiquetaUnidad(2, "lata"), "latas");
  assert.equal(L.etiquetaUnidad(1, "caja"), "caja");
  assert.equal(L.etiquetaUnidad(1.5, "kg"), "kg");
  assert.equal(L.etiquetaUnidad(2, "docena"), "docenas");
  assert.equal(L.etiquetaUnidad(1, "botella"), "botella");
});

test("agruparArticulos: orden alfabético en español dentro de cada pasillo", () => {
  const nombres = ["zanahoria", "Ñame", "Nopales", "Ácido fólico", "Apio", "pan 10", "Pan 2", "nuez", "Elote", "apio"];
  const arts = {};
  nombres.forEach((n, i) => (arts["-" + String(9 - i)] = { nombre: n, categoria: "verduras", comprado: false }));
  const r = plano(L.agruparArticulos(arts, []))[0].articulos.map((a) => a.nombre);
  // Acentos y mayúsculas no cuentan; ñ va después de n; números por valor; "Apio"/"apio"
  // (mismo nombre) desempatan por llave y salen siempre igual.
  assert.deepEqual(r, ["Ácido fólico", "apio", "Apio", "Elote", "Nopales", "nuez", "Ñame", "Pan 2", "pan 10", "zanahoria"]);
});

test("editor de precios: soloSinPrecio, cantidadParaUnidad y contarSinPrecio", () => {
  const arts = {
    "-1": { nombre: "Leche", categoria: "refris", comprado: true, precio: 28.5 },
    "-2": { nombre: "Crema", categoria: "refris", comprado: true },
    "-3": { nombre: "Queso", categoria: "refris", comprado: false, precio: 0 }, // 0 sí es precio
    "-4": { nombre: "Pinol", categoria: "limpieza", comprado: false },
  };
  const r = plano(L.agruparArticulos(arts, [], { soloSinPrecio: true }));
  assert.deepEqual(r.map((g) => [g.categoria, g.articulos.map((a) => a.nombre)]), [["limpieza", ["Pinol"]], ["refris", ["Crema"]]]);
  assert.equal(L.contarSinPrecio(arts), 2);
  assert.equal(L.contarSinPrecio({}), 0);
  const C = (c, u) => L.cantidadParaUnidad(c, u);
  assert.equal(C(1, "g"), 100);       // 1 pza → 100 g, no 1 g
  assert.equal(C(1, "ml"), 100);
  assert.equal(C(250, "g"), 300);     // al múltiplo de 100 de arriba
  assert.equal(C(1, "kg"), 1);
  assert.equal(C(0.5, "pieza"), 1);   // 0.5 kg → 1 pza
  assert.equal(C(2, "pieza"), 2);
  assert.equal(C(1.2, "kg"), 1.5);
  assert.equal(C(undefined, "lata"), 1);
  assert.equal(C(20000, "pieza"), 9999);
});

test("roles: rolEfectivo y ADMIN_RAIZ igual al de las reglas", () => {
  const ctxR = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(raiz, "js/roles.js"), "utf8"), ctxR);
  const R = (expr) => vm.runInContext(expr, ctxR);
  const generador = fs.readFileSync(path.join(raiz, "scripts/generar-reglas.py"), "utf8");
  assert.equal(R("ADMIN_RAIZ"), /ADMIN_RAIZ = "([^"]+)"/.exec(generador)[1], "mismo correo en roles.js y en las reglas");
  const ef = (nodo, email, ver) => plano(R("rolEfectivo")(nodo, email, ver));
  assert.deepEqual(ef({}, "dmgerardo@gmail.com", true), { rol: "admin", activo: true, esRaiz: true, esAdmin: true, puedeCrear: true, sinNodo: false });
  assert.equal(ef({}, "dmgerardo@gmail.com", false).esAdmin, false, "sin correo verificado no es raíz");
  assert.deepEqual(ef({ rol: "invitado", activo: true }, "x@y.com", true), { rol: "invitado", activo: true, esRaiz: false, esAdmin: false, puedeCrear: false, sinNodo: false });
  assert.deepEqual(ef({ rol: "participante", activo: true }, "x@y.com", true).puedeCrear, true);
  assert.deepEqual(ef({ rol: "admin", activo: false }, "x@y.com", true), { rol: "admin", activo: false, esRaiz: false, esAdmin: false, puedeCrear: false, sinNodo: false });
  assert.equal(ef({}, "x@y.com", true).rol, "invitado", "sin nodo = invitado (aún sin activar)");
  assert.equal(ef({}, "x@y.com", true).activo, false);
  assert.equal(ef({}, "x@y.com", true).sinNodo, true, "sin nodo: aún no se sabe (no mostrar 'desactivada')");
  assert.equal(ef({ rol: "jefe", activo: true }, "x@y.com", true).rol, "invitado");
});

test("copiarArticulos: datos del artículo, sin autoría ajena; todo marcado o igual que la original", () => {
  const orig = {
    "-1": { nombre: "Leche", categoria: "refris", comprado: false, cantidad: 2, unidad: "l", precio: 28.5, notas: "light", agregadoPor: "ana", compradoPor: "ana", plantillaId: "p1", creado: 5 },
    "-2": { nombre: "Pinol", categoria: "limpieza", comprado: true, compradoPor: "ana" },
    "-3": { nombre: "Raro", categoria: "inexistente", comprado: false },
    "-4": { nombre: "", categoria: "refris" },
  };
  const t = plano(L.copiarArticulos(orig, { todosMarcados: true, uid: "yo" }));
  assert.equal(t.length, 3, "se ignoran los que no tienen nombre");
  const leche = t.find((a) => a.nombre === "Leche");
  assert.deepEqual(leche, { nombre: "Leche", cantidad: 2, unidad: "l", categoria: "refris", comprado: true, precio: 28.5, notas: "light", agregadoPor: "yo", compradoPor: "yo" });
  assert.equal(t.find((a) => a.nombre === "Raro").categoria, "especiales", "categoría desconocida → Especiales");
  assert.deepEqual(t.find((a) => a.nombre === "Pinol"), { nombre: "Pinol", cantidad: 1, unidad: "pieza", categoria: "limpieza", comprado: true, agregadoPor: "yo", compradoPor: "yo" });
  const igual = plano(L.copiarArticulos(orig, { todosMarcados: false, uid: "yo" }));
  assert.equal(igual.find((a) => a.nombre === "Leche").comprado, false, "conserva desmarcado");
  assert.equal(igual.find((a) => a.nombre === "Leche").compradoPor, undefined);
  assert.equal(igual.find((a) => a.nombre === "Pinol").comprado, true, "conserva marcado");
  assert.deepEqual(plano(L.copiarArticulos({}, {})), []);
});

// ===== Pasillos personalizados y tabulador como viñeta =====

test("categoriasEfectivas: sin personalizar = los 14; personalizado = ese conjunto, con Especiales siempre", () => {
  assert.equal(Object.keys(plano(L.categoriasEfectivas(undefined))).length, 14);
  assert.equal(Object.keys(plano(L.categoriasEfectivas({}))).length, 14);
  const c = plano(L.categoriasEfectivas({ frutas: { nombre: " Fruta fresca " }, c_ab12: { nombre: "Mascotas" }, "MAL ID": { nombre: "x" }, vacio: { nombre: "  " } }));
  assert.deepEqual(c, { frutas: "Fruta fresca", c_ab12: "Mascotas", especiales: "Especiales" });
});

test("ordenCategoriasEfectivo con pasillos propios: se ordenan por nombre junto con los demás", () => {
  const cats = { especiales: "Especiales", frutas: "Frutas", c_x1: "Mascotas", c_x2: "árboles" };
  assert.deepEqual(plano(L.ordenCategoriasEfectivo(["c_x1"], cats)), ["c_x2", "especiales", "frutas", "c_x1"]);
});

test("validarNombreCategoria: vacío, largo y repetido (sin acentos) se rechazan; renombrarse a sí mismo se permite", () => {
  const cats = { especiales: "Especiales", panaderia: "Panadería", c_x1: "Mascotas" };
  assert.equal(L.validarNombreCategoria("  ", cats, null).ok, false);
  assert.equal(L.validarNombreCategoria("x".repeat(41), cats, null).ok, false);
  assert.equal(L.validarNombreCategoria("panaderia", cats, null).ok, false);
  assert.equal(L.validarNombreCategoria("PANADERÍA", cats, "c_x1").ok, false);
  assert.equal(L.validarNombreCategoria("panaderia", cats, "panaderia").ok, true);
  const v = L.validarNombreCategoria("  Pan   dulce ", cats, null);
  assert.equal(v.ok, true);
  assert.equal(v.nombre, "Pan dulce");
});

test("idNuevaCategoria: solo [a-z0-9_], ≤ 40 y distinto de los existentes", () => {
  const id = L.idNuevaCategoria({});
  assert.match(id, /^[a-z0-9_]{1,40}$/);
  assert.notEqual(L.idNuevaCategoria({ [id]: "x" }), id);
});

test("contarPorCategoria: un pasillo inexistente cuenta en Especiales (ahí se ve)", () => {
  const cats = { especiales: "Especiales", frutas: "Frutas", c_x1: "Mascotas" };
  const art = { a: { nombre: "Manzana", categoria: "frutas" }, b: { nombre: "Croquetas", categoria: "c_x1" }, c: { nombre: "Raro", categoria: "borrado" }, d: { categoria: "frutas" } };
  assert.deepEqual(plano(L.contarPorCategoria(art, cats)), { frutas: 1, c_x1: 1, especiales: 1 });
});

test("escrituraCategorias: primera personalización escribe todo; luego solo lo que cambió; eliminar = null", () => {
  const defecto = plano(L.categoriasEfectivas(undefined));
  // Primera vez (info sin categorias): renombrar Frutas escribe los 14 y el orden.
  const nuevas = Object.assign({}, defecto, { frutas: "Fruta fresca" });
  const c1 = plano(L.escrituraCategorias({}, nuevas, null));
  assert.equal(c1["categorias/frutas/nombre"], "Fruta fresca");
  assert.equal(c1["categorias/verduras/nombre"], "Verduras");
  assert.equal(c1.ordenCategorias.length, 14);
  // Ya personalizada: solo el cambio.
  const info = { categorias: Object.fromEntries(Object.entries(nuevas).map(([k, v]) => [k, { nombre: v }])) };
  const nuevas2 = Object.assign({}, nuevas, { c_x1: "Mascotas" });
  const c2 = plano(L.escrituraCategorias(info, nuevas2, L.ordenCategoriasEfectivo(null, nuevas2).concat([])));
  assert.deepEqual(Object.keys(c2).sort(), ["categorias/c_x1/nombre", "ordenCategorias"]);
  assert.ok(c2.ordenCategorias.includes("c_x1"));
  // Eliminar.
  const sinFarmacia = Object.assign({}, nuevas); delete sinFarmacia.farmacia;
  const c3 = plano(L.escrituraCategorias(info, sinFarmacia, null));
  assert.equal(c3["categorias/farmacia"], null);
  assert.ok(!c3.ordenCategorias.includes("farmacia"));
});

test("importar: un renglón que empieza con tabulador es artículo (con o sin viñeta)", () => {
  const r = plano(L.parsearNotaImportada("Frutas\n\tPlátanos\n\t• Mangos\n\t\tUvas\n  \t- Peras\nVerduras\n\tTomate\nSin tabulador"));
  assert.deepEqual(r.articulos.map((a) => a.nombre + "@" + a.categoria), [
    "Plátanos@frutas", "Mangos@frutas", "Uvas@frutas", "Peras@frutas", "Tomate@verduras"
  ]);
  assert.deepEqual(r.ignorados, ["Sin tabulador"]);
});

test("importar: un renglón con tabulador que se llama como un pasillo sigue siendo artículo", () => {
  const r = plano(L.parsearNotaImportada("Frutas\n\tVerduras"));
  assert.deepEqual(r.articulos.map((a) => a.nombre + "@" + a.categoria), ["Verduras@frutas"]);
});

test("importar: reconoce pasillos renombrados y creados; los alias solo si el destino existe", () => {
  const cats = { especiales: "Especiales", verduras: "Frutas y verduras frescas", c_x1: "Mascotas", c_x2: "Pan" };
  const r = plano(L.parsearNotaImportada("Mascotas\n\tCroquetas\nFrutas y verduras frescas\n\tChile\nPan\n\tBolillo\nCarnes\n\tBistec", cats));
  // "Carnes" → carniceria no existe en esta lista, pero va seguido de un artículo: es un pasillo NUEVO.
  assert.deepEqual(r.articulos.map((a) => a.nombre + "@" + a.categoria), [
    "Croquetas@c_x1", "Chile@verduras", "Bolillo@c_x2", "Bistec@nuevo:carnes"
  ]);
  assert.deepEqual(r.nuevos, [{ clave: "carnes", nombre: "Carnes" }]);
  assert.deepEqual(r.ignorados, []);
});

test("agruparArticulos y copiarArticulos usan los pasillos de la lista", () => {
  const cats = { especiales: "Especiales", c_x1: "Mascotas" };
  const art = { a: { nombre: "Croquetas", categoria: "c_x1", comprado: false } };
  const g = plano(L.agruparArticulos(art, ["c_x1"], { categorias: cats }));
  assert.equal(g[0].nombre, "Mascotas");
  assert.equal(plano(L.copiarArticulos(art, { categorias: cats }))[0].categoria, "c_x1");
});

test("iconoPasillo/clasePasillo: los creados usan 'tag' y un color existente, estable", () => {
  assert.equal(L.iconoPasillo("frutas"), "apple");
  assert.equal(L.iconoPasillo("c_abc"), "tag");
  assert.equal(L.clasePasillo("frutas"), "pasillo-frutas");
  const c = L.clasePasillo("c_abc");
  assert.equal(c, L.clasePasillo("c_abc"));
  assert.ok(g("CATEGORIAS_ORDEN_DEFECTO").map((x) => "pasillo-" + x).includes(c));
  assert.notEqual(c, "pasillo-especiales");
});

test("favoritos: soloFavoritos filtra, y duplicar conserva la estrella", () => {
  const art = { a: { nombre: "Leche", categoria: "refris", favorito: true }, b: { nombre: "Queso", categoria: "refris" } };
  assert.deepEqual(plano(L.agruparArticulos(art, null, { soloFavoritos: true }))[0].articulos.map((x) => x.nombre), ["Leche"]);
  assert.equal(L.agruparArticulos(art, null, {})[0].articulos.length, 2);
  const copia = plano(L.copiarArticulos(art, {}));
  assert.deepEqual(copia.map((c) => [c.nombre, c.favorito]), [["Leche", true], ["Queso", undefined]]);
});

test("fotos.js: urlDeFotoValida acepta solo https y recorta espacios", () => {
  const ctxF = vm.createContext({ URL });
  vm.runInContext(fs.readFileSync(path.join(raiz, "js/fotos.js"), "utf8"), ctxF);
  const v = (t) => vm.runInContext("urlDeFotoValida(" + JSON.stringify(t) + ")", ctxF);
  assert.equal(v("  https://sitio.com/a b.jpg "), "https://sitio.com/a%20b.jpg");
  for (const malo of ["http://sitio.com/a.jpg", "javascript:alert(1)", "data:image/png;base64,AAA", "sitio.com/a.jpg", "", null, "https://x.com/" + "a".repeat(1000)]) {
    assert.equal(v(malo), null, String(malo).slice(0, 30));
  }
});

test("importar: encabezados desconocidos seguidos de artículos crean pasillos nuevos (nota del usuario)", () => {
  const nota = [
    "Alimentos Fríos", "*Pollo ", "*Pescado ", "*Queso menonita 1kg", "",
    "Alimentos empacados", "*Vainilla de Papantla", "*Cocoa", "",
    "Cuidado personal", "*Jabones Dove", "*Shampoo", "",
    "Farmacia", "*Omega 3", "",
    "Limpieza", "*Detergente ropa", "",
    "Varios", "*Pijamas", "",
  ].join("\n");
  const r = plano(L.parsearNotaImportada(nota));
  assert.deepEqual(r.nuevos.map((n) => n.nombre), ["Alimentos Fríos", "Alimentos empacados", "Varios"]);
  const porCat = {};
  for (const a of r.articulos) porCat[a.categoria] = (porCat[a.categoria] || 0) + 1;
  assert.deepEqual(porCat, { "nuevo:alimentos frios": 3, "nuevo:alimentos empacados": 2, personal: 2, farmacia: 1, limpieza: 1, "nuevo:varios": 1 });
  assert.deepEqual(r.ignorados, []);
  assert.equal(r.articulos[0].nombre, "Pollo"); // "*Pollo " con espacio final y sin espacio tras el asterisco
});

test("importar: una nota bajo un encabezado conocido, o un título sin artículos, NO crean pasillos", () => {
  const r = plano(L.parsearNotaImportada("Mi título\nExplicación\nEspeciales\nponer compras de única ocasión\n*Regalo\n"));
  assert.deepEqual(r.nuevos, []);
  assert.deepEqual(r.articulos.map((a) => a.nombre + "@" + a.categoria), ["Regalo@especiales"]);
  assert.deepEqual(r.ignorados, ["Mi título", "Explicación", "poner compras de única ocasión"]);
});

// ===== Comandos =====
const catsDef = () => g("categoriasEfectivas(null)");
const artsCmd = () => ({
  a1: { nombre: "Leche", categoria: "refris", comprado: false, cantidad: 1, unidad: "l" },
  a2: { nombre: "Tomate", categoria: "verduras", comprado: true, cantidad: 1, unidad: "kg" },
  a3: { nombre: "Cebolla", categoria: "verduras", comprado: false },
  a4: { nombre: "Aceite", categoria: "condimentos_aceites", comprado: true },
  a5: { nombre: "Aceite", categoria: "abarrotes", comprado: true }
});
const planear = (texto, arts = artsCmd()) => { ctx.__t = texto; ctx.__a = arts; ctx.__c = catsDef(); return plano(g("planificarComandos(__t, __a, __c)")); };

test("comandos: parsea, ignora comentarios/cercas y reporta los renglones malos", () => {
  ctx.__c = catsDef();
  ctx.__t = "```\n# menú\nLIMPIAR\n\ncomprar | leche | 2 | litros\nCREAR | Chayote | | | Verduras | para caldo\nCREAR | X | 1 | pieza\nCOMPRAR | Y | -1\nCOMPRAR | Y | 1 | rollos\nBAILAR | Y\nQUITAR | Z | Pasillo Inexistente\nCOMPRAR |\n```";
  const r = plano(g("parsearComandos(__t, __c)"));
  assert.deepEqual(r.map((c) => c.tipo || "error"), ["limpiar", "comprar", "crear", "error", "error", "error", "error", "error", "error"]);
  assert.equal(r[1].unidad, "l");
  assert.equal(r[1].cantidad, 2);
  assert.equal(r[2].categoria, "verduras");
  assert.equal(r[2].notas, "para caldo");
  assert.match(r[3].error, /pasillo/); // CREAR sin pasillo
  assert.match(r[4].error, /cantidad/);
  assert.match(r[5].error, /unidad/);
  assert.match(r[6].error, /desconocido/);
  assert.match(r[7].error, /no existe en esta lista/);
  assert.match(r[8].error, /nombre/);
  assert.deepEqual(r.map((c) => c.linea).slice(0, 3), [3, 5, 6], "números de renglón del texto original");
});

test("comandos: LIMPIAR + COMPRAR deja solo lo pedido, con cantidad y unidad, y solo las diferencias", () => {
  const p = planear("LIMPIAR\nCOMPRAR | leche | 2 | l\nCOMPRAR | CEBOLLA | 3\nCOMPRAR | tomate | 1,5 | kg");
  assert.equal(p.errores, 0);
  assert.equal(p.limpiados, 2); // Leche y Cebolla estaban pendientes
  assert.equal(p.porComprar, 3);
  // Leche: pendiente→limpiada→pendiente (sin cambio de estado), cantidad 1→2.
  assert.deepEqual(p.cambios.a1, { cantidad: 2 });
  assert.deepEqual(p.cambios.a3, { cantidad: 3 });
  assert.deepEqual(p.cambios.a2, { comprado: false, cantidad: 1.5 });
  assert.equal(p.cambios.a4, undefined);
});

test("comandos: CREAR entra marcado; con COMPRAR posterior queda por comprar en UN solo objeto", () => {
  const p = planear("CREAR | Chayote | 4 | pieza | Verduras | caldo\nCOMPRAR | chayote | 5\nCREAR | Sal | 1 | kg | Abarrotes");
  assert.equal(p.errores, 0);
  assert.deepEqual(p.nuevos, [
    { nombre: "Chayote", cantidad: 5, unidad: "pieza", categoria: "verduras", comprado: false, notas: "caldo" },
    { nombre: "Sal", cantidad: 1, unidad: "kg", categoria: "abarrotes", comprado: true }
  ]);
  assert.equal(p.creados, 2);
  assert.deepEqual(p.cambios, {});
});

test("comandos: errores de coincidencia (no existe + sugerencia, ambiguo, duplicado) y no abortan el resto", () => {
  const p = planear("COMPRAR | tomates\nCOMPRAR | aceite\nCOMPRAR | Aceite | 1 | l | Abarrotes\nCREAR | Cebolla | 1 | pieza | Verduras\nCOMPRAR | Leche");
  assert.deepEqual(p.lineas.map((l) => l.ok), [false, false, true, false, true]);
  assert.match(p.lineas[0].mensaje, /¿quisiste decir «Tomate»\?/);
  assert.match(p.lineas[1].mensaje, /varios pasillos/);
  assert.match(p.lineas[3].mensaje, /ya existe/);
  assert.equal(p.errores, 3);
  assert.deepEqual(p.cambios.a5, { comprado: false, unidad: "l" }, "cantidad 1 ya era la implícita");
  assert.deepEqual(p.cambios.a1, undefined, "Leche ya estaba pendiente con 1 l: sin cambios");
});

test("comandos: QUITAR y cambio de unidad ajusta la cantidad al paso", () => {
  const p = planear("QUITAR | leche\nCOMPRAR | Cebolla | | g");
  assert.deepEqual(p.cambios.a1, { comprado: true });
  assert.deepEqual(p.cambios.a3, { cantidad: 100, unidad: "g" }, "1 pieza → 100 g (mínimo de la unidad)");
});

test("comandos: el prompt trae sintaxis, pasillos y el catálogo con sus datos básicos", () => {
  ctx.__o = { nombreLista: "Súper", articulos: artsCmd(), categorias: catsDef(), orden: g("ordenCategoriasEfectivo(null, categoriasEfectivas(null))") };
  const t = g("generarPromptComandos(__o)");
  for (const s of ["COMPRAR | nombre | cantidad | unidad | pasillo", "CREAR | nombre", "LIMPIAR", "QUITAR | nombre", "PREGÚNTAME", "UN SOLO bloque de código", "Leche | Refris | l | 1 | POR COMPRAR", "Tomate | Verduras | kg | 1 | ya lo tengo", "Catálogo actual (5 artículos)"]) {
    assert.ok(t.includes(s), "falta: " + s);
  }
  assert.ok(t.includes("pieza, kg, g, l, ml, paquete, caja, bolsa, lata, botella, docena"));
  assert.ok(t.includes("Abarrotes, Botanas y semillas"), "pasillos de la lista, alfabéticos");
  ctx.__o.articulos = {};
  assert.ok(g("generarPromptComandos(__o)").includes("la lista está vacía"));
});

test("usuariosParaAgregar: excluye miembros, a mí y cuentas desactivadas; filtra sin acentos; orden alfabético", () => {
  const usuarios = {
    yo: { nombre: "Yo Mismo", email: "yo@x.com" },
    a: { nombre: "Ñandú Pérez", email: "nandu@x.com" },
    b: { nombre: "Ana Álvarez", email: "ana@x.com" },
    c: { nombre: "Carlos", email: "carlos@x.com" },
    d: { nombre: "Dora Inactiva", email: "dora@x.com" },
    e: { nombre: "Zoe", email: "zoe@x.com" },
    roto: null,
  };
  const miembros = { yo: { rol: "dueno" }, c: { rol: "editor" } };
  const activo = (uid) => uid !== "d";
  const todos = plano(L.usuariosParaAgregar(usuarios, miembros, "", activo, "yo"));
  assert.deepEqual(todos.map((u) => u.uid), ["b", "a", "e"], "sin yo, sin miembros (c), sin inactivos (d); Ana, Ñandú, Zoe");
  assert.deepEqual(plano(L.usuariosParaAgregar(usuarios, miembros, "alvarez", activo, "yo")).map((u) => u.uid), ["b"], "apellido sin acento");
  assert.deepEqual(plano(L.usuariosParaAgregar(usuarios, miembros, "NANDU@", activo, "yo")).map((u) => u.uid), ["a"], "por correo y mayúsculas");
  assert.deepEqual(plano(L.usuariosParaAgregar(usuarios, miembros, "carlos", activo, "yo")), [], "un miembro no aparece aunque coincida");
  assert.deepEqual(plano(L.usuariosParaAgregar(null, null, "", activo, "yo")), []);
});
