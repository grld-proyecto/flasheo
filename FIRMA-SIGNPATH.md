# Firmar Flasheo gratis con SignPath Foundation — guía

Objetivo: que Windows (SmartScreen y Control Inteligente de Aplicaciones) deje correr Flasheo
sin bloquearlo, **sin pagar un certificado**. SignPath Foundation firma gratis proyectos de
código abierto. El certificado se emite a nombre de **"SignPath Foundation"** como editor
(bien para tu privacidad: no aparece tu nombre legal).

> Verificado en signpath.org y fuentes de 2026. SignPath puede cambiar sus condiciones; revisa
> su sitio al aplicar.

## 1. ¿Qué cumple Flasheo y qué falta?

| Requisito de SignPath | Estado |
|---|---|
| Licencia OSI (open source, sin dual-licensing comercial) | ✅ GPL-3.0 |
| Sin componentes propietarios | ✅ (node y ffmpeg son open source) |
| Repositorio público | ⏳ falta subirlo a GitHub |
| Desarrollo activo + releases publicados | ⏳ publica algunos releases |
| Compilación automatizada en CI (origen verificable) | ✅ ya está `.github/workflows/release.yml` |
| Política de firma publicada en la página del proyecto | ✅ ya está en el `README.md` |
| 2FA en las cuentas del equipo | ⏳ actívalo en GitHub (obligatorio) |
| "Reputación verificable" para ejecutables | ⏳ ayuda tener sitio/estrellas/algo de historia |

Lo técnico de firma ya quedó listo en el repo:
- `lanzador/flasheo.c` — el **punto de entrada firmable** (reemplaza a `Montaje.cmd`; un `.cmd` no se puede firmar).
- `.github/workflows/release.yml` — compila `Flasheo.exe` y firma `Flasheo.exe` + `ffmpeg.exe` en Windows.
- `README.md` — la política de firma que SignPath exige.

## 2. Pasos ANTES de aplicar

1. **Activa 2FA en tu cuenta de GitHub** (es innegociable para SignPath).
2. **Sube Flasheo a un repositorio público** en GitHub (el `3.3g`).
3. **Publica un release** (Releases → crea una versión, p. ej. `v3.3`) con el `.zip` para descargar.
4. Deja visible una **página de descarga** con la descripción del proyecto (sirve el propio README + la pestaña Releases).
5. Un poco de "reputación" ayuda: un enlace a Economizando, un video corto, unas estrellas.

## 3. Aplicar a SignPath

1. Entra a **https://signpath.org** → **"Apply for Free Code Signing"**.
2. Envía: **URL del repositorio**, **URL de la página de descarga** (tus Releases) y una **descripción** del proyecto.
3. SignPath Foundation revisa la elegibilidad. No es automático ni garantizado: es una solicitud que aprueban.
4. Si te aprueban, en tu panel de SignPath crea: el **proyecto** (`flasheo`), una **política de firma** (`release-signing`) y una **configuración de artefacto** (`windows-zip`) que marque `Flasheo.exe` y `app/ffmpeg/ffmpeg.exe` dentro del zip.

## 4. Conectar la firma al CI

1. En GitHub → Settings → Secrets and variables → Actions, guarda:
   - `SIGNPATH_API_TOKEN` (token de usuario de SignPath)
   - `SIGNPATH_ORG_ID` (id de tu organización en SignPath)
2. Ajusta en `.github/workflows/release.yml` los slugs (`project-slug`, `signing-policy-slug`,
   `artifact-configuration-slug`) a los que creaste, y **completa los 2 pasos marcados `TODO`**
   (descargar node.exe + ffmpeg.exe y ensamblar el paquete; recalcular integridad tras firmar).
3. Publica un release → el CI compila `Flasheo.exe`, firma `Flasheo.exe` + `ffmpeg.exe`, recalcula
   la integridad y sube el zip firmado. **Cada firma la apruebas tú manualmente** en SignPath.

## 5. Qué esperar en Windows

- **SmartScreen:** con el binario firmado deja de dar el susto de "editor desconocido" (gana reputación con las descargas).
- **Control Inteligente de Aplicaciones (SAC):** una firma **RSA** de una CA del Programa de Raíz de Confianza de Microsoft (la de SignPath lo es) permite correr incluso sin reputación — **siempre que TODOS los ejecutables que la app carga estén firmados**. Por eso firmamos `Flasheo.exe` y `ffmpeg.exe` (node.exe ya viene firmado). Mientras el punto de entrada era `Montaje.cmd`, SAC no tenía nada firmable que aceptar.

## Alternativa (si quieres cero fricción inmediata)

La **Microsoft Store (paquete MSIX)** pasa SAC de inmediato para cualquier usuario, sin depender
de reputación. Cuesta ~US$19 (cuenta de desarrollador, pago único). Es el camino más a prueba de
balas; SignPath es el equivalente gratis que tarda un poco más en ganar confianza.
