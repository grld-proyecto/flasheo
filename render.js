/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0: puedes usarlo, estudiarlo, compartirlo y
 *  modificarlo libremente, manteniéndolo libre y con sus créditos. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
/* Montaje Ligero — motor de render (Node, sin dependencias).
   Elige la vía más rápida: corte sin recodificar, render en paralelo por tramos o render normal.
   Todo lo arma el servidor con exporter.js: el navegador nunca envía argumentos de FFmpeg. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const X = require('./web/exporter.js');

const PRIO = { baja: os.constants.priority.PRIORITY_BELOW_NORMAL, normal: os.constants.priority.PRIORITY_NORMAL, alta: os.constants.priority.PRIORITY_HIGH };

function runFF(ff, args, { prio = 'normal', onProgress, register } = {}) {
  return new Promise(resolve => {
    let p; try { p = spawn(ff, args, { windowsHide: true, shell: false }); } catch (e) { return resolve({ code: -1, tail: String(e) }); }
    try { os.setPriority(p.pid, PRIO[prio] ?? PRIO.normal); } catch (_) {}
    register && register(p);
    let tail = '', buf = '';
    p.stdout.on('data', d => {
      buf += d; let i; const pr = {};
      while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); const [k, v] = l.split('='); if (k) pr[k] = v; }
      if (onProgress && (pr.out_time_us || pr.out_time_ms)) onProgress(+(pr.out_time_us || pr.out_time_ms) / 1e6, pr.speed);
    });
    p.stderr.on('data', d => { tail = (tail + d).slice(-6000); });
    p.on('error', e => resolve({ code: -1, tail: String(e) }));
    p.on('close', code => resolve({ code, tail, canceled: p._canceled }));
  });
}
const prog = ['-hide_banner', '-y', '-progress', 'pipe:1', '-nostats'];
const fixScript = (args, scriptPath, major) => { const out = []; for (let i = 0; i < args.length; i++) { if (args[i] === '-filter_complex_script') { out.push(major >= 7 ? '-/filter_complex' : '-filter_complex_script', scriptPath); i++; } else out.push(args[i]); } return out; };
const LOCAL = a => { const out = []; for (let i = 0; i < a.length; i++) { if (a[i] === '-i' && !/^(color=|anullsrc=)/.test(a[i + 1])) out.push('-protocol_whitelist', 'file,pipe'); out.push(a[i]); } return out; };

/* job: {P, media, textPngs:{id:{path,w,h}}, o:{W,H,fps,crf,preset,codec,audioOnly}, mode:'auto'|'normal'|'paralelo'|'copia', parallel, prio, out, tmp, ff, ffMajor}
   cb: {onProgress(t,total,info), register(proc), log(level,msg)} */
async function render(job, cb = {}) {
  const { P, media, textPngs, o, out, tmp, ff, ffMajor = 6, prio = 'normal' } = job;
  const log = cb.log || (() => {}), total = Math.max(0.1, P.clips.reduce((m, c) => Math.max(m, X.endOf(c)), 0));
  const t0 = Date.now();
  const META = job.meta ? ['-metadata', 'comment=' + job.meta, '-metadata', 'encoded_by=Flasheo'] : [];
  const withMeta = a => { const i = a.lastIndexOf(out); return i > 0 ? [...a.slice(0, i), ...META, ...a.slice(i)] : a; };
  const chk = b => { if (job.check) job.check(b.args, b.script); };   // el servidor revisa cada comando antes de ejecutarlo
  /* 1) corte sin recodificar */
  if (!o.audioOnly && !o.marca && (job.mode === 'copia' || job.mode === 'auto')) {   // la marca obliga a recodificar (no copia)
    const fc = X.canFastCopy(P, media);
    if (!fc.ok) { job.why = fc.reason; log('info', 'Sin corte directo: ' + fc.reason); }
    if (fc.ok) {
      log('info', `Vía rápida: corte sin recodificar (${fc.clips.length} tramos)`);
      const list = [];
      let done = 0;
      for (let i = 0; i < fc.clips.length; i++) {
        const c = fc.clips[i], seg = path.join(tmp, `seg_${i}.mp4`);
        if (job.check) job.check(['-i', c.path], null);
        const r = await runFF(ff, [...prog, '-ss', String(c.inp), '-protocol_whitelist', 'file,pipe', '-i', c.path, '-t', String(c.dur), '-map', '0:v:0', '-map', '0:a?', '-c', 'copy', '-avoid_negative_ts', 'make_zero', seg], { prio, register: cb.register, onProgress: t => cb.onProgress && cb.onProgress(done + Math.min(t, c.dur), total, { via: 'copia' }) });
        if (r.code !== 0 || r.canceled) return { ...r, code: r.code || 255, via: 'copia' };
        done += c.dur; list.push(`file '${seg.replace(/'/g, "'\\''")}'`);
      }
      const lf = path.join(tmp, 'lista.txt'); fs.writeFileSync(lf, list.join('\n'));
      const r = await runFF(ff, [...prog, '-f', 'concat', '-safe', '0', '-protocol_whitelist', 'file,pipe', '-i', lf, '-c', 'copy', '-movflags', '+faststart', ...META, out], { prio, register: cb.register });
      return { ...r, via: 'copia', secs: (Date.now() - t0) / 1000 };
    }
    if (job.mode === 'copia') return { code: -1, tail: 'No se puede cortar sin recodificar: ' + fc.reason, via: 'copia' };
    log('info', 'Corte sin recodificar no aplica: ' + fc.reason);
  }
  /* 2) render en paralelo por tramos (video) + audio aparte */
  const N = o.audioOnly ? 1 : Math.max(1, Math.min(job.parallel || 1, 16));
  const pts = N > 1 ? X.splitPoints(P, N, o.fps) : [];
  if (pts.length) {
    const edges = [0, ...pts, total], parts = edges.length - 1, threads = Math.max(1, Math.floor(os.cpus().length / parts));
    log('info', `Render en paralelo: ${parts} tramos (${edges.map(x => x.toFixed(1)).join(' | ')} s), ${threads} hilos por tramo`);
    const pr = new Array(parts).fill(0), report = () => cb.onProgress && cb.onProgress(pr.reduce((a, b) => a + b, 0), total, { via: 'paralelo', parts });
    const jobs = [];
    for (let i = 0; i < parts; i++) {
      const sub = X.sliceProject(P, edges[i], edges[i + 1]);
      const sp = path.join(tmp, `filtro_${i}.txt`), cf = path.join(tmp, `parte_${i}.mp4`);
      const wantWM = o.marca && (o.marca.modo === 'siempre' || i === 0);   // marca breve: solo el primer tramo (tiempo global 0–1.5 s)
      const b = X.build(sub, media, { ...o, marca: wantWM ? o.marca : undefined, noAudio: true, threads, out: cf, scriptPath: '@S@' }, textPngs); chk(b);
      fs.writeFileSync(sp, b.script);
      jobs.push(runFF(ff, LOCAL(fixScript(b.args.map(a => a === '@S@' ? '@S@' : a), sp, ffMajor)).map(a => a === '@S@' ? sp : a), { prio, register: cb.register, onProgress: t => { pr[i] = Math.min(t, edges[i + 1] - edges[i]); report(); } }).then(r => ({ ...r, cf })));
    }
    const ap = path.join(tmp, 'audio.m4a'), asp = path.join(tmp, 'filtro_audio.txt');
    const ab = X.build(P, media, { ...o, audioOnly: true, audioCodec: 'aac', out: ap, scriptPath: '@S@' }, textPngs); chk(ab); fs.writeFileSync(asp, ab.script);
    jobs.push(runFF(ff, LOCAL(fixScript(ab.args, asp, ffMajor)), { prio, register: cb.register }));
    const rs = await Promise.all(jobs);
    if (rs.some(r => r.canceled)) return { code: 255, canceled: true, via: 'paralelo' };
    const bad = rs.find(r => r.code !== 0); if (bad) return { ...bad, via: 'paralelo' };
    const lf = path.join(tmp, 'lista.txt'); fs.writeFileSync(lf, rs.slice(0, parts).map(r => `file '${r.cf.replace(/'/g, "'\\''")}'`).join('\n'));
    const r = await runFF(ff, [...prog, '-f', 'concat', '-safe', '0', '-protocol_whitelist', 'file,pipe', '-i', lf, '-protocol_whitelist', 'file,pipe', '-i', ap, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', '-t', String(total), ...META, out], { prio, register: cb.register });
    return { ...r, via: 'paralelo', parts, secs: (Date.now() - t0) / 1000 };
  }
  if (N > 1) log('info', 'Sin puntos seguros para dividir (animaciones o duración corta): render normal');
  /* 3) render normal */
  const sp = path.join(tmp, 'filtro.txt');
  const b = X.build(P, media, { ...o, threads: 0, out, scriptPath: '@S@' }, textPngs); chk(b); fs.writeFileSync(sp, b.script);
  const r = await runFF(ff, withMeta(LOCAL(fixScript(b.args, sp, ffMajor))), { prio, register: cb.register, onProgress: t => cb.onProgress && cb.onProgress(t, total, { via: 'normal' }) });
  return { ...r, via: 'normal', secs: (Date.now() - t0) / 1000 };
}
module.exports = { render, runFF, PRIO };
