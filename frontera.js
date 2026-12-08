/* Flasheo — Frontera de seguridad (GPL-3.0). Arquitectura #3.
   Concentra la decisión "¿esta petición es segura de ejecutar?" en funciones PURAS,
   probables con tablas de ataque→rechazo sin arrancar el servidor ni FFmpeg.
   El estado en runtime (qué medios están autorizados, las carpetas reales) vive en
   server.js como adaptadores que inyectan sus predicados aquí.
   © 2026 Grld · si pagaste por Flasheo, te estafaron: es gratis. FLSHO-CANARY-7Q2X9K */
'use strict';
const path = require('path');

/* Extensiones de medios aceptadas (una entrada que no termine así nunca se sirve ni se importa). */
const EXT_MEDIA = new Set(['mp4', 'mov', 'm4v', 'mkv', 'webm', 'avi', 'wmv', 'mts', 'm2ts', '3gp', 'mpg', 'mpeg', 'ts', 'mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'flac', 'opus', 'wma', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif']);

/* Únicos filtros de FFmpeg permitidos: nada que lea archivos (movie, amovie, subtitles, lut3d…),
   ejecute comandos (sendcmd, zmq) ni abra la red. Si no está aquí, se rechaza la exportación. */
const FILTROS_OK = new Set(['setpts', 'asetpts', 'reverse', 'areverse', 'hqdn3d', 'unsharp', 'smartblur', 'afftdn', 'adeclip', 'dynaudnorm', 'scale', 'format', 'fps', 'trim', 'atrim', 'fade', 'afade', 'overlay', 'rotate', 'eq', 'hue', 'colorchannelmixer', 'gblur', 'vignette', 'crop', 'geq', 'atempo', 'adelay', 'amix', 'aformat', 'volume', 'pad', 'null', 'anull', 'split', 'asplit', 'boxblur', 'setsar', 'apad', 'aresample', 'colorbalance', 'unsharp', 'hflip', 'vflip', 'transpose', 'loop', 'tpad', 'concat']);

/* Fuentes sintéticas que FFmpeg genera sin leer disco (fondo de color, silencio): siempre seguras. */
const RX_FUENTE = /^(color=c=0x[0-9a-fA-F]{6}:s=\d{2,5}x\d{2,5}:r=\d{1,3}|anullsrc=r=48000:cl=stereo)$/;

const esUNC = p => /^(\\\\|\/\/)/.test(String(p));

/* ¿La ruta p queda dentro de la carpeta r? r ya viene resuelta por quien llama. */
function bajo(p, r, isWin) {
  const n = path.resolve(String(p)), b = r.endsWith(path.sep) ? r : r + path.sep;
  return isWin ? (n.toLowerCase() === r.toLowerCase() || n.toLowerCase().startsWith(b.toLowerCase()))
               : (n === r || n.startsWith(b));
}

/* Nombre de archivo sin nada peligroso (ni ../, ni caracteres de control, ni separadores). */
const nombreSeguro = (s, d) => String(s || d).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/\.{2,}/g, '.').replace(/^\.+/, '').trim().slice(0, 90) || d;

/* Nombres de los filtros usados en un grafo filter_complex (ignora comillas y etiquetas [x]). */
function nombresFiltro(script) {
  const names = []; let q = false, seg = '';
  const flush = () => { const s = seg.replace(/^\s*(\[[^\]]*\]\s*)*/, '').replace(/(\s*\[[^\]]*\])*\s*$/, '').trim(); if (s) names.push(s.split('=')[0].trim()); seg = ''; };
  for (const ch of script) { if (ch === "'") q = !q; if (!q && (ch === ',' || ch === ';')) flush(); else seg += ch; }
  flush(); return names;
}

/* ¿El grafo de filtros es seguro? */
function revisarFiltros(script) {
  if (typeof script !== 'string') return { ok: true };
  if (script.length > 4e6) return { ok: false, motivo: 'filtro demasiado grande' };
  const bad = nombresFiltro(script).filter(n => !FILTROS_OK.has(n));
  if (bad.length) return { ok: false, motivo: 'filtro no permitido: ' + bad.slice(0, 3).join(', ').slice(0, 80) };
  return { ok: true };
}

/* ¿Los argumentos de FFmpeg son seguros? esEntradaOk(v) lo inyecta server.js:
   es true solo para medios ya sondeados y aceptados, o archivos temporales de ESTA exportación. */
function revisarArgs(args, esEntradaOk) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (typeof a !== 'string' || /[\r\n\0]/.test(a)) return { ok: false, motivo: 'argumento inválido' };
    if (a === '-i') {
      const v = args[i + 1];
      if (RX_FUENTE.test(v)) continue;
      if (esEntradaOk(v)) continue;
      return { ok: false, motivo: 'entrada no autorizada: ' + path.basename(String(v)) };
    }
  }
  return { ok: true };
}

/* Interfaz única: ¿se puede ejecutar esta petición de FFmpeg? → {ok, motivo}
   Una sola superficie que auditar y probar con ataques, en vez de rastrear todo server.js. */
function validarPeticion({ args, script, esEntradaOk }) {
  const f = revisarFiltros(script);
  if (!f.ok) return f;
  return revisarArgs(args, esEntradaOk);
}

module.exports = { EXT_MEDIA, FILTROS_OK, RX_FUENTE, esUNC, bajo, nombreSeguro, nombresFiltro, revisarFiltros, revisarArgs, validarPeticion };
