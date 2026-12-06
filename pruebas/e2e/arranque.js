// Guardián de arranque (js/arranque.js): si Firebase no carga o el login no responde, la página
// muestra el motivo en vez de quedarse en blanco con solo la versión.
// Uso: python3 pruebas/e2e/servidor.py &  y  node pruebas/e2e/arranque.js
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
const mock = fs.readFileSync(path.join(__dirname, "mock-firebase.js"), "utf8");

(async () => {
  const browser = await chromium.launch();

  // 1. El SDK de Firebase no carga (bloqueado): aparece el aviso con el motivo y los dos botones.
  for (const pagina of ["index.html", "lista.html?lista=x", "usuarios.html", "unirse.html"]) {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 800 } });
    await ctx.route(/gstatic\.com\/firebasejs\//, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(BASE + "/" + pagina);
    await page.waitForSelector('[role="alert"] .titulo-vacio', { timeout: 5000 });
    assert.match(await page.textContent('[role="alert"]'), /No se pudo cargar Firebase/, pagina);
    assert.match(await page.textContent(".diagnostico-arranque"), /No cargó https:\/\/www\.gstatic\.com\/firebasejs\//, pagina);
    assert.equal(await page.locator('[role="alert"] button').count(), 2, pagina);
    console.log("  ok: " + pagina + " muestra el aviso sin Firebase");
    await ctx.close();
  }

  // 2. Con Firebase simulado y sesión, NO aparece el aviso.
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 800 } });
  await ctx.addInitScript(() => {
    window.__USUARIO_MOCK = { uid: "u1", displayName: "Prueba", email: "dmgerardo@gmail.com", emailVerified: true, photoURL: "" };
  });
  await ctx.route(/gstatic\.com\/firebasejs\//, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*app-compat/, (r) => r.fulfill({ contentType: "text/javascript", body: mock }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/index.html");
  await page.waitForSelector("h1");
  await page.waitForTimeout(500);
  assert.equal(await page.locator('[role="alert"]').count(), 0);
  console.log("  ok: con Firebase no aparece el aviso");

  // 3. Modo de conexión compatible: ?conexion=lp lo activa y se recuerda; ?conexion=auto lo apaga.
  const lp = () => page.evaluate(() => window.__LP === true);
  await page.goto(BASE + "/index.html");
  assert.equal(await lp(), false, "por omisión NO fuerza long polling");
  await page.goto(BASE + "/index.html?conexion=lp");
  assert.equal(await lp(), true, "?conexion=lp lo activa");
  await page.goto(BASE + "/index.html");
  assert.equal(await lp(), true, "se recuerda en localStorage");
  await page.goto(BASE + "/index.html?conexion=auto");
  assert.equal(await lp(), false, "?conexion=auto lo apaga");
  console.log("  ok: modo de conexión compatible (activar, recordar, apagar)");

  await browser.close();
  console.log("Arranque: todo bien");
})().catch((e) => { console.error(e); process.exit(1); });
