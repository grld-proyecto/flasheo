/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0: puedes usarlo, estudiarlo, compartirlo y
 *  modificarlo libremente, manteniéndolo libre y con sus créditos. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
/* Flasheo — servidor local (Node, sin dependencias).
   La interfaz corre en el navegador que ya tiene la PC; este proceso solo sirve archivos,
   valida todo y lanza FFmpeg. En reposo usa ~40 MB de RAM y 0 % de CPU.
   Seguridad: escucha solo en 127.0.0.1, exige token (cookie HttpOnly SameSite=Strict) + cabecera anti-CSRF,
   comprueba Host/Origin (anti DNS-rebinding), arma los comandos de FFmpeg aquí (el navegador nunca envía argumentos)
   y revisa cada filtro contra una lista blanca. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn } = require('child_process');
/* integridad: los archivos del programa deben coincidir con las huellas del paquete; si alguien los cambió, no arranca */
const INTEG = (() => {
  const man = path.join(__dirname, 'integridad.json');
  if (!fs.existsSync(man)) return { ok: true, dev: true };
  let list; try { list = JSON.parse(fs.readFileSync(man, 'utf8')); } catch (_) { return { ok: false, bad: ['integridad.json'] }; }
  const bad = [], ALGO = ['sha3-512', 'blake2b512', 'sha512'];   // 3 hashes fuertes de familias distintas: si una cae, las otras aguantan
  for (const [rel, h] of Object.entries(list)) {
    try {
      const buf = fs.readFileSync(path.join(__dirname, rel));
      const okh = (h && typeof h === 'object')
        ? ALGO.every(a => h[a] && crypto.createHash(a).update(buf).digest('hex') === h[a])   // deben coincidir los tres
        : crypto.createHash('sha256').update(buf).digest('hex') === h;                        // compat con paquetes viejos (1 hash)
      if (!okh) bad.push(rel);
    } catch (_) { bad.push(rel); }
  }
  for (const rel of ['server.js', 'render.js', 'web/exporter.js', 'web/app.js', 'web/bridge.js', 'web/splash.js', 'web/index.html']) if (!(rel in list)) bad.push(rel + ' (sin huella)');
  return { ok: !bad.length, bad };
})();
if (!INTEG.ok) { console.error('Flasheo NO se abrió: estos archivos fueron modificados o están dañados:\n  ' + INTEG.bad.join('\n  ') + '\nDescarga el paquete otra vez.'); process.exit(3); }
const X = require('./web/exporter.js');
const R = require('./render.js');
const { Lock } = require('./cifrado.js');   // candado: contraseña + atado a la computadora

const VERSION = '1.0.0';
const OBRA = 'MTJ-34763688E3DE', AUTOR = 'Grld';   // autoría: aparece en registros, en /api/info y en cada video exportado
const isWin = process.platform === 'win32';
const HOME = os.homedir();
const DATA = process.env.MONTAJE_DATA || (isWin ? path.join(process.env.LOCALAPPDATA || HOME, 'MontajeLigero') : path.join(HOME, '.montaje-ligero'));
const LOGS = path.join(DATA, 'registros'), PROX = path.join(DATA, 'proxies'), AUTOSAVE = path.join(DATA, 'autoguardado.json'), CFG = path.join(DATA, 'config.json');
for (const d of [DATA, LOGS, PROX]) fs.mkdirSync(d, { recursive: true });
const lock = Lock(DATA);   // tus proyectos quedan cifrados; se abre solo en la PC donde se activó
const lockAuto = lock.autoOpen();   // en esta misma PC abre sin pedir la contraseña

/* ---------- configuración (editable en config.json) ---------- */
const defaults = () => {
  const roots = [HOME];
  if (isWin) for (const L of 'DEFGHIJKLMNOPQRSTUVWXYZ') { try { if (fs.statSync(L + ':\\').isDirectory()) roots.push(L + ':\\'); } catch (_) {} }
  return { puerto: 4717, carpetas: roots, proyectos: path.join(HOME, 'Documents', 'Montaje', 'Proyectos'), salida: path.join(HOME, 'Videos', 'Montaje'), importados: path.join(HOME, 'Videos', 'Montaje', 'Importados'), prioridad: 'normal', tramos: 'auto', abrirNavegador: true };
};
let cfg = defaults();
try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(CFG, 'utf8')) }; } catch (_) { try { fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2)); } catch (_) {} }
if (process.env.MONTAJE_PORT) cfg.puerto = +process.env.MONTAJE_PORT;
if (process.env.MONTAJE_ROOTS) cfg.carpetas = process.env.MONTAJE_ROOTS.split(path.delimiter);
if (process.env.MONTAJE_OUT) cfg.salida = process.env.MONTAJE_OUT;
if (process.env.MONTAJE_PROJ) cfg.proyectos = process.env.MONTAJE_PROJ;
const PORT = Math.max(1024, Math.min(65535, +cfg.puerto || 4717));
if (process.env.MONTAJE_IMPORT) cfg.importados = process.env.MONTAJE_IMPORT;
if (!cfg.importados || !path.isAbsolute(cfg.importados) || /^(\\\\|\/\/)/.test(cfg.importados)) cfg.importados = path.join(HOME, 'Videos', 'Montaje', 'Importados');
for (const d of [cfg.proyectos, cfg.salida, cfg.importados]) { try { fs.mkdirSync(d, { recursive: true }); } catch (_) {} }
try { for (const f of fs.readdirSync(cfg.importados)) if (/^\.[0-9a-f]{16}\.parte$/.test(f)) fs.unlinkSync(path.join(cfg.importados, f)); } catch (_) {}   // copias interrumpidas
/* el servidor casi no usa CPU, pero cede el paso a FFmpeg igual */
try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (_) {}

/* ---------- FFmpeg ---------- */
const FF = (() => { const exe = isWin ? 'ffmpeg.exe' : 'ffmpeg'; const p = path.join(__dirname, 'ffmpeg', exe); return fs.existsSync(p) ? p : (process.env.MONTAJE_FFMPEG || exe); })();
let FF_MAJOR = 6;

/* ---------- registro ---------- */
const today = () => new Date().toISOString().slice(0, 10);
let logBytes = 0, logDay = '';   // tope de 20 MB por día: un error en bucle no llena el disco
const writeLog = lines => { try { const f = path.join(LOGS, `montaje-${today()}.log`); if (logDay !== today()) { logDay = today(); logBytes = 0; } if (!logBytes) { try { logBytes = fs.statSync(f).size; } catch (_) { logBytes = 1; } } if (logBytes > 20e6) return; const t = (Array.isArray(lines) ? lines : [lines]).join('\n') + '\n'; logBytes += t.length; fs.appendFileSync(f, t); } catch (_) {} };
const mlog = (lvl, msg) => writeLog(`${new Date().toISOString()} [${lvl.toUpperCase()}] (servidor) ${msg}`);
try { for (const f of fs.readdirSync(LOGS)) { const p = path.join(LOGS, f); if (Date.now() - fs.statSync(p).mtimeMs > 30 * 864e5) fs.unlinkSync(p); } } catch (_) {}
try { for (const f of fs.readdirSync(os.tmpdir())) if (/^montaje-/.test(f)) { const p = path.join(os.tmpdir(), f); if (Date.now() - fs.statSync(p).mtimeMs > 3600e3) fs.rmSync(p, { recursive: true, force: true }); } } catch (_) {}
process.on('uncaughtException', e => mlog('error', 'Excepción (no tumba el servidor): ' + (e && e.stack || e)));
process.on('unhandledRejection', e => mlog('error', 'Promesa rechazada (no tumba el servidor): ' + (e && e.stack || e)));   // una exportación que falle nunca debe cerrar Flasheo

/* ---------- rutas ---------- */
const norm = p => path.resolve(String(p));
const isUNC = p => /^(\\\\|\/\/)/.test(String(p));
const MEDIA_EXT = new Set(['mp4', 'mov', 'm4v', 'mkv', 'webm', 'avi', 'wmv', 'mts', 'm2ts', '3gp', 'mpg', 'mpeg', 'ts', 'mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'flac', 'opus', 'wma', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif']);
const MEDIA_MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', ogg: 'audio/ogg', oga: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif' };
const roots = () => [...(Array.isArray(cfg.carpetas) ? cfg.carpetas : []), cfg.importados].filter(r => typeof r === 'string' && path.isAbsolute(r) && !isUNC(r)).map(norm);   // nunca carpetas de red; «Importados» siempre visible   // nunca carpetas de red
const under = (p, r) => { const n = norm(p), b = r.endsWith(path.sep) ? r : r + path.sep; return isWin ? (n.toLowerCase() === r.toLowerCase() || n.toLowerCase().startsWith(b.toLowerCase())) : (n === r || n.startsWith(b)); };
const inRoots = p => roots().some(r => under(p, r));
function realOk(p) { try { const rp = fs.realpathSync(p); return inRoots(rp) ? rp : null; } catch (_) { return null; } }   // un enlace simbólico no puede salir de las carpetas permitidas
const knownMedia = new Map();   // ruta → datos de FFmpeg (solo rutas sondeadas y aceptadas)
const exportTargets = new Set(), exported = new Set(), projectPaths = new Set();
function mediaPathOk(p) {
  if (typeof p !== 'string' || !p || p.length > 1024 || /[\r\n\0]/.test(p) || !path.isAbsolute(p) || isUNC(p)) return false;
  if (!MEDIA_EXT.has(path.extname(p).slice(1).toLowerCase())) return false;
  return inRoots(p) && !!realOk(p);
}
const isProxy = p => { try { return under(p, norm(PROX)); } catch (_) { return false; } };
const known = p => typeof p === 'string' && knownMedia.has(norm(p));

/* ---------- FFmpeg auxiliar ---------- */
let ffBusy = 0; const ffWait = [];   // como mucho 3 FFmpeg auxiliares a la vez (miniaturas, sondeos): no se satura la PC
const slot = () => new Promise(r => { if (ffBusy < 3) { ffBusy++; r(); } else ffWait.push(r); });
const free = () => { const n = ffWait.shift(); if (n) n(); else ffBusy--; };
async function runFF(args, opts) { await slot(); try { return await runFF1(args, opts); } finally { free(); } }
function runFF1(args, { timeout = 60000 } = {}) {
  return new Promise(res => {
    let out = Buffer.alloc(0), err = '', p;
    try { p = spawn(FF, args, { windowsHide: true, shell: false }); } catch (e) { return res({ code: -1, out, err: String(e) }); }
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (_) {}
    const to = setTimeout(() => { try { p.kill(); } catch (_) {} }, timeout);
    p.stdout.on('data', d => { if (out.length < 8e6) out = Buffer.concat([out, d]); });
    p.stderr.on('data', d => { err += d; if (err.length > 2e6) err = err.slice(-1e6); });
    p.on('error', e => { clearTimeout(to); res({ code: -1, out, err: String(e) }); });
    p.on('close', code => { clearTimeout(to); res({ code, out, err }); });
  });
}
function parseProbe(err) {
  const d = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(err);
  const duration = d ? (+d[1]) * 3600 + (+d[2]) * 60 + parseFloat(d[3]) : 0;
  const vLine = err.split('\n').find(l => /Stream #.*Video:/.test(l) && !/attached pic/.test(l)) || '';
  const sz = / (\d{2,5})x(\d{2,5})[ ,\[]/.exec(vLine);
  const rot = /rotate\s*:\s*(-?\d+)|rotation of (-?[\d.]+)/.exec(err);
  let w = sz ? +sz[1] : 0, h = sz ? +sz[2] : 0;
  const r = rot ? Math.abs(Math.round(parseFloat(rot[1] || rot[2]))) % 180 : 0; if (r === 90) [w, h] = [h, w];
  return { duration, w, h, hasVideo: !!vLine, hasAudio: /Stream #.*Audio:/.test(err), codec: (/Video:\s*([a-z0-9_]+)/.exec(vLine) || [])[1] || '' };
}
const LOCAL_IN = ['-protocol_whitelist', 'file,pipe'];

/* ---------- motor de subtítulos automáticos (Whisper offline, opcional) ----------
   Flasheo no trae el motor; el usuario coloca whisper-cli(.exe) y un modelo .bin en la carpeta "whisper".
   Todo corre en esta PC: el audio nunca sale del equipo. */
const WHISPER_DIR = process.env.MONTAJE_WHISPER_DIR || path.join(__dirname, 'whisper');
function whisperExe() {
  if (process.env.MONTAJE_WHISPER && fs.existsSync(process.env.MONTAJE_WHISPER)) return process.env.MONTAJE_WHISPER;
  const names = isWin ? ['whisper-cli.exe', 'main.exe', 'whisper.exe'] : ['whisper-cli', 'main', 'whisper'];
  for (const n of names) { const p = path.join(WHISPER_DIR, n); try { if (fs.statSync(p).isFile()) return p; } catch (_) {} }
  return null;
}
function whisperModel() {
  if (process.env.MONTAJE_WHISPER_MODEL && fs.existsSync(process.env.MONTAJE_WHISPER_MODEL)) return process.env.MONTAJE_WHISPER_MODEL;
  try { const f = fs.readdirSync(WHISPER_DIR).filter(x => /\.bin$/i.test(x) && /ggml|whisper|model/i.test(x)).sort(); return f.length ? path.join(WHISPER_DIR, f[0]) : null; } catch (_) { return null; }
}
function runWhisper(exe, args, onProg) {
  return new Promise(res => {
    let err = '', p;
    try { p = spawn(exe, args, { windowsHide: true, shell: false, cwd: fs.existsSync(WHISPER_DIR) ? WHISPER_DIR : undefined }); } catch (e) { return res({ code: -1, err: String(e) }); }
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (_) {}
    const to = setTimeout(() => { try { p.kill(); } catch (_) {} }, 3 * 3600e3);
    const scan = d => { err += d; if (err.length > 2e6) err = err.slice(-1e6); const m = /progress\s*=\s*(\d+)%/g; let x, last; while ((x = m.exec(d))) last = +x[1]; if (last != null && onProg) onProg(last); };
    p.stdout.on('data', scan); p.stderr.on('data', scan);
    p.on('error', e => { clearTimeout(to); res({ code: -1, err: String(e) }); });
    p.on('close', code => { clearTimeout(to); res({ code, err }); });
  });
}

/* ---------- revisión de lo que se va a ejecutar ---------- */
const OK_FILTERS = new Set(['setpts', 'asetpts', 'reverse', 'areverse', 'hqdn3d', 'unsharp', 'smartblur', 'afftdn', 'adeclip', 'dynaudnorm', 'scale', 'format', 'fps', 'trim', 'atrim', 'fade', 'afade', 'overlay', 'rotate', 'eq', 'hue', 'colorchannelmixer', 'gblur', 'vignette', 'crop', 'geq', 'atempo', 'adelay', 'amix', 'aformat', 'volume', 'pad', 'null', 'anull', 'split', 'asplit', 'boxblur', 'setsar', 'apad', 'aresample', 'colorbalance', 'unsharp', 'hflip', 'vflip', 'transpose', 'loop', 'tpad', 'concat']);
function filterNames(script) {
  const names = []; let q = false, seg = '';
  const flush = () => { const s = seg.replace(/^\s*(\[[^\]]*\]\s*)*/, '').replace(/(\s*\[[^\]]*\])*\s*$/, '').trim(); if (s) names.push(s.split('=')[0].trim()); seg = ''; };
  for (const ch of script) { if (ch === "'") q = !q; if (!q && (ch === ',' || ch === ';')) flush(); else seg += ch; }
  flush(); return names;
}
/* ---------- aceleración por hardware (GPU): se prueba con un ENCODE REAL; si ninguno pasa, CPU ----------
   Funciona en cualquier Windows: detecta sola NVIDIA (NVENC), AMD (AMF) o Intel (QuickSync) y cae a CPU si no hay. */
let HWCAPS = null;   // {h264:'nvenc'|'amf'|'qsv'|null, h265:..., lista:[...]}
const HW_VENDORS = [
  { name: 'nvenc', h264: 'h264_nvenc', h265: 'hevc_nvenc' },   // NVIDIA (prioridad)
  { name: 'amf', h264: 'h264_amf', h265: 'hevc_amf' },         // AMD
  { name: 'qsv', h264: 'h264_qsv', h265: 'hevc_qsv' },         // Intel Quick Sync
];
async function probeEncoder(enc) {
  const r = await runFF(['-hide_banner', '-f', 'lavfi', '-i', 'color=c=black:s=320x240:r=30', '-frames:v', '1', '-c:v', enc, '-f', 'null', '-'], { timeout: 20000 });
  return r.code === 0;   // solo si el encode de prueba termina bien el encoder existe Y el driver/GPU funciona
}
async function detectHW() {
  const caps = { h264: null, h265: null, lista: [] };
  for (const v of HW_VENDORS) for (const codec of ['h264', 'h265']) {
    if (caps[codec]) continue;
    try { if (await probeEncoder(v[codec])) { caps[codec] = v.name; if (!caps.lista.includes(v.name)) caps.lista.push(v.name); } } catch (_) {}
  }
  return caps;
}
async function ensureHW() {
  if (!HWCAPS) { try { HWCAPS = await detectHW(); mlog('info', 'Aceleración de video: ' + (HWCAPS.lista.length ? HWCAPS.lista.join(', ').toUpperCase() + ' (GPU disponible)' : 'ninguna GPU compatible; se usa CPU')); } catch (_) { HWCAPS = { h264: null, h265: null, lista: [] }; } }
  return HWCAPS;
}
function vencArgs(name, codec, crf) {
  const cq = String(codec === 'h265' ? crf + 3 : crf);   // CQ ~ CRF (no idéntico; el hardware pide un pelín más de bitrate)
  if (name === 'nvenc') return codec === 'h265'
    ? ['-c:v', 'hevc_nvenc', '-tag:v', 'hvc1', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', cq, '-b:v', '0']
    : ['-c:v', 'h264_nvenc', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', cq, '-b:v', '0', '-profile:v', 'high'];
  if (name === 'amf') return codec === 'h265'
    ? ['-c:v', 'hevc_amf', '-tag:v', 'hvc1', '-quality', 'quality', '-rc', 'cqp', '-qp_i', cq, '-qp_p', cq]
    : ['-c:v', 'h264_amf', '-quality', 'quality', '-rc', 'cqp', '-qp_i', cq, '-qp_p', cq, '-profile:v', 'high'];
  if (name === 'qsv') return codec === 'h265'
    ? ['-c:v', 'hevc_qsv', '-tag:v', 'hvc1', '-global_quality', cq, '-preset', 'medium']
    : ['-c:v', 'h264_qsv', '-global_quality', cq, '-preset', 'medium', '-profile:v', 'high'];
  return null;
}

function checkJob(args, script, tmp) {
  if (typeof script === 'string') {
    if (script.length > 4e6) throw new Error('filtro demasiado grande');
    const bad = filterNames(script).filter(n => !OK_FILTERS.has(n));
    if (bad.length) throw new Error('filtro no permitido: ' + bad.slice(0, 3).join(', ').slice(0, 80));
  }
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (typeof a !== 'string' || /[\r\n\0]/.test(a)) throw new Error('argumento inválido');
    if (a === '-i') {
      const v = args[i + 1];
      if (/^(color=c=0x[0-9a-fA-F]{6}:s=\d{2,5}x\d{2,5}:r=\d{1,3}|anullsrc=r=48000:cl=stereo)$/.test(v)) continue;
      if (known(v) || (tmp && under(v, tmp))) continue;
      throw new Error('entrada no autorizada: ' + path.basename(String(v)));
    }
  }
}

/* ---------- saneo del proyecto (el servidor no confía en el navegador) ---------- */
const num = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const SAFE_STR = /^[A-Za-z0-9_.#-]{0,80}$/;   // sin comillas, comas, ; [ ] = ni espacios: nada que pueda formar un filtro
function cleanProject(P) {
  if (!P || typeof P !== 'object' || !Array.isArray(P.clips) || !Array.isArray(P.tracks) || P.clips.length > 5000 || P.tracks.length > 100) throw new Error('proyecto inválido');
  const plain = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => /^[A-Za-z]{1,24}$/.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && SAFE_STR.test(v)))).map(([k, v]) => [k, typeof v === 'number' ? num(v, -1e7, 1e7, 0) : v]));
  const tracks = P.tracks.filter(t => t && typeof t === 'object').map(plain).filter(t => typeof t.id === 'string' && t.id);
  const tids = new Set(tracks.map(t => t.id));
  const clips = P.clips.filter(c => c && typeof c === 'object').map(c => {
    const o = plain(c);
    if (c.f && typeof c.f === 'object') o.f = plain(c.f);
    if (c.txt && typeof c.txt === 'object') o.txt = { size: num(c.txt.size, 1, 2000, 60) };
    return o;
  }).filter(c => typeof c.id === 'string' && c.id && ['video', 'audio', 'image', 'text'].includes(c.kind) && tids.has(c.trackId));
  return { ...plain(P), bg: /^#[0-9a-fA-F]{6}$/.test(P.bg) ? P.bg : '#000000', fps: num(P.fps, 1, 120, 30), tracks, clips };
}

/* ---------- autenticación ---------- */
let TOKEN = crypto.randomBytes(32).toString('hex');   // llave de entrada: sirve UNA sola vez
const SESSION = crypto.randomBytes(32).toString('hex');   // llave de la sesión (solo en la cookie HttpOnly)
let fails = 0;
const okHost = h => h === `127.0.0.1:${PORT}` || h === `localhost:${PORT}`;
const cookieOk = req => { const m = /(?:^|;\s*)mt=([a-f0-9]{64})/.exec(req.headers.cookie || ''); return !!m && crypto.timingSafeEqual(Buffer.from(m[1]), Buffer.from(SESSION)); };
const SEC = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'cache-control': 'no-store', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), usb=(), serial=(), hid=(), bluetooth=(), payment=(), clipboard-read=()' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self'; connect-src 'self' blob: data:; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'";

/* ---------- archivos de la interfaz ---------- */
const WEB = path.join(__dirname, 'web');
const APP_FILES = new Set(['index.html', 'app.js', 'exporter.js', 'bridge.js', 'splash.js', 'fonts.css', 'icon.png', 'qr-kofi.png', 'qr-paypal.png', 'qr-cripto.png']);
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', png: 'image/png' };
function serveStatic(rel, res) {
  if (!(APP_FILES.has(rel) || /^fonts\/[a-z0-9-]+\.woff2$/.test(rel))) { res.writeHead(404, SEC); return res.end('No encontrado'); }
  const data = fs.readFileSync(path.join(WEB, rel));
  res.writeHead(200, { ...SEC, 'content-type': MIME[path.extname(rel).slice(1)], ...(rel === 'index.html' ? { 'content-security-policy': CSP } : { 'cache-control': 'max-age=3600' }) });
  res.end(data);
}
function serveMedia(req, res, p) {
  if (!(known(p) || isProxy(p))) { mlog('warn', 'medio denegado: ' + path.basename(String(p))); res.writeHead(403, SEC); return res.end(); }
  let st; try { st = fs.statSync(p); if (!st.isFile()) throw 0; } catch (_) { res.writeHead(404, SEC); return res.end(); }
  const size = st.size, type = MEDIA_MIME[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream';
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let start = 0, end = size - 1, status = 200;
  if (m) { if (m[1] === '') start = Math.max(0, size - (+m[2] || 0)); else { start = +m[1]; if (m[2] !== '') end = Math.min(+m[2], size - 1); } status = 206; }
  if (start > end || start >= size) { res.writeHead(416, { ...SEC, 'content-range': `bytes */${size}` }); return res.end(); }
  const h = { ...SEC, 'cache-control': 'private, max-age=600', 'content-type': type, 'accept-ranges': 'bytes', 'content-length': String(end - start + 1) };
  if (status === 206) h['content-range'] = `bytes ${start}-${end}/${size}`;
  res.writeHead(status, h); fs.createReadStream(p, { start, end }).pipe(res);
}

/* ---------- progreso (eventos del servidor) ---------- */
const listeners = new Set();
const emit = (ev, data) => { const s = `event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`; for (const r of listeners) { try { r.write(s); } catch (_) {} } };

/* ---------- abrir carpeta / archivo en la PC ---------- */
function shellOpen(p, select) {
  try {
    if (isWin) spawn('explorer.exe', select ? ['/select,', p] : [p], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
    else if (process.platform === 'darwin') spawn('open', select ? ['-R', p] : [p], { detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [select ? path.dirname(p) : p], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
  } catch (_) {}
}
const safeName = (s, d) => String(s || d).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/\.{2,}/g, '.').replace(/^\.+/, '').trim().slice(0, 90) || d;
function unique(dir, base, ext) { let p = path.join(dir, base + ext), i = 2; while (fs.existsSync(p)) p = path.join(dir, `${base} (${i++})${ext}`); return p; }

/* ---------- API ---------- */
let job = null;   // un render a la vez: la PC entera para ese video
const api = {
  lockstate: () => ({ estado: lock.state() }),
  setup: ({ password }) => { lock.setup(password); mlog('info', 'Contraseña creada y programa activado en esta computadora'); return { ok: true }; },
  /* desactivar / borrar los datos de esta PC: exige la contraseña */
  uninstall: ({ password }) => {
    try { lock.verifyPassword(password); } catch (e) { mlog('warn', 'Intento de desactivar rechazado: ' + e.message); return { ok: false, code: e.code || 'ERR', error: e.message }; }
    let borrados = 0;
    try { for (const f of fs.readdirSync(cfg.proyectos)) if (/\.(montaje|bak|tmp)$/i.test(f)) { fs.unlinkSync(path.join(cfg.proyectos, f)); borrados++; } } catch (_) {}
    try { for (const f of fs.readdirSync(PROX)) fs.unlinkSync(path.join(PROX, f)); } catch (_) {}
    try { fs.unlinkSync(AUTOSAVE); } catch (_) {}
    lock.forget(); projectPaths.clear(); knownMedia.clear();
    mlog('info', `Desactivado en esta computadora; ${borrados} proyecto(s) cifrado(s) borrado(s)`);
    return { ok: true, borrados };
  },
  info: () => ({ version: VERSION, obra: OBRA, autor: AUTOR, ligero: true, bloqueado: lock.locked, configurado: lock.configured, ffmpeg: path.basename(FF), ffmpegMajor: FF_MAJOR, ffmpegOk: !path.isAbsolute(FF) || fs.existsSync(FF), data: DATA, platform: process.platform, cpus: os.cpus().length, ramGB: Math.round(os.totalmem() / 1e9), salida: cfg.salida, proyectos: cfg.proyectos, prioridad: cfg.prioridad, carpetas: roots(), importados: cfg.importados, aceleracion: HWCAPS }),
  log: ({ lines }) => { if (Array.isArray(lines)) writeLog(lines.slice(0, 300).map(l => String(l).slice(0, 20000).replace(/[\r\n]+/g, ' ⏎ '))); return true; },
  roots: () => roots().map(r => ({ path: r, name: r === norm(HOME) ? 'Mi carpeta personal' : r })),
  list: ({ dir }) => {
    if (typeof dir !== 'string' || !inRoots(dir) || !realOk(dir)) throw new Error('carpeta no permitida');
    const out = [];
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).slice(0, 5000)) {
      if (e.name.startsWith('.') || /^(\$|desktop\.ini$|ntuser)/i.test(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) out.push({ name: e.name, path: p, dir: true });
      else if (e.isFile()) { const ext = path.extname(e.name).slice(1).toLowerCase(); if (MEDIA_EXT.has(ext) || ext === 'montaje' || ext === 'json') { let size = 0; try { size = fs.statSync(p).size; } catch (_) {} out.push({ name: e.name, path: p, size, ext }); } }
    }
    out.sort((a, b) => (b.dir ? 1 : 0) - (a.dir ? 1 : 0) || a.name.localeCompare(b.name, 'es', { numeric: true }));
    const up = path.dirname(dir); return { dir, up: up !== dir && inRoots(up) ? up : null, items: out };
  },
  uploadCheck: ({ name, size }) => {   // si ya se subió el mismo archivo (nombre y tamaño), se reutiliza: no se duplica
    const n = safeName(name, ''), ext = path.extname(n).slice(1).toLowerCase();
    if (!n || !MEDIA_EXT.has(ext)) return { ok: false, error: 'Tipo de archivo no soportado' };
    const p = path.join(cfg.importados, n); try { const st = fs.statSync(p); if (st.isFile() && st.size === +size) return { ok: true, path: p }; } catch (_) {}
    return { ok: true, path: null };
  },
  exists: ({ p }) => { if (!(mediaPathOk(p) || isProxy(p))) return false; try { return fs.statSync(p).isFile(); } catch (_) { return false; } },
  probe: async ({ p }) => {
    if (!mediaPathOk(p)) return { ok: false, error: 'Ruta fuera de las carpetas permitidas o tipo de archivo no soportado' };
    const r = await runFF(['-hide_banner', ...LOCAL_IN, '-i', p], { timeout: 30000 });
    const info = parseProbe(r.err);
    if (!info.hasVideo && !info.hasAudio) return { ok: false, error: 'FFmpeg no reconoce el archivo', detail: r.err.split('\n').slice(-3).join(' ') };
    const kind = /^(png|jpe?g|webp|gif|bmp|avif)$/i.test(path.extname(p).slice(1)) ? 'image' : (info.hasVideo ? 'video' : 'audio');
    knownMedia.set(norm(p), { ...info, kind, duration: kind === 'image' ? 5 : info.duration });
    return { ok: true, size: fs.statSync(p).size, ...info };
  },
  thumb: async ({ p, t }) => {
    if (!known(p)) return null;
    const tt = Number.isFinite(+t) && +t > 0 ? Math.min(+t, 86400) : 0;
    const r = await runFF(['-hide_banner', ...(tt > 0 ? ['-ss', String(tt)] : []), ...LOCAL_IN, '-i', p, '-frames:v', '1', '-vf', 'scale=192:108:force_original_aspect_ratio=increase,crop=192:108,format=yuvj420p', '-f', 'image2pipe', '-c:v', 'mjpeg', '-q:v', '5', 'pipe:1'], { timeout: 30000 });
    return r.code === 0 && r.out.length ? 'data:image/jpeg;base64,' + r.out.toString('base64') : null;
  },
  wave: async ({ p }) => {   // forma de onda hecha por FFmpeg (el navegador no lee el archivo entero)
    if (!known(p)) return null;
    const r = await runFF(['-hide_banner', ...LOCAL_IN, '-i', p, '-filter_complex', 'aformat=channel_layouts=mono,showwavespic=s=1200x60:colors=0xd2fff0:split_channels=0', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', 'pipe:1'], { timeout: 120000 });
    return r.code === 0 && r.out.length ? 'data:image/png;base64,' + r.out.toString('base64') : null;
  },
  proxy: async ({ p }) => {
    if (!known(p)) return { ok: false, error: 'medio no autorizado' };
    const st = fs.statSync(p), id = crypto.createHash('sha256').update(norm(p) + st.size + st.mtimeMs).digest('hex').slice(0, 20);
    const out = path.join(PROX, id + '.mp4');
    if (fs.existsSync(out) && fs.statSync(out).size > 1000) return { ok: true, path: out, cached: true };
    const r = await runFF(['-hide_banner', '-y', ...LOCAL_IN, '-i', p, '-vf', "scale='min(1280,iw)':-2", '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { timeout: 6 * 3600e3 });
    if (r.code !== 0) { try { fs.unlinkSync(out); } catch (_) {} return { ok: false, error: r.err.split('\n').slice(-3).join(' ') }; }
    return { ok: true, path: out };
  },
  clearProxies: () => { let n = 0; for (const f of fs.readdirSync(PROX)) { try { fs.unlinkSync(path.join(PROX, f)); n++; } catch (_) {} } return n; },
  subsInfo: () => { const exe = whisperExe(), model = whisperModel(); return { instalado: !!(exe && model), motor: exe ? path.basename(exe) : null, modelo: model ? path.basename(model) : null, carpeta: WHISPER_DIR }; },
  subsAuto: async ({ path: p, in: tin, dur, speed, lang }) => {
    const exe = whisperExe(), model = whisperModel();
    if (!exe || !model) return { ok: false, needInstall: true, error: 'Falta instalar el motor de subtítulos (carpeta "whisper")' };
    if (!known(p)) return { ok: false, error: 'medio no autorizado' };
    const L = ['es', 'en', 'pt', 'fr', 'it', 'de', 'auto'].includes(lang) ? lang : 'es';
    const tin2 = Math.max(0, +tin || 0), d = Math.min(7200, Math.max(0.1, +dur || 0)), threads = Math.max(2, Math.min(8, os.cpus().length));
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'montaje-sub-')); const wav = path.join(tmp, 'a.wav'), of = path.join(tmp, 'out');
    try {
      emit('subnota', { m: 'Sacando el audio del video…' });
      const ex = await runFF(['-hide_banner', '-y', ...(tin2 > 0 ? ['-ss', String(tin2)] : []), ...LOCAL_IN, '-i', p, '-t', String(d), '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav], { timeout: 3600e3 });
      if (ex.code !== 0 || !fs.existsSync(wav)) throw new Error('No se pudo sacar el audio del video');
      emit('subnota', { m: 'Transcribiendo con el motor local (puede tardar)…' });
      const r = await runWhisper(exe, ['-m', model, '-f', wav, '-l', L, '-osrt', '-of', of, '-t', String(threads), '--print-progress'], pct => emit('subprog', { pct }));
      let srt = ''; try { srt = fs.readFileSync(of + '.srt', 'utf8'); } catch (_) {}
      if (r.code !== 0 && !srt) throw new Error('El motor de subtítulos falló: ' + (r.err || '').split('\n').filter(Boolean).slice(-2).join(' ').slice(0, 200));
      if (!srt.trim()) throw new Error('No se reconoció voz en el audio');
      mlog('info', `Subtítulos automáticos: ${path.basename(p)} (${L})`);
      return { ok: true, srt };
    } catch (e) { mlog('error', 'Subtítulos auto: ' + e.message); return { ok: false, error: e.message }; }
    finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  },
  autosaveWrite: ({ json }) => { if (typeof json !== 'string' || json.length > 50e6) return false; const t = AUTOSAVE + '.tmp'; fs.writeFileSync(t, lock.encText(json)); fs.renameSync(t, AUTOSAVE); return true; },
  autosaveRead: () => { try { if (fs.statSync(AUTOSAVE).size > 60e6) return null; return lock.decText(fs.readFileSync(AUTOSAVE)); } catch (_) { return null; } },
  projectList: () => {
    const seen = new Map();
    const add = p => { try { const st = fs.statSync(p); if (st.isFile()) seen.set(norm(p), { path: p, name: path.basename(p, path.extname(p)), mtime: st.mtimeMs, size: st.size }); } catch (_) {} };
    try { for (const f of fs.readdirSync(cfg.proyectos)) if (/\.montaje$/i.test(f)) add(path.join(cfg.proyectos, f)); } catch (_) {}
    for (const p of projectPaths) add(p);
    return [...seen.values()].sort((a, b) => b.mtime - a.mtime).slice(0, 200);
  },
  projectSave: ({ json, path: p, name, saveAs }) => {
    if (typeof json !== 'string' || json.length > 50e6) throw new Error('proyecto inválido');
    let target = typeof p === 'string' && projectPaths.has(norm(p)) && !saveAs ? p : null;
    if (!target) target = unique(cfg.proyectos, safeName(name, 'Mi proyecto'), '.montaje');
    if (fs.existsSync(target)) fs.copyFileSync(target, target + '.bak');
    const t = target + '.tmp'; fs.writeFileSync(t, lock.encText(json)); fs.renameSync(t, target);   // cifrado en disco
    projectPaths.add(norm(target)); mlog('info', 'Proyecto guardado: ' + target); return target;
  },
  projectOpen: ({ path: p }) => {
    if (typeof p !== 'string' || !/\.(montaje|json)$/i.test(p)) throw new Error('no es un proyecto');
    const ok = projectPaths.has(norm(p)) || under(p, norm(cfg.proyectos)) || (inRoots(p) && realOk(p));
    if (!ok) throw new Error('proyecto fuera de las carpetas permitidas');
    if (fs.statSync(p).size > 60e6) throw new Error('El proyecto es demasiado grande (máx. 50 MB)');
    projectPaths.add(norm(p)); mlog('info', 'Proyecto abierto: ' + p);
    return { path: p, json: lock.decText(fs.readFileSync(p)) };   // descifra con tu contraseña + esta PC
  },
  exportTarget: ({ name, ext }) => { const e = ext === 'mp3' ? '.mp3' : '.mp4'; const p = unique(cfg.salida, safeName(name, 'video'), e); if (path.dirname(p) !== norm(cfg.salida)) throw new Error('nombre inválido'); exportTargets.add(norm(p)); return p; },
  show: ({ p }) => { if (typeof p === 'string' && exported.has(norm(p))) shellOpen(p, true); return true; },
  open: ({ p }) => { if (typeof p === 'string' && exported.has(norm(p)) && fs.existsSync(p)) { shellOpen(p, false); return ''; } return 'bloqueado'; },
  openLogs: () => { shellOpen(LOGS, false); return true; },
  cancel: () => { if (!job) return false; job.canceled = true; for (const p of job.procs) { p._canceled = true; try { p.stdin.write('q'); } catch (_) {} setTimeout(() => { try { p.kill(); } catch (_) {} }, 1500); } return true; },
  status: () => job ? { busy: true, out: job.out, t: job.t, total: job.total, via: job.via } : { busy: false },
  render: async (q) => {
    if (job) return { code: -1, error: 'Ya hay una exportación en curso' };
    const out = q && q.out;
    if (typeof out !== 'string' || !exportTargets.has(norm(out))) return { code: -1, error: 'Exportación rechazada: destino no autorizado' };
    let P, media = Object.create(null), o;
    try {
      P = cleanProject(q.P);
      for (const c of P.clips) if (c.mediaId && !media[c.mediaId]) {
        const m = q.media && q.media[c.mediaId]; if (!m || !known(m.path)) throw new Error('medio no autorizado: ' + (m && path.basename(String(m.path)) || c.mediaId));
        media[c.mediaId] = { path: m.path, ...knownMedia.get(norm(m.path)) };
      }
      const O = q.o || {};
      o = { W: Math.round(num(O.W, 16, 7680, 1920) / 2) * 2, H: Math.round(num(O.H, 16, 7680, 1080) / 2) * 2, fps: num(O.fps, 1, 120, 30), crf: Math.round(num(O.crf, 0, 51, 23)),
        preset: ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow'].includes(O.preset) ? O.preset : 'veryfast', codec: O.codec === 'h265' ? 'h265' : 'h264', audioOnly: !!O.audioOnly };
      if (!Array.isArray(q.texts) || q.texts.length > 2000) throw new Error('textos inválidos');
      for (const t of q.texts) if (!t || !/^t_[A-Za-z0-9_-]{1,64}\.png$/.test(t.file) || typeof t.dataUrl !== 'string' || t.dataUrl.length > 25e6 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(t.dataUrl)) throw new Error('imagen de texto inválida');
    } catch (e) { mlog('error', 'Exportación rechazada: ' + e.message); return { code: -1, error: 'Exportación rechazada: ' + e.message }; }
    for (const d of [cfg.salida, os.tmpdir()]) { try { const f = fs.statfsSync(d); if (f.bavail * f.bsize < 2e9) { mlog('error', 'Poco espacio en ' + d); return { code: -1, error: `Queda menos de 2 GB libres en ${d}. Libera espacio antes de exportar.` }; } } catch (_) {} }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'montaje-'));
    const textPngs = Object.create(null);
    for (const t of q.texts) { fs.writeFileSync(path.join(tmp, t.file), Buffer.from(t.dataUrl.split(',')[1], 'base64')); }
    for (const [cid, v] of Object.entries(q.textPngs || {})) if (v && /^t_[A-Za-z0-9_-]{1,64}\.png$/.test(v.file) && fs.existsSync(path.join(tmp, v.file))) textPngs[cid] = { path: path.join(tmp, v.file), w: num(v.w, 1, 16384, 1), h: num(v.h, 1, 16384, 1) };
    // marca "Flasheo" opcional: reusa el canal de PNG validado (t_marca.png ya escrito arriba)
    if (q.marca && ['breve', 'siempre'].includes(q.marca.modo) && fs.existsSync(path.join(tmp, 't_marca.png'))) {
      o.marca = { path: path.join(tmp, 't_marca.png'), w: num(q.marca.w, 1, 16384, 1), h: num(q.marca.h, 1, 16384, 1), modo: q.marca.modo, dur: 1.5 };
    }
    const prio = ['baja', 'normal', 'alta'].includes(q.prio) ? q.prio : cfg.prioridad;
    const mode = ['auto', 'normal', 'copia'].includes(q.mode) ? q.mode : 'auto';
    /* aceleración: auto (GPU si hay), gpu (forzar), cpu (solo software, máxima calidad) */
    const accel = ['auto', 'cpu', 'gpu'].includes(q.accel) ? q.accel : 'auto';
    let venc = 'cpu';
    if (!o.audioOnly && accel !== 'cpu') {
      const caps = await ensureHW();
      const pick = caps && caps[o.codec];
      if (pick) { o.venc = vencArgs(pick, o.codec, o.crf); venc = pick; }
      else if (accel === 'gpu') mlog('warn', 'Se pidió GPU pero ningún encoder por hardware funciona en esta PC; se exporta con CPU.');
    }
    const cpus = os.cpus().length;
    let parallel = o.audioOnly || mode === 'normal' || o.venc ? 1 : (cfg.tramos === 'auto' ? Math.max(2, Math.min(8, Math.round(cpus / 4))) : num(cfg.tramos, 1, 16, 2));
    // con GPU un solo proceso: dividir en tramos solo contendería el chip de video (y de paso evita el crash de RAM del CPU)
    /* límite por memoria: cada FFmpeg en 4K/60 con varias capas usa varios GB; si lanzamos demasiados a la vez, la PC se queda sin RAM y se cae.
       Estimamos la RAM por proceso según la resolución y no pasamos de ~60 % de la RAM total. */
    if (parallel > 1) {
      const px = o.W * o.H, fpsK = (o.fps > 45 ? 1.5 : 1);
      const perProc = (px >= 3840 * 2160 ? 3.5 : px >= 2560 * 1440 ? 2.2 : px >= 1920 * 1080 ? 1.3 : 0.7) * fpsK;
      const byRam = Math.max(1, Math.floor((os.totalmem() / 1e9 * 0.6) / perProc));
      const capped = Math.min(parallel, byRam);
      if (capped < parallel) mlog('info', `Tramos ajustados de ${parallel} a ${capped} para no agotar la RAM (${o.W}×${o.H} ${o.fps} cps, ${Math.round(os.totalmem() / 1e9)} GB)`);
      parallel = capped;
    }
    job = { out, procs: [], t: 0, total: 0, via: '' };
    mlog('info', `Render: ${out} · ${o.audioOnly ? 'MP3' : `${o.W}×${o.H} ${o.fps} cps ${o.codec} CRF ${o.crf} ${o.venc ? 'GPU ' + venc.toUpperCase() : o.preset + ' (CPU)'}`} · modo ${mode} · prioridad ${prio} · hasta ${parallel} tramo(s) · ${cpus} núcleos / ${Math.round(os.totalmem() / 1e9)} GB`);
    emit('progreso', { t: 0, total: 0 });
    try {
      const rj = { meta: `Hecho con Flasheo ${VERSION} (obra ${OBRA}, © 2026 ${AUTOR})`, P, media, textPngs, o, mode, parallel, prio, out, tmp, ff: FF, ffMajor: FF_MAJOR, check: (a, s) => checkJob(a, s, tmp) };
      const r = await R.render(rj, {
        register: p => job.procs.push(p),
        log: (l, m) => { mlog(l, m); emit('nota', { m }); },
        onProgress: (t, total, info) => { job.t = t; job.total = total; job.via = info.via; emit('progreso', { t, total, via: info.via, parts: info.parts }); }
      });
      if (job.canceled && r.code === 0) r.code = 255;   // FFmpeg sale con 0 al recibir «q»: igual es una cancelación
      if (r.code !== 0) {
        if (!job.canceled && (r.tail || r.error)) { try { const ef = path.join(LOGS, `error-export-${Date.now()}.txt`); fs.writeFileSync(ef, `Flasheo ${VERSION}\n${o.W}×${o.H} ${o.fps}cps ${o.codec} CRF${o.crf} ${o.preset} · vía ${r.via} · código ${r.code}\n\n${r.tail || r.error || ''}`); mlog('info', 'Detalle del fallo guardado en ' + path.basename(ef)); } catch (_) {} }
        mlog(r.canceled || job.canceled ? 'warn' : 'error', `Render ${job.canceled ? 'cancelado' : 'falló'} (${r.via}, código ${r.code}): ${(r.tail || '').split('\n').filter(Boolean).slice(-8).join(' | ').slice(0, 600)}`);
        try { fs.unlinkSync(out); } catch (_) {} return { code: r.code || -1, canceled: job.canceled, tail: r.tail, error: r.error, via: r.via };
      }
      exported.add(norm(out));
      const size = fs.statSync(out).size;
      mlog('info', `Render terminado vía ${r.via}${r.parts ? ` (${r.parts} tramos)` : ''}: ${out} (${(size / 1e6).toFixed(1)} MB, ${r.secs.toFixed(1)} s)`);
      return { code: 0, size, via: r.via, parts: r.parts, secs: r.secs, why: rj.why || '', venc };
    } catch (e) { mlog('error', 'Render: ' + e.message); try { fs.unlinkSync(out); } catch (_) {} return { code: -1, error: e.message }; }
    finally { job = null; try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} emit('fin', {}); }
  }
};

/* ---------- subir (arrastrar y pegar) ----------
   El navegador no da la ruta del archivo arrastrado, así que se copia a «Importados» por la conexión local.
   Reglas: cabecera anti-CSRF, tipo permitido, tamaño declarado = recibido, espacio libre, un archivo a la vez,
   escritura a .parte y renombrado al final, y FFmpeg debe reconocerlo (si no, se borra). */
let uploading = false;
async function upload(req, res, u) {
  const done = (code, obj) => { if (!res.headersSent) { res.writeHead(code, { ...SEC, 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); } };
  const reject = (code, obj) => {   // rechazo antes de recibir: si es poco, se descarta lo enviado y se responde; si es mucho, se responde y se corta
    if (+req.headers['content-length'] <= 1e6) { req.on('end', () => done(code, obj)); req.on('error', () => {}); req.resume(); }
    else { res.setHeader('connection', 'close'); done(code, obj); req.destroy(); }
  };
  if (req.headers['x-montaje'] !== '1' || req.headers['content-type'] !== 'application/octet-stream') { return reject(403, { ok: false, error: 'rechazado' }); }
  const name = safeName(u.searchParams.get('name'), ''), size = +u.searchParams.get('size'), ext = path.extname(name).slice(1).toLowerCase();
  if (!name || !MEDIA_EXT.has(ext)) { return reject(200, { ok: false, error: 'Tipo de archivo no soportado: ' + (name || 'sin nombre') }); }
  if (!Number.isSafeInteger(size) || size <= 0 || size > 100e9 || +req.headers['content-length'] !== size) { return reject(200, { ok: false, error: 'Tamaño inválido' }); }
  try { const f = fs.statfsSync(cfg.importados); if (f.bavail * f.bsize < size + 2e9) { return reject(200, { ok: false, error: `No hay espacio: hace falta ${(size / 1e9 + 2).toFixed(1)} GB libres en ${cfg.importados}` }); } } catch (_) {}
  if (uploading) { return reject(200, { ok: false, error: 'Ya se está copiando otro archivo' }); }
  uploading = true;
  const part = path.join(cfg.importados, '.' + crypto.randomBytes(8).toString('hex') + '.parte');
  let got = 0, failed = false;
  const ws = fs.createWriteStream(part, { flags: 'wx' });
  const clean = () => { try { fs.unlinkSync(part); } catch (_) {} };
  req.on('aborted', () => { failed = true; ws.destroy(); clean(); });
  try {
    for await (const c of req) { got += c.length; if (got > size) throw new Error('El archivo es más grande de lo declarado'); if (!ws.write(c)) await new Promise(r => ws.once('drain', r)); }
    await new Promise((r, j) => ws.end(e => e ? j(e) : r()));
    if (failed || got !== size) throw new Error('La copia quedó incompleta');
    const target = unique(cfg.importados, path.basename(name, path.extname(name)), path.extname(name));
    fs.renameSync(part, target);
    const pr = await api.probe({ p: target });
    if (!pr.ok) { try { fs.unlinkSync(target); } catch (_) {} knownMedia.delete(norm(target)); throw new Error('FFmpeg no lo reconoce como video, audio o imagen'); }
    mlog('info', `Archivo recibido (arrastrar/pegar): ${target} (${(size / 1e6).toFixed(1)} MB)`);
    done(200, { ok: true, v: target });
  } catch (e) { ws.destroy(); clean(); mlog('warn', `Subida rechazada (${name}): ${e.message}`); done(200, { ok: false, error: e.message }); }
  finally { uploading = false; }
}

/* ---------- servidor HTTP ---------- */
const server = http.createServer(async (req, res) => {
  try {
    if (!okHost(req.headers.host)) { res.writeHead(421, SEC); return res.end('Host no permitido'); }   // anti DNS-rebinding
    const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (u.pathname === '/entrar') {
      const k = u.searchParams.get('k') || '';
      if (cookieOk(req)) { res.writeHead(302, { ...SEC, location: '/' }); return res.end(); }   // ya dentro (recargar la página)
      if (TOKEN && fails < 20 && k.length === 64 && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(TOKEN))) {
        TOKEN = null;   // usada: el enlace ya no sirve para nadie más (ni desde el historial ni desde la lista de procesos)
        mlog('info', 'Sesión abierta'); res.writeHead(302, { ...SEC, 'set-cookie': `mt=${SESSION}; HttpOnly; SameSite=Strict; Path=/`, location: '/' }); return res.end();
      }
      fails++; mlog('warn', `Intento de entrada rechazado (${fails})${TOKEN ? '' : ': la llave ya se usó'}`); if (fails === 20) mlog('warn', 'Demasiados intentos: la entrada queda cerrada hasta reiniciar Flasheo');
      res.writeHead(403, { ...SEC, 'content-type': 'text/html; charset=utf-8' }); return res.end('<meta charset="utf-8"><p style="font:16px sans-serif;padding:40px">Esta llave ya se usó o no es válida. Cierra Flasheo y ábrelo otra vez con Montaje.cmd.</p>');
    }
    if (!cookieOk(req)) { res.writeHead(401, { ...SEC, 'content-type': 'text/html; charset=utf-8' }); return res.end('<meta charset="utf-8"><p style="font:16px sans-serif;padding:40px">Abre Flasheo con su acceso directo (Montaje.cmd).</p>'); }
    const origin = req.headers.origin;
    if (origin && origin !== `http://127.0.0.1:${PORT}` && origin !== `http://localhost:${PORT}`) { mlog('warn', 'Origen rechazado: ' + String(origin).slice(0, 100)); res.writeHead(403, SEC); return res.end(); }
    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) return serveStatic('index.html', res);
    if (lock.locked && (u.pathname === '/media' || u.pathname === '/eventos' || u.pathname === '/api/upload')) { res.writeHead(403, SEC); return res.end(); }
    if (req.method === 'GET' && u.pathname === '/media') return serveMedia(req, res, u.searchParams.get('p') || '');
    if (req.method === 'GET' && u.pathname === '/eventos') {
      res.writeHead(200, { ...SEC, 'content-type': 'text/event-stream', connection: 'keep-alive' }); res.write(': ok\n\n');
      if (listeners.size >= 8) { res.end(); return; }
      listeners.add(res); req.on('close', () => listeners.delete(res)); return;
    }
    if (req.method === 'POST' && u.pathname === '/api/upload') return upload(req, res, u);
    if (req.method === 'POST' && u.pathname.startsWith('/api/')) {
      if (req.headers['x-montaje'] !== '1' || !/^application\/json/.test(req.headers['content-type'] || '')) { res.writeHead(403, SEC); return res.end(); }   // anti-CSRF
      const name = u.pathname.slice(5);
      const fn = api[name]; if (!Object.prototype.hasOwnProperty.call(api, name)) { res.writeHead(404, SEC); return res.end(); }
      if (lock.locked && !['lockstate', 'setup', 'info'].includes(name)) { res.writeHead(200, { ...SEC, 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: false, locked: true, error: 'Flasheo no está activado en esta computadora' })); }
      let size = 0; const chunks = [];
      for await (const c of req) { size += c.length; if (size > 120e6) { res.writeHead(413, { ...SEC, connection: 'close' }); res.end(); req.destroy(); return; } chunks.push(c); }
      let body; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_) { res.writeHead(400, SEC); return res.end(); }
      let out, status = 200;
      try { out = { ok: true, v: await fn(body || {}) }; } catch (e) { out = { ok: false, error: e.message }; status = 200; }
      res.writeHead(status, { ...SEC, 'content-type': 'application/json' }); return res.end(JSON.stringify(out));
    }
    if (req.method === 'GET') return serveStatic(u.pathname.replace(/^\/+/, ''), res);
    res.writeHead(405, SEC); res.end();
  } catch (e) { mlog('error', 'HTTP: ' + e.message); try { res.writeHead(500, SEC); res.end(); } catch (_) {} }
});
server.headersTimeout = 20000; server.requestTimeout = 0; server.keepAliveTimeout = 5000;

function openBrowser(url) {
  if (!cfg.abrirNavegador || process.env.MONTAJE_NO_BROWSER) return;
  const prof = path.join(DATA, 'navegador');
  const cands = isWin ? [path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'), path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge'];
  const exe = cands.find(p => { try { return fs.statSync(p).isFile(); } catch (_) { return false; } });
  /* ventana de aplicación con perfil propio: sin pestañas, sin extensiones, sin tocar tu navegador normal */
  if (exe) { spawn(exe, [`--app=${url}`, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--disable-component-update', '--start-maximized'], { detached: true, stdio: 'ignore' }).unref(); return; }
  if (isWin) spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' }).unref();
}

(async () => {
  const v = await runFF(['-hide_banner', '-version'], { timeout: 15000 });
  const m = /ffmpeg version n?(\d+)/.exec(v.out.toString() + v.err); if (m) FF_MAJOR = +m[1];
  server.on('error', e => { mlog('error', 'No se pudo abrir el puerto ' + PORT + ': ' + e.message); console.error(e.code === 'EADDRINUSE' ? `Flasheo ya está abierto (puerto ${PORT} ocupado).` : e.message); process.exit(1); });
  server.listen(PORT, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${PORT}/entrar?k=${TOKEN}`;
    if (INTEG.dev) mlog('warn', 'Sin integridad.json (modo desarrollo)'); else mlog('info', 'Integridad verificada');
    { const we = whisperExe(), wm = whisperModel(); mlog('info', we && wm ? `Subtítulos automáticos: listos (${path.basename(we)}, ${path.basename(wm)})` : 'Subtítulos automáticos: sin instalar (carpeta whisper vacía)'); }
    mlog('info', lock.state() === 'setup' ? 'Primer arranque: falta activar (crear contraseña)' : lockAuto ? 'Activado en esta computadora: abre sin contraseña' : lock.state() === 'otra_pc' ? 'ATADO A OTRA COMPUTADORA: no abre aquí' : 'Candado: ' + lock.state());
    mlog('info', `Flasheo ${VERSION} · © 2026 ${AUTOR} · obra ${OBRA} · Node ${process.version} · ${os.type()} ${os.release()} · ${os.cpus().length} núcleos · ${Math.round(os.totalmem() / 1e9)} GB · FFmpeg ${m ? m[1] : '?'} (${FF})`);
    console.log(`Flasheo ${VERSION} · © 2026 ${AUTOR} · software libre GPL-3.0 · GRATIS (si pagaste, te estafaron).\nListo.\nSi no se abrió solo, entra a: ${url}\nCierra esta ventana para salir.`);
    if (process.env.MONTAJE_TOKEN_FILE) fs.writeFileSync(process.env.MONTAJE_TOKEN_FILE, url);
    openBrowser(url);
  });
  ensureHW();   // detecta la GPU en segundo plano para que la primera exportación ya la use
})();
