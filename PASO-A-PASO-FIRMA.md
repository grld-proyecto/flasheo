# Flasheo — paso a paso COMPLETO: de cero a app firmada gratis

Guía para que Windows deje de bloquear Flasheo, firmándolo gratis con SignPath Foundation.
Sigue los pasos en orden. Cada paso trae las preguntas típicas ya respondidas (▸ P / R).

---

## PASO 0 — ¿Organización o repositorio personal?

**Recomendación: repositorio PERSONAL.** Es más simple, SignPath funciona igual, y no tienes
que administrar una organización aparte. Crea una organización solo si se cumple alguno de estos:

- Quieres que la URL no muestre tu usuario real (ej. prefieres `github.com/grldproyect/flasheo`
  en vez de `github.com/TuNombre/flasheo`). → crea una organización llamada `grldproyect` o `flasheo`.
- Vas a tener varios colaboradores con permisos separados.

▸ **P: ¿SignPath exige organización?** R: No. Acepta repos personales y de organización por igual.
▸ **P: ¿El editor que verá Windows será mi nombre?** R: No. El binario firmado muestra como editor
a **"SignPath Foundation"**, no tu nombre ni tu usuario de GitHub. Lo único que expone tu identidad
es el dueño del repo; por eso, si te importa, usa una organización con nombre neutro.
▸ **Decisión rápida:** si tu usuario de GitHub ya es neutro (tipo `grldproyect`), usa personal.
Si tu usuario es tu nombre real y te importa, crea la organización `grldproyect` (botón **+** arriba
a la derecha en GitHub → **New organization** → plan **Free**).

A partir de aquí, "tu-cuenta" = tu usuario personal o el nombre de la organización que elijas.

---

## PASO 1 — Activar 2FA (verificación en dos pasos) en GitHub  *(obligatorio para SignPath)*

1. Entra a GitHub → foto arriba a la derecha → **Settings**.
2. Menú izquierdo → **Password and authentication**.
3. En **Two-factor authentication** → **Enable two-factor authentication**.
4. Elige **Authenticator app** (recomendado). Escanea el QR con una app como **Authy**,
   **Microsoft Authenticator** o **Google Authenticator**. Escribe el código de 6 dígitos.
5. **Guarda los códigos de recuperación** que te muestra (cópialos a un lugar seguro, fuera del teléfono).

▸ **P: ¿Qué app de autenticación uso?** R: Cualquiera de las de arriba. Authy es cómoda porque
respalda en la nube; si usas Google Authenticator, activa su copia de seguridad.
▸ **P: ¿Y si pierdo el teléfono?** R: Para eso son los **códigos de recuperación** del punto 5.
Guárdalos ya; sin ellos podrías perder el acceso a la cuenta.
▸ **P: ¿Puedo usar SMS?** R: Funciona, pero la app de autenticación es más segura. Si eliges SMS,
igual guarda los códigos de recuperación.

---

## PASO 2 — Crear el repositorio

1. En GitHub, botón **+** arriba a la derecha → **New repository**.
   (Si creaste organización, primero cámbiate a ella en el selector de dueño.)
2. **Repository name:** `flasheo`
3. **Visibility: Public** ← tiene que ser público (SignPath gratis es solo para open source).
4. **NO** marques "Add a README", "Add .gitignore" ni "Choose a license" (el proyecto ya los trae).
5. **Create repository.** Te quedará una página con la URL, algo como
   `https://github.com/tu-cuenta/flasheo`.

▸ **P: ¿Público? ¿No me copian la app?** R: Es la gracia del open source, y además es tu escudo:
la licencia GPL-3.0 obliga a quien la use o revenda a mantenerla abierta y darte crédito. Gratis
para todos, y nadie puede cerrarla ni venderla como suya legalmente.
▸ **P: ¿Puedo ponerlo privado y luego público?** R: SignPath necesita que sea público al aplicar.
Puedes prepararlo privado y hacerlo público antes de aplicar, pero no es necesario.

---

## PASO 3 — Subir el código al repositorio

El repositorio debe llevar el **código fuente** (server.js, web/, lanzador/, .github/, etc.),
**no** el .zip ya armado. Ese código está listo con todo lo de la firma. Tres formas, de la más
fácil a la más manual:

### Opción A (la más fácil) — que yo lo suba por ti
Crea el repositorio vacío (Paso 2) y **pásame la URL** (`https://github.com/tu-cuenta/flasheo`).
Yo intento adjuntarlo desde aquí y empujar el código con su historial. Si la conexión lo permite,
quedas sin tocar git. (Si falla, pasamos a la Opción B.)

### Opción B — con el paquete de código que te doy
Te entrego un `.zip` con el código fuente (`flasheo-fuente.zip`). En tu PC, con **Git instalado**
(https://git-scm.com/download/win), abre una terminal en la carpeta descomprimida y ejecuta:

```
git init
git add .
git commit -m "Flasheo 3.3"
git branch -M main
git remote add origin https://github.com/tu-cuenta/flasheo.git
git push -u origin main
```

GitHub te pedirá iniciar sesión (usa el navegador o un token).

### Opción C — arrastrar archivos en la web (sin git)
En la página del repo → **Add file** → **Upload files** → arrastra **el contenido** de la carpeta
de código (no la carpeta en sí) → **Commit changes**. Sencillo, pero sube pocos archivos a la vez
y pierde el historial; sirve si no quieres instalar git.

▸ **P: ¿Subo el .zip de Flasheo (el que me diste para la PC)?** R: No. Ese es el programa ya armado.
Al repo va el **código fuente** (el `flasheo-fuente.zip`). El programa final lo arma solo el CI.
▸ **P: ¿Necesito git?** R: Para A no (lo hago yo). Para B sí. Para C no.

---

## PASO 4 — Publicar un "release"

1. En el repo → pestaña **Releases** (a la derecha) → **Create a new release**.
2. **Choose a tag** → escribe `v3.3` → **Create new tag**.
3. **Release title:** `Flasheo 3.3`
4. Descripción: pega algo corto (ejemplo abajo).
5. **Attach binaries:** arrastra el `Flasheo-3.3g-Windows-x64.zip` (el que te di) para que la gente lo descargue.
6. **Publish release.**

Descripción lista para pegar:
```
Flasheo 3.3 — editor de video libre y gratis (GPL-3.0).
Línea de tiempo, textos, filtros, animaciones, audio y exportación MP4/MP3 con FFmpeg.
Español, inglés y portugués. Sin anuncios, sin telemetría. Gratis siempre.
```

▸ **P: ¿Qué es un "tag"?** R: Una etiqueta de versión (`v3.3`). El CI de firma se dispara al publicar un release.
▸ **P: ¿Borrador o publicar?** R: Publica. Un release publicado es lo que SignPath ve como "página de descarga".

---

## PASO 5 — Aplicar a SignPath Foundation

1. Entra a **https://signpath.org** → **Apply for Free Code Signing** (o "For open source projects").
2. Completa el formulario con:
   - **Repository URL:** `https://github.com/tu-cuenta/flasheo`
   - **Download/Project page:** la URL de tus Releases: `https://github.com/tu-cuenta/flasheo/releases`
   - **Description:** (pega esto)
     ```
     Flasheo is a free, open-source (GPL-3.0) lightweight video editor for Windows:
     timeline, text, filters, animations, audio and MP4/MP3 export via native FFmpeg.
     No ads, no telemetry, fully local. We need code signing so Windows SmartScreen and
     Smart App Control stop blocking the launcher (Flasheo.exe) and ffmpeg.exe.
     ```
3. Envía la solicitud. SignPath Foundation la revisa a mano.

▸ **P: ¿Cuánto cuesta?** R: Gratis para open source.
▸ **P: ¿Cuánto tarda?** R: No hay un plazo fijo; es revisión manual (suele ser días/semanas).
▸ **P: ¿Me pueden rechazar?** R: Sí, es una solicitud, no un derecho. Ayuda tener el repo activo,
la política de firma publicada (ya está en el README), releases y algo de reputación (enlace desde
Economizando, estrellas). Si rechazan por "poca reputación", deja correr el proyecto unas semanas y reaplica.
▸ **P: ¿Qué es la "política de firma" que mencionan?** R: El texto que ya dejé en tu `README.md`
(sección "Política de firma de código"). SignPath exige que esté publicada; ya la tienes.

---

## PASO 6 — Después de que te aprueben: conectar la firma

1. En tu panel de SignPath crea:
   - **Proyecto:** `flasheo`
   - **Política de firma (signing policy):** `release-signing`
   - **Configuración de artefacto (artifact configuration):** `windows-zip`, que marque como
     firmables **`Flasheo.exe`** y **`app/ffmpeg/ffmpeg.exe`** dentro del zip.
2. En GitHub → repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - `SIGNPATH_API_TOKEN` = (token de usuario de SignPath)
   - `SIGNPATH_ORG_ID` = (id de tu organización en SignPath)
3. Abre `.github/workflows/release.yml` y revisa los 3 puntos marcados **`VERIFICA`**
   (URL vigente de ffmpeg, nombres exactos de los inputs de la acción de SignPath, formato de versión).
4. Publica un nuevo release (o re-ejecuta el workflow desde la pestaña **Actions**). El CI:
   compila `Flasheo.exe`, arma el paquete, **lo manda a firmar** → **apruebas la firma a mano en
   SignPath** → recalcula la integridad → sube el zip firmado al release.

▸ **P: ¿Cada versión tengo que aprobarla a mano?** R: Sí, SignPath pide aprobación manual de cada
firma. Es a propósito (seguridad).
▸ **P: La primera corrida falla, ¿normal?** R: Muy normal: es la primera vez que corre ese flujo.
Ahí ajustas los `VERIFICA`. Avísame y lo afinamos juntos con el log del error.

---

## PASO 7 — Qué verá el usuario en Windows

- **SmartScreen** ("editor desconocido"): con el binario firmado deja de asustar; mejora más
  mientras más gente lo descarga (reputación).
- **Control Inteligente de Aplicaciones (SAC):** como `Flasheo.exe` y `ffmpeg.exe` van firmados con
  un certificado RSA de una CA de confianza de Microsoft (la de SignPath) y `node.exe` ya viene
  firmado por OpenJS, SAC debería dejarlo correr aunque sea nuevo.

▸ **P: ¿Seguro quita el bloqueo de SAC?** R: En teoría sí, porque SAC admite código sin reputación
si lleva firma RSA de CA confiable, y firmamos TODOS los ejecutables que la app carga. En la
práctica, Microsoft puede tardar en "confiar" del todo; si algún usuario sigue bloqueado, puede
desactivar SAC o esperar a que gane reputación.

---

## Alternativa más directa (opcional): Microsoft Store

Si quieres que funcione para cualquiera **sin depender de reputación**, el paquete **MSIX** en la
**Microsoft Store** pasa SAC de inmediato. Cuesta ~US$19 una sola vez (cuenta de desarrollador).
Es el camino más a prueba de balas; SignPath es el equivalente gratis. Se pueden tener ambos.

---

## Resumen de quién hace qué

| Paso | Quién |
|---|---|
| Código, lanzador, CI, política, guía | ✅ ya hecho (en el repo) |
| 2FA, crear repo, aplicar a SignPath, aprobar firmas | tú (es tu cuenta) |
| Subir el código al repo | yo (Opción A) o tú (B/C) |
| Afinar la 1ª corrida del CI | juntos, con el log |
