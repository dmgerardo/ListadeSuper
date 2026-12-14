# Próxima sesión

> Si eres una sesión nueva de Claude Code (incluida una corriendo en la nube): lee primero
> `AGENTS.md` completo (invariantes técnicas), y este archivo completo antes de tocar
> código. `PROYECTO_INICIAL.md` es el documento de producto original — ya no es la fuente
> de verdad técnica (esa es `AGENTS.md`), pero sigue teniendo el detalle completo de cada
> fase y el modelo de datos.

## Estado actual: v21 en `main` (2026-10-06); verificar el deploy en GitHub Actions

- Sitio: **https://pilo-compras.web.app** (proyecto Firebase `pilo-compras`, RTDB `us-central1`).
  Cada push a `main` despliega Hosting + reglas (GitHub Actions; la corrida 17, la de v19,
  terminó en `success`).
- Rama de trabajo: `claude/youthful-dijkstra-fo1zpw`. Flujo acordado con el usuario: commit,
  push a la rama y push directo a `main` (`git push origin HEAD:main`), **sin PR**.
- Pruebas al cierre de v19, todas en verde: lógica 17/17 (`node --test pruebas/*.test.js`),
  reglas 34/34 en el emulador (`cd pruebas/reglas && npm test`), contraste 96 parejas sin
  fallas (`node pruebas/contraste.js`), E2E `flujo-compra.js` y `multiusuario.js` a
  390/320/1280 px en claro y oscuro. Cómo correrlas: `pruebas/README.md`.

## Qué se hizo, por versión (más reciente primero)

- **v33 — fotos de Google de los miembros**: reporte "solo se ven las fotos de algunos". Causa (verificada en el
  código, no en datos reales): `miembros/{uid}` nunca guardaba la foto; la fila de avatares la tomaba de
  `presencia` (solo quien está conectado) y la hoja "Miembros" no la usaba. Corregido: la foto se guarda al crear la
  lista y al unirse, y cada miembro repone la suya al abrir la lista (regla nueva: actualizar MI nodo de miembro sin
  cambiar mi rol); la hoja usa también la de presencia; una foto que no carga cae a iniciales (Miembros y Usuarios).
  **Nota:** la "G" rosa de la captura es el avatar de letra que Google pone a las cuentas sin foto; no es un fallo.
  Los miembros antiguos aparecen con foto cuando abren la lista una vez con la v33.
- **v32 — agregar miembros sin invitación** (hoja "Miembros", `js/vista-miembros.js`): "Agregar a un usuario
  registrado" → buscador por nombre/correo sobre `usuarios/` (excluye miembros, a uno mismo y cuentas desactivadas;
  lógica pura `usuariosParaAgregar` en `logica-articulos.js`) → "Agregar" escribe UNA multi-ruta (`miembros/{uid}` como
  editor + `listasDeUsuario/{uid}/{lista}`). **Sin cambio de reglas**: ya permitían al dueño dar de alta editores.
  **Decisión de privacidad (revisable):** la opción solo aparece al dueño que es administrador de la app, porque
  `usuarios/` y `roles/` solo los leen administradores; abrirlas a cualquier dueño expondría correos de todos.
  Pruebas: lógica (39), reglas (41, 2 nuevas), `multiusuario.js` (agregar/filtrar/quitar; un editor sin admin no la ve).
- **v31 — modo de conexión compatible (long polling)**: con v30 el iPhone afectado abre
  `https://pilo-compras-default-rtdb.firebaseio.com/.json` ("Permission denied" ⇒ el host sí es alcanzable por HTTPS) y
  aun así la app no lee (misma tarjeta, también tras cambiar de red). Hipótesis (NO confirmada): el WebSocket se queda
  colgado y el SDK espera 30 s (`3e4` en firebase-database-compat 10.14.1) antes de usar el camino alterno.
  `db.js`: si `localStorage.conexionLP === "1"` llama `firebase.database().INTERNAL.forceLongPolling()` (existe en el
  compat 10.14.1; debe ir antes del primer ref). `version.js`: si en 10 s no hay `.info/connected` y hay red, lo activa
  UNA vez y recarga; tocar la versión lo desactiva. A mano: `?conexion=lp` / `?conexion=auto`.
  **Siguiente paso:** que esa persona abra la liga con `&conexion=lp` y reporte; si tampoco, la causa es otra.
- **v30 — diagnóstico de conexión con la base**: la captura de v29 mostró "sin respuesta en 10 s leyendo
  invitaciones/…" en el iPhone afectado. Lectura: la tarjeta "Revisando" solo salió porque el rol venía de la caché
  local (localStorage), no del servidor ⇒ ese dispositivo NO logra abrir la conexión con Realtime Database
  (firebaseio.com), aunque el login (Auth) sí funciona. **Causa de red NO confirmada** (VPN, Relay privado, filtro de
  contenido, red). `version.js`: el punto de la barra ahora usa `.info/connected` (rojo si el servidor no responde
  tras 8 s); `pagina-unirse.js` lo dice en el aviso. Prueba pendiente en el iPhone: abrir
  https://pilo-compras-default-rtdb.firebaseio.com/.json en Safari (debe mostrar "Permission denied").
- **v29 — invitación atascada en "Revisando la invitación…" (iPhone)**: tras reinstalar la app y reenviar la liga,
  `unirse.html` se quedó en esa tarjeta (captura del usuario, v28). **Causa NO confirmada**: las reglas permiten leer
  `invitaciones/$codigo` y `listasDeUsuario/$uid` a cualquier sesión, y un error mostraría otra tarjeta, así que lo
  que encaja es una lectura que nunca responde. `pagina-unirse.js` ahora lee con límite de 10 s y la tarjeta de error
  muestra el motivo (código/mensaje de Firebase). **Siguiente paso:** pedir captura de lo que muestre ahora.
- **v28 — página en blanco en iPhone (app anclada)**: reporte de un iPhone que solo mostraba la barra con la versión.
  **Causa NO confirmada** (no se pudo reproducir; en el iPhone del usuario funciona). La hipótesis que encaja con el
  síntoma: `#app` queda vacío porque el SDK de Firebase (gstatic.com, nunca cacheado por el SW) no cargó, o porque el
  login/lectura de perfil nunca respondió; la barra de versión sí pinta porque no depende de Firebase. Cambios:
  `js/arranque.js` (guardián, primer script de index/lista/usuarios/unirse: pantalla con el motivo + los errores
  capturados + Reintentar / Limpiar caché) y `requerirSesion` con tiempo límite de 8 s en perfil/rol. Prueba nueva
  `pruebas/e2e/arranque.js`. **Siguiente paso:** pedir a esa persona una captura de la pantalla de aviso (trae el motivo).
  Nota: `flujo-compra.js` falla en esta sesión en "título justo debajo del índice" (14b, 390 px) también SIN estos
  cambios; no está relacionado, pendiente de investigar.
- **Prompt para una app nueva** (`PROMPT_NUEVA_APP.md`, sin cambio de versión de la app): reglas, estándares y,
  en los Anexos A/B, el código real de la infraestructura (firebase.json, sw.js, db.js, auth.js, render-utils.js,
  CSS base, scripts, workflow, mock, contraste, reglas...). Se genera con `scripts/prompt-nueva-app/armar.py`
  (prosa en `prosa.md`). Verificado extrayendo los anexos a una carpeta limpia: sintaxis, contraste (68 parejas, 0
  fallas), generador de reglas + 3 pruebas en el emulador, prueba de navegador del esqueleto en 3 anchos (sin errores de
  CSP) y el hook de versión. Eso encontró un fallo real (`generar-iconos.py` asumía que `icons/` existía), ya corregido.
  **NO probado:** que una sesión nueva de Claude Code lo siga bien de punta a punta, ni el despliegue real a Firebase.
- **v27 — consola "Comandos"** (`js/vista-comandos.js`; lógica en `logica-articulos.js`:
  `parsearComandos`, `planificarComandos`, `generarPromptComandos`). Botón "Comandos" en Artículos:
  (1) "Copiar prompt para Claude" deja en el portapapeles la sintaxis + pasillos + catálogo de la lista
  (nombre | pasillo | unidad | cantidad | estado) para una sesión de Claude que ya tiene el menú; Claude
  puede preguntar dudas y debe responder con UN bloque de comandos; (2) caja para pegarlos, vista previa por
  renglón y Ejecutar (UNA multi-ruta con actividad; Deshacer). Comandos: `LIMPIAR`, `COMPRAR | nombre |
  cantidad | unidad | pasillo`, `CREAR | nombre | cantidad | unidad | pasillo | notas` (entra marcado),
  `QUITAR | nombre | pasillo`. Se aplican en orden; nombre exacto sin acentos/mayúsculas; ambiguo = error;
  los renglones con error se omiten (el botón lo dice). Probado: lógica (38), reglas (39, nueva prueba de
  la escritura multi-ruta), `pruebas/e2e/comandos.js` (portapapeles real, vista previa, ejecutar, Deshacer).
  **NO probado:** el prompt con una sesión real de Claude (calidad de las coincidencias), el portapapeles en iPhone.
- **v22 (ajustes) —** importar crea pasillos nuevos a partir de los encabezados desconocidos; la miniatura va antes del precio (es un `<span>` dentro del botón de editar, no un botón).
- **v22 — fotos de artículos** (`js/fotos.js`, `storage.rules`). Storage ya está activo y sus
  reglas se publicaron desde el workflow (log del intento 2 de la corrida 21: "released rules
  storage.rules"; la cuenta `github-actions-deploy` tiene Firebase Admin + Storage Admin). El paso
  "Publicar reglas de Storage" es `continue-on-error`: "success" no prueba nada, hay que leer su log.
  Probado: navegador con Storage SIMULADO (`pruebas/e2e/fotos.js`), reglas de la base (38).
  **NO probado:** una subida real a Storage desde la app, el comportamiento de `storage.rules`
  (no hay emulador de Storage en las pruebas) ni el portapapeles en un iPhone real.
- **v21 — pasillos en orden alfabético** (lista, índice, hoja Pasillos y desplegables). El orden manual
  (`info.ordenCategorias`) quedó sin uso.
- **v20 — pasillos, agregar y favoritos** (pedidos del usuario; ver `AGENTS.md` §2):
  - Hoja "Pasillos" (Toda la lista): renombrar, crear y eliminar vacíos con Deshacer; datos en
    `info.categorias` (regla nueva con 3 casos en el emulador). Se copian al duplicar.
  - Importar reconoce los pasillos de la lista y toma el tabulador como viñeta.
  - Agregar un artículo nuevo abre el formulario sin pasillo preelegido; "+" por pasillo.
  - Formulario reordenado, sin cantidad. Estrella de favorito + filtro.
  - Pruebas: lógica 29, reglas 37, `pruebas/e2e/pasillos.js` nuevo, `flujo-compra` y
    `multiusuario` actualizados (agregar ahora abre formulario). **Sin probar en el sitio real.**
  Flujo acordado: al terminar cada cambio, commit + push a la rama + push a `main` (sin PR).

- **v19 — duplicar una lista.** En "Nueva lista" → "Copiar artículos de" (las listas del
  usuario) y "Los artículos copiados entran": todos marcados (por defecto, igual que al
  importar) o igual que en la original. El nombre sugerido es "X (copia)". Se copian nombre,
  cantidad, unidad, pasillo, precio, notas y el orden de pasillos. No se copian miembros,
  actividad ni autoría (`copiarArticulos` en `js/logica-articulos.js`). Lista + artículos van
  en UNA escritura multi-ruta (`_escribirListaNueva` en `js/vista-listas.js`). Hay una rama
  nueva en las reglas de `articulos` que solo lo permite cuando creas tu propia lista en esa
  misma escritura (3 casos en el emulador).
- **v18 —**
  - Sección "Marcaste hace poco" con Regresar en Por comprar (lo marcado por ti en los
    últimos 15 min, tomado del registro de actividad).
  - Un formulario con cambios ya no se cierra al tocar fuera ni con Escape: pregunta Guardar /
    Descartar / Seguir editando. Hay pila de modales.
  - (X) para limpiar la búsqueda.
- **v17 — multiusuario.**
  - Roles de la app: admin raíz `dmgerardo@gmail.com` + admins por rol, participante,
    invitado, activo/desactivado. Pantalla `usuarios.html`.
  - Invitaciones por liga (1 uso, 7 días) con `unirse.html`.
  - Los editores pueden todo menos eliminar la lista; eliminar la lista es solo del dueño.
  - Registro temporal de actividad (24 h) con avisos dentro de la app ("Ana marcó Leche"),
    presencia "en la lista ahora", "por Ana", y (+/−) por transacción.
  - Ver `AGENTS.md` §2/§3/§6.
- **v16 — login en la app anclada del iPhone.** `authDomain` = dominio de la app y CSP solo
  en documentos. El usuario agregó `https://pilo-compras.web.app/__/auth/handler` al cliente
  OAuth y **confirmó que ya funciona**.
- **v15 —**
  - "Comprar" y "Artículos" pasaron a la barra inferior.
  - El índice de pasillos va arriba, fijo, con el pasillo actual resaltado.
- **v14 —**
  - Orden alfabético dentro de cada pasillo.
  - Editor rápido "Unidades y precios" (en "Artículos").
- **v13 —** selector de apariencia Sistema/Claro/Oscuro en "Mi cuenta".
- **v11 —** rediseño "Mercado fresco" (Fase 2.1). Ver `AGENTS.md` §3b (tokens, íconos,
  colores por pasillo) y §3c (**lenguaje visual obligatorio para las fases siguientes**).
- **v10 —** Fase 2 (artículos):
  - Campo rápido que busca y agrega ("2 kg tomate").
  - Formulario de artículo.
  - Importar desde una nota (todo entra marcado, reimportar no duplica).
  - Marcar todo, con Deshacer.
  - Total estimado.

## Cómo usa la app el usuario (define el diseño)

Viene de una nota de Notas del iPhone (copia en `pruebas/nota-ejemplo.txt`, 171 artículos en
14 secciones). La lista es fija y se reutiliza:

- **Dato: comprado:true = ya lo tengo; false = por comprar. En "Comprar" la casilla marca lo que tomas; en "Artículos" la casilla va INVERTIDA (marcada = hay que comprarlo).**
- En casa desmarca lo que falta ("Artículos").
- En la tienda marca lo que va tomando ("Comprar", la vista por defecto). Lo marcado
  desaparece de la vista y se puede deshacer.

Lo marcado se ve en color suave, **no tachado**. No hay sección "En el carrito".

## Pendiente de probar (el usuario, en el sitio real — esta sesión no puede abrirlo)

La política de red del entorno en la nube bloquea `pilo-compras.web.app`. Lo desplegado lo
verifica el usuario.

1. **Duplicar (v19):** recargar hasta ver v19 → Mis listas → (+) → elegir una lista en
   "Copiar artículos de" → revisar que llegan los artículos con precio, unidad y pasillo, y
   que se respeta el modo marcado / igual que la original.
2. **Multiusuario real con dos cuentas de Google en dos teléfonos.** Revisar:
   - la invitación;
   - los avisos "X marcó…" y su latencia;
   - "Marcaste hace poco";
   - la presencia al bloquear la pantalla del iPhone.

   Las pruebas actuales usan el emulador (reglas) y Firebase simulado (UI).
3. La pantalla de usuarios (`usuarios.html`): autorizar a un invitado para que pueda crear
   listas, nombrar otro admin y desactivar a alguien.

## Pendientes conocidos (solo si el usuario los pide)

- **Fase 3 (favoritos/frecuentes/plantillas, `PROYECTO_INICIAL.md` §10): PREGUNTARLE ANTES
  de construir** qué necesita de verdad. Con su modelo de uso (la lista ES su catálogo fijo),
  y ahora que existe duplicar lista, puede que pesen poco. Ojo: Favoritos y Plantillas
  salieron de la barra en v15 porque no cabían; si regresan, hay que decidir dónde van.
- **Transferir la propiedad** de una lista: no existe (solo el dueño la elimina).
- **SDK de Firebase:** la app usa `10.14.1`; la más reciente en npm es `12.19.0`
  (2026-10-06). Actualizar es un cambio aparte, con pruebas.
- **"Mis listas" como en la maqueta (B3):** tarjeta héroe de la lista más reciente + cuadrícula
  de 2 columnas. Necesita leer los artículos de cada lista.
- **Reordenar pasillos por lista:** `info.ordenCategorias` ya existe y se copia al duplicar;
  falta la pantalla.
- **Presencia sin conexión:** se cachea en `localStorage`, así que sin conexión puede mostrar
  a alguien "en la lista" de la última vez.
- **Íconos de `icons/*.png`:** placeholder.

## Decisiones ya tomadas con el usuario (no volver a preguntar)

- **Nombre y proyecto:**
  - Nombre visible: **ListadeCompras**. El repo sigue siendo `ListadeSuper`.
  - Firebase `pilo-compras`, RTDB `us-central1`.
- **Categorías:** las 14 de su nota, en su orden: especiales, frutas_temporada, frutas,
  verduras, carniceria, salchichoneria, refris, condimentos_aceites, abarrotes,
  botanas_semillas, panaderia, limpieza, personal, farmacia. "Especiales" es el cajón; no hay
  "Otros".
- **Unidades:** pieza, kg, g, l, ml, paquete, caja, bolsa, lata, botella, docena.
- **Importar y vistas:**
  - Al importar, todo entra marcado.
  - La vista por defecto es "Comprar" y se recuerda por dispositivo.
- **Duplicar:** por defecto todo entra marcado; se puede elegir "igual que en la original".
- **Favoritos/plantillas y moneda:**
  - Favoritos y plantillas son **por lista**.
  - Moneda MXN.
- **Invitaciones:** caducan en 7 días y son de un solo uso.
- **Roles:**
  - Admin raíz `dmgerardo@gmail.com`, con la posibilidad de nombrar más admins.
  - Un invitado sin autorizar SÍ puede unirse y editar las listas a las que lo invitan, pero
    no crear listas.
  - Los editores pueden todo menos eliminar la lista (pueden quitar a miembros que no sean el
    dueño).
- **Avisos:** dentro de la app, no push. Hay un registro temporal (24 h) de quién marcó qué.
- **Forma de trabajo:**
  - UI, comentarios, commits y docs en español.
  - Las decisiones de producto se le preguntan con opciones.
  - Respuestas concretas y verificables.

## Lecciones (detalle en `AGENTS.md` §6)

- **Infraestructura de pruebas:**
  - La CSP y las cabeceras solo existen en Firebase Hosting. `pruebas/e2e/servidor.py` las
    reproduce desde `firebase.json`; úsalo siempre en E2E.
  - `firebase emulators:exec` falla detrás del proxy. Usa `pruebas/reglas/correr.js`, que
    lanza el jar directo.
  - No uses `pkill -f`: mata la propia shell.
- **Reglas de la base:**
  - Se GENERAN con `scripts/generar-reglas.py`; nunca edites `database.rules.json` a mano.
  - En escrituras multi-ruta, `root`/`data` son el estado VIEJO.
  - `.validate` no corre al borrar.
- **Versión y Service Worker:**
  - El hook `.githooks/pre-commit` sube `APP_VERSION`; requiere `git config core.hooksPath
    .githooks`.
  - El Service Worker cachea por versión.
