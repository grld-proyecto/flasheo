/*! Flasheo — plan de render (decisiones PURAS y testeables, sin I/O ni FFmpeg).
 *  Software libre GNU GPL-3.0 · © 2026 Grld (GRLD Proyect) · obra MTJ-34763688E3DE.
 *  Separa el "qué hacer" (encoder, tramos) del "cómo hacerlo" (render.js/exporter.js).
 *  Así se prueba con tablas entrada→plan sin arrancar FFmpeg. FLSHO-CANARY-7Q2X9K */
'use strict';

/* Argumentos de FFmpeg para cada encoder por hardware. CQ ~ CRF (no idéntico). */
function vencArgs(name, codec, crf) {
  const cq = String(codec === 'h265' ? crf + 3 : crf);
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

/* Elige el encoder dado el pedido (accel) y las capacidades detectadas (caps).
   Puro: no detecta hardware (eso lo hace el servidor y pasa caps aquí). */
function planEncoder(o, accel, caps) {
  if (o.audioOnly || accel === 'cpu') return { venc: 'cpu', args: null, warnGpu: false };
  const pick = caps && caps[o.codec];
  if (pick) return { venc: pick, args: vencArgs(pick, o.codec, o.crf), warnGpu: false };
  return { venc: 'cpu', args: null, warnGpu: accel === 'gpu' };   // se pidió GPU pero no hay
}

/* Decide cuántos tramos en paralelo, con tope por RAM (evita el OOM de 4K).
   Puro: recibe los hechos del sistema (sys = {cpus, totalmem}) en vez de leerlos. */
function planParallel(o, mode, hasVenc, cfg, sys) {
  const nTramos = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(1, Math.min(16, n)) : 2; };
  let parallel = o.audioOnly || mode === 'normal' || hasVenc ? 1
    : (cfg.tramos === 'auto' ? Math.max(2, Math.min(8, Math.round(sys.cpus / 4))) : nTramos(cfg.tramos));
  let note = '';
  if (parallel > 1) {
    const px = o.W * o.H, fpsK = (o.fps > 45 ? 1.5 : 1);
    const perProc = (px >= 3840 * 2160 ? 3.5 : px >= 2560 * 1440 ? 2.2 : px >= 1920 * 1080 ? 1.3 : 0.7) * fpsK;
    const byRam = Math.max(1, Math.floor((sys.totalmem / 1e9 * 0.6) / perProc));
    const capped = Math.min(parallel, byRam);
    if (capped < parallel) note = `Tramos ajustados de ${parallel} a ${capped} para no agotar la RAM (${o.W}×${o.H} ${o.fps} cps, ${Math.round(sys.totalmem / 1e9)} GB)`;
    parallel = capped;
  }
  return { parallel, note };
}

module.exports = { vencArgs, planEncoder, planParallel };
