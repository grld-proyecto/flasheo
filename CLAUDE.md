# Proyecto: Montaje Ligero

Editor de video estilo CapCut para una PC dedicada a renderizar. La interfaz corre en
el navegador (ventana de app de Edge/Chrome); un servidor Node local hace de motor con
FFmpeg. Sin Electron. Para editores novatos y profesionales (modo Guiado / Pro).
Autor: **Grld**. Obra **MTJ-34763688E3DE**. © 2026. Versión actual: **1.9**.

## Stack
- Node.js (sin dependencias de npm) + FFmpeg nativo. Interfaz: HTML/CSS/JS a mano.
- Se empaqueta para Windows x64: node.exe (OpenJS, firmado) + ffmpeg.exe (gyan/BtbN) + la app.
- Fuentes Inter locales (nada de Google Fonts). Idioma de la interfaz y del usuario: español.

## Comandos
- Empaquetar: `/home/claude/ligero/build.sh <versión>` → copia código, genera `integridad.json`
  (SHA-256 de `app/`), `HUELLAS-SHA256.txt` y el zip en `/home/claude/MontajeLigero-<v>-Windows-x64.zip`.
- Pruebas (desde `/home/claude/real`, con FFmpeg del sistema y Playwright de `/home/claude/desk/node_modules`):
  - `node lig_full.js` — interfaz completa en Chromium contra el **paquete** (`/home/claude/ligbuild/MontajeLigero/app/server.js`). ~123 comprobaciones.
  - `node lig_sec.js` — 45 pruebas de seguridad (servidor fuente o paquete).
  - `node lig_mejoras.js` — filtros de limpieza/mejora. `lig_bench.js` + PSNR — copia/paralelo/normal.
- Antes de cada prueba: `pkill -f "server.js"; sleep 1` y borrar los `/tmp/lt_*`, `/tmp/lig_*` de esa prueba.

## Estructura del código
- `server.js` — Node, escucha solo en 127.0.0.1. Sirve la interfaz, valida todo, lanza FFmpeg
  y whisper. Arma los comandos de FFmpeg (el navegador nunca manda argumentos).
- `render.js` — `render(job, cb)` con tres vías: `copia` (solo cortes, `-c copy`), `paralelo`
  (tramos de video en paralelo + audio AAC aparte, unión con concat), `normal`. Prioridad con `os.setPriority`.
- `cifrado.js` — `Lock(DATA)`: candado por contraseña + atado a la máquina (ver Seguridad).
- `web/index.html` — interfaz + todo el CSS (incluye temas `:root[data-tema=…]` y el sprite de íconos).
- `web/app.js` — toda la lógica de la interfaz. `VERSION`, `LIGERO`, `OBRA`, `AUTOR`.
- `web/bridge.js` — implementa `window.montajeDesktop` por HTTP (solo en Ligero). Pantalla `#gate`.
- `web/exporter.js` — proyecto → `filter_complex` + argumentos de FFmpeg (compartido server/cliente).
- `whisper/` — vacía salvo `LEEME-whisper.txt`; el usuario pone ahí `whisper-cli.exe` + modelo `.bin`.

## Modelo de datos
`P = {name, ratio, bg, fps, tracks[{id,kind:video|text|audio,main,hidden,muted,locked,name}],
clips[{id,trackId,kind,mediaId,start,in,out,speed,volume,opacity,x,y,scale,rot,fit,
f:{bright,contrast,sat,hue,gray,sepia,blur,vig,vdenoise,sharp,smooth}, aDenoise,aDeclip,
animIn,animOut,animInDur,animOutDur,afIn,afOut, txt?}]}`
- Duración en línea de tiempo = `(out-in)/speed`. `x,y` en fracción del lienzo. Pistas de arriba, encima.
- Toda acción que cambia el proyecto termina en `commit("descripción")` (deshacer + autoguardado + registro).

## Convenciones
- El navegador manda el **proyecto**, nunca argumentos de FFmpeg. El servidor lo limpia
  (`cleanProject`: solo números, booleanos y cadenas `[A-Za-z0-9_.#-]`) y revisa cada filtro
  contra `OK_FILTERS` y cada `-i` (medios sondeados, temporales propios o fuentes lavfi fijas).
- Acciones de la interfaz: catálogo único `CMDS` en app.js (nombre, ícono, teclas). Atajos
  personalizables en `localStorage montaje.atajos`; la ayuda, la paleta (Ctrl+K) y los títulos salen de ahí.
- Íconos: SVG del sprite (`ic('nombre')` / `<use href="#i-...">`). Nada de emojis como íconos.
- Nombres de archivo del paquete solo en ASCII (LEEME.txt, no con tildes: el Explorador de Windows los rompe).
- Idioma del usuario en todo texto visible y registros. Honestidad: lo no probado se dice (sin Windows real, no afirmar que funciona ahí; ofrecer probar con control del equipo).

## Seguridad (obligatoria, re-probar tras cada cambio con lig_sec.js)
- Escucha solo en 127.0.0.1. Llave de entrada de un solo uso (`/entrar?k=`, `TOKEN=null` al usarla);
  la sesión vive en cookie HttpOnly SameSite=Strict (`SESSION`). 20 fallos → entrada cerrada.
- Toda `/api/*` exige cookie + `x-montaje:1` + `content-type: application/json`. Se comprueba Host
  (anti DNS-rebinding) y Origin. CSP `default-src 'none'; script-src 'self'`. Cabeceras: nosniff,
  DENY, Permissions-Policy (cámara/micrófono/etc. en `()`).
- Medios: solo dentro de `cfg.carpetas` (+ `cfg.importados`), sin UNC, `realpath` debe quedar dentro.
  `media://`/`/media` sirve solo medios sondeados o proxies, con rangos 206.
- `integridad.json`: **3 hashes por archivo** (SHA3-512 + BLAKE2b-512 + SHA-512, familias distintas); deben coincidir los tres o el servidor sale con código 3. Sin él = modo desarrollo. Tolera el formato viejo de 1 hash (SHA-256) por compat. build.sh genera los tres y rehashea server.js tras el sed de versión.
- Node con `--disallow-code-generation-from-strings` y `--max-old-space-size=512`. Montaje.cmd se niega a correr como administrador.
- Límites: máx. 3 FFmpeg auxiliares, 8 conexiones de eventos, registro ≤ 20 MB/día, render exige ≥ 2 GB libres.
- Subida (arrastrar/pegar): `POST /api/upload?name&size` octet-stream; tipo permitido, tamaño declarado = recibido,
  `.parte` → renombrado, FFmpeg debe reconocerlo o se borra; un archivo a la vez.

### Candado (contraseña + atado a la PC) — `cifrado.js`
- Primera vez: `setup(password)` crea una llave de datos K aleatoria, la envuelve con la **huella de la PC**
  (`wrap`), y guarda un verificador HMAC de la contraseña (`verify`) en `licencia.dat`.
- `autoOpen()` al arrancar: en la misma PC abre **sin pedir contraseña**. Otra PC → estado `otra_pc` (bloqueado).
- Cifrado AES-256-GCM; derivación scrypt. Licencias **v3** usan SHA-512 (sal + HMAC verificador); las **v2** viejas (SHA-256) siguen abriendo (helper `HA()` elige el algoritmo por `lic.v`). No romper esa compat.
- Cuántico: el candado es todo simétrico (AES-256, scrypt, SHA), solo afectado por Grover (margen de sobra con 512 bits). No hay RSA/ECC (lo que rompe Shor), así que no hace falta PQC dentro de la app. PQC (ML-KEM/ML-DSA) solo si algún día se agrega firma de código o intercambio de llaves por red.
- La contraseña solo se pide para **desactivar/borrar** (`uninstall`, exige contraseña, borra proyectos
  cifrados + autosave + proxies + licencia). `montajeDesktop.desactivar` → `openUninstall()` en Ayuda.
- Datos cifrados AES-256-GCM, prefijo `MTJ1` (los viejos sin cifrar se leen y se cifran al guardar).
  Huella = MachineGuid (reg) + volumen C: + hostname/cpu; `MONTAJE_FP` la fuerza en pruebas.
- Videos exportados (MP4/MP3) NO se cifran; llevan metadato `comment` con autoría.

## Rendimiento / estabilidad
- El render es de CPU, no de RAM. PERO en 4K/60 con varias capas cada FFmpeg usa varios GB:
  el servidor limita `parallel` por RAM/resolución (4K60 en 17 GB → 1 proceso) para no agotar la memoria.
- Un render que falle **nunca** debe cerrar el servidor: hay `uncaughtException` + `unhandledRejection`.
  Al fallar se guarda `error-export-*.txt` con el stderr completo en la carpeta de registros.
- Códecs que Chromium no reproduce (HEVC, etc.): proxy H.264 automático para la vista previa (`canPlay`→`makeProxy`); se exporta del original.

## Aceleración por hardware (GPU) — server.js
- Detección por **encode real de prueba** (`probeEncoder`: `-f lavfi -i color -frames:v 1 -c:v <enc> -f null -`), no por listar. Orden NVENC→AMF→QSV; cae a CPU (libx264/libx265). `ensureHW()` cachea; se dispara al arrancar y en la 1ª exportación.
- `vencArgs(name,codec,crf)` arma los flags (server-side; el navegador solo manda `accel:'auto'|'gpu'|'cpu'`). NVENC: `-rc vbr -cq <crf> -b:v 0 -preset p5 -tune hq`. AMF: `-rc cqp -qp_i/-qp_p`. QSV: `-global_quality`. CQ≈CRF, no idéntico.
- `o.venc` (array) viaja a exporter.js, que lo usa en vez de libx264/libx265 (ambas ramas de video). Con GPU se fuerza `parallel=1` (la GPU es un solo pipeline; además evita el OOM del CPU).
- Expuesto en `/api/info.aceleracion` y en el resultado del render (`venc`). Selector en el diálogo de exportar (Auto/CPU).
- OJO: sin GPU en la nube no se pudo probar NVENC/AMF/QSV de verdad; el fallback a CPU sí (123/123). Verificar en PC con GPU.

## Gotchas (aprendidos a golpes)
- Tramos: exportar con `-frames:v round(dur*fps)` y desfases `setpts=PTS+round(s/TB)`; si no, el último cuadro sale negro.
- FFmpeg sale con código 0 al recibir «q»: marcar la cancelación aparte (255).
- Con imagen fija, no pasar `-ss 0`; miniatura de JPG/PNG con alfa necesita `format=yuvj420p`.
- Columnas de `.main` fijadas con `grid-column`: si no, ocultar un panel corre a los demás y la vista previa queda en 0 px.
- En las pruebas, los botones de la barra de la línea de tiempo se buscan como `.tl [data-act=…]` (hay duplicados en la barra flotante);
  `trackOf` no está expuesto al hook `window.__t` (usar `P.tracks`); el hook puede exponer funciones (p.ej. `autoSubs`) para llamarlas directo.

## Subtítulos
- Manuales: pegar `.srt`/`.vtt` (`parseSubs`, quita HTML) → `importCues` crea pista "Subtítulos".
- Automáticos (Whisper offline, opcional): `subsInfo`/`subsAuto` en server extraen wav 16k mono con FFmpeg
  → `runWhisper` (whisper-cli `-osrt`) → SRT → cliente `autoSubs()` ajusta tiempos por clip y crea la pista.
  El motor y el modelo los instala el usuario en `whisper/`. En pruebas: `MONTAJE_WHISPER`, `MONTAJE_WHISPER_MODEL`
  apuntando a un motor simulado (`/tmp/mock_whisper/whisper-cli` que escribe un .srt fijo).

## Pantalla de carga (splash)
- `web/splash.js` se carga ANTES de bridge.js (ver orden en index.html). Overlay z-index 100001 (encima del candado 9999).
- Broma de "susto": logo+barra → fase "ERROR CRÍTICO / Eliminando proyectos… %" (glitch) → "¡Era broma!" → fade. Sin audio, sin imágenes externas.
- Controles (localStorage): `montaje.splash.off`='1' no mostrar; `montaje.splash.susto`='0' solo logo. Botón que rota en Ayuda (`splashCycle`/`splashLabel`/`splashMode` en app.js, data-a="spl"). Se salta con clic o tecla. Respeta `prefers-reduced-motion` (sin susto).
- Una vez por apertura: `sessionStorage montaje.splash.vista`. No se repite en el `location.reload()` tras activar la contraseña.
- Relajito: código Konami (↑↑↓↓←→←→ B A) → confeti (`konami()`/`fiesta()` en app.js, Web Animations API, respeta reduced-motion). No hace preventDefault, así que no estorba a los atajos del editor.
- Gotcha servidor: añadir todo .js nuevo de web a `APP_FILES` (allow-list) Y a la lista de integridad del arranque en server.js; si no, 404 → MIME '' → CSP lo bloquea.
- Gotcha test: Playwright marca `navigator.webdriver`, lo que apaga el splash (así no estorba a lig_full/lig_sec). Para probarlo: `window.__splForce=true` por addInitScript. El servidor da token de un solo uso → usar UN contexto y cambiar de escenario con storage+reload (ver `real/lig_splash.js`, 18/18).

## Estado y pendientes
- Marca: producto renombrado a **Flashet** (tema rayo/centella, ícono de rayo rosa→azul en web/icon.png). Renombrado SOLO lo visible (título, logo, splash, candado, bienvenida, ayuda, logs, LEEME, tema por defecto). NO tocado aún (para no romper activación/proyectos/pruebas): rutas de datos (`MontajeLigero`, `Videos\Montaje`), extensión `.montaje`, claves `montaje.*`/`MONTAJE_`/`x-montaje`, API global `MontajeExport`, marcador `app:'Montaje'`, carpeta/zip del paquete. Pendiente: rebrand completo con migración cuando Gerardo fije el nombre final (ojo: "Flasher" en inglés es jerga; por eso Flashet).
- Anti-copiones: eliminados TODOS los nombres de otros editores del código empaquetado (CapCut, Premiere, DaVinci, VEED, Camtasia, Final Cut) — eran comentarios + 2 textos visibles. CLAUDE.md (no se empaqueta) aún los menciona como contexto histórico.
- Entregado hasta 2.4 (marca final Flasheo + ícono verde-azul del diseño de Gerardo). Antes: 2.3 (marca + ícono + limpieza anti-copiones). Antes: 2.2 (aceleración por GPU con auto-detección + respaldo CPU, selector en exportar). Antes: 2.1 (integridad 3 hashes, candado v3 SHA-512 compat v2, Konami). Probado en la nube (Linux): completa 123/123, seguridad 45/45, splash 18/18, integridad manipulada → no arranca, candado v3+v2 ok, detección GPU → ninguna → CPU ok. NVENC/AMF/QSV sin probar (sin GPU en la nube).
  El usuario (Gerardo, tribunal en Panamá, Windows, 24 núcleos / 17 GB) lo está probando en su PC; ya reportó y se corrigió el crash de 4K60 (la GPU además lo elimina de raíz). Falta saber qué GPU tiene esa PC.
- Skill de dev agregada al repo: `.claude/skills/verification-before-completion/` (de obra/superpowers, vía `npx skills use`). Guía interna; no se empaqueta.
- Pendiente de probar en su Windows: candado, subtítulos automáticos reales (con whisper + modelo que él baja),
  y que la red del tribunal permita bajar el modelo (~150 MB) — si no, por USB.
- Pendientes de decisión del usuario (no hacer sin que los pida): separación voz/música (Demucs),
  retoque facial con IA, reescalado con IA. Firma de código del .exe (quita "Editor desconocido"): necesita
  certificado (AD del tribunal, o comercial ~300-500 USD/año; Azure Trusted Signing no aplica a Panamá).
- La app completa de Windows con Electron (2.0.1, en `/home/claude/desk/app`) tiene el diseño viejo;
  pasar a ella el sistema de diseño y las mejoras quedó pendiente.

## Donaciones (2.5)
- Panel "💚 Apoyar a Flasheo": botón en la barra (`data-act=donar`) y en Ayuda. `openDonate()` en app.js, config `DONA` (kofi, paypal, cripto vacía).
- Ko-fi https://ko-fi.com/flasheog + PayPal https://paypal.me/GeraldLlorent, cada uno con QR (web/qr-*.png, generados con python qrcode, en APP_FILES + integridad). Cripto: USDT TRON/TRC20, dirección TG4tdN41KfhGwmzBhDBm9aoXTisTjwT1fY (de Binance Spot), con qr-cripto.png. Probado 8/8.
- Enlaces abren externos (target=_blank). Gotcha: QR nuevos hay que copiarlos en build.sh y sumarlos a APP_FILES (si no: 404 → CSP). Probado 7/7 (abre, enlaces, QR carga, sin errores).
- Correg. marca: textos "Montaje" visibles que faltaban (bridge "proyectos de Montaje", app.js log inicio + "Reinstala Montaje"). Interno MontajeExport/app:'Montaje'/rutas se mantienen.

## Marca de agua + versionado por fuente (2.8)
- Marca "⚡ Flasheo" en exportación: opción en diálogo (data-g="marca": breve/siempre/no, default breve). marcaPng() en app.js genera el PNG (canvas), va en texts como t_marca.png (pasa la validación t_*.png del server). server resuelve o.marca={path,w,h,modo,dur:1.5}. exporter.js overlay esquina inf-der (W*0.16) antes de [vout], breve=between(t,0,1.5), siempre=sin enable.
- Paralelo: marca breve SOLO en el primer tramo (render.js: wantWM = siempre || i===0) para conservar el paralelo y el tiempo global. Marca desactiva 'copia' (render.js: !o.marca en la condición). Verificado por FFmpeg directo: marca a t=0.5s, ausente a t=3s.
- Gotcha test: default marca='breve' rompe pruebas de copia/paralelo → en lig_full la prueba de copia exporta con marca:'no'. El indicador de guardado era flaky (se robusteció con waitForFunction).
- Versionado por fuente: build.sh <ver> [g|e] → VERSION '2.8.0g' (GitHub) o '2.8.0e' (Economizando), estampado en server.js Y web/app.js ANTES de la integridad. Zip: Flasheo-<ver><src>-Windows-x64.zip. El sufijo se ve en /api/info.version, logs, pie de Ayuda → identifica la fuente de descarga sin telemetría.

## Código abierto + anti-reventa (3.0)
- Decisión: Flasheo pasa a CÓDIGO ABIERTO, licencia GNU GPL-3.0 (LICENSE = /usr/share/common-licenses/GPL-3). Razón: desbloquea firma gratis vía SignPath (OSS) y comunidad/traducciones. GPL es el "candado legal": un revendedor puede venderlo pero DEBE mantenerlo libre+abierto+con créditos (no puede cerrarlo). Se descartó closed-source + candado.
- Encabezados de los 5 archivos y textos visibles cambiados de "Todos los derechos reservados/Prohibido copiar" → GPL-3.0 + "Flasheo es GRATIS: si pagaste, te estafaron". Mensaje de gratis en: splash, bienvenida (tip), ayuda (pie), candado (gate-cr), consola de arranque, encabezados, ES-GRATIS-LEEME.txt.
- Honeypot ÉTICO (no malicioso — es open-source, un sabotaje dañaría a todos): marca de autoría/canary `FLSHO-CANARY-7Q2X9K` + const LIBRE que se loguea al arrancar (prueba de origen tipo "calle trampa"). NO agregar nada que dañe o espíe.
- Paquete ahora incluye LICENSE + ES-GRATIS-LEEME.txt en la raíz (build.sh los copia). Probado: splash 18/18, donate 4/4.
- Pendiente real de SAC/Windows: SmartScreen se calma con reputación pero Control inteligente de aplicaciones (SAC) NO — necesita firma. Azure Trusted Signing no aplica a Panamá; opciones: Store/MSIX (gratis) o SignPath (gratis, ya que es OSS) o OV (~$300/año). El candado de máquina pierde sentido con open-source.
