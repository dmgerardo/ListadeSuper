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
