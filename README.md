# Flasheo ⚡

Editor de video **libre y gratuito** para Windows — línea de tiempo, textos, filtros,
animaciones, audio y exportación MP4/MP3 con FFmpeg nativo. Ligero: el motor es un proceso
pequeño y la interfaz abre en una ventana del navegador que ya tienes.

**Flasheo es gratis y siempre lo será. Si alguien te lo vendió, te estafaron.**
Descárgalo gratis buscando "Flasheo" en GitHub o en Economizando.

- Licencia: **GNU GPL-3.0** (software libre; el código está aquí y puedes estudiarlo, modificarlo y compartirlo).
- Sin anuncios, sin telemetría, no envía nada a internet.
- Apoyo voluntario (opcional): dentro de la app, botón "Apoyar".

## Cómo se usa

1. Descomprime la carpeta completa (por ejemplo en `C:\Flasheo`).
2. Doble clic en **`Flasheo.exe`**.
3. Se abre el motor (ventana de consola) y la ventana del editor. Para salir, cierra la consola.

## Para desarrolladores

- `server.js` (motor Node), `render.js`, `plan.js` (decisiones de render, puras),
  `frontera.js` (frontera de seguridad, pura), `cifrado.js` (candado).
- `web/` (interfaz): `app.js`, `exporter.js`, `i18n.js` (idiomas), `splash.js`.
- `lanzador/flasheo.c` — lanzador nativo de Windows (punto de entrada firmable).
- `build.sh` — arma el paquete en Linux (zip de desarrollo). El release firmado se
  construye y firma en Windows vía `.github/workflows/release.yml`.

---

## Política de firma de código (Code Signing Policy)

Esta sección es requisito de SignPath Foundation y describe cómo se firman los binarios de Flasheo.

- **Firma gratuita provista por [SignPath.io](https://signpath.io/), certificado de [SignPath Foundation](https://signpath.org/).**
- **Binarios firmados:** el lanzador `Flasheo.exe` y `app/ffmpeg/ffmpeg.exe`. `node/node.exe`
  conserva la firma oficial de la OpenJS Foundation.
- **Origen verificable:** los binarios de cada versión se compilan de forma automatizada en
  GitHub Actions a partir del código de este repositorio; cada solicitud de firma se
  **aprueba manualmente**.
- **Roles del equipo:**
  - *Autor / Mantenedor:* Grld (propietario del repositorio y del código).
  - *Revisor:* Grld — todo cambio al código se revisa antes de incluirse en un release.
  - *Aprobador de firma:* Grld — aprueba manualmente cada solicitud de firma.
- **Seguridad de la cuenta:** autenticación de dos factores (2FA) activada en las cuentas del equipo.

### Declaración de privacidad

Flasheo funciona **100 % local**: no recopila, transmite ni almacena datos personales de
quien lo usa. No tiene telemetría ni analítica. Las copias de vista previa que genere se
guardan solo en la PC del usuario y pueden borrarse desde la app. Este repositorio y su
proceso de firma no procesan datos de usuarios finales.
