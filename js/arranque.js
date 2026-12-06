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
