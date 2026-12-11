#!/usr/bin/env node
/*! Flasheo — prueba de exportación de punta a punta (GPL-3.0 · © 2026 Grld).
 *  Crea medios de prueba con FFmpeg, arma proyectos con el mismo modelo del editor y los
 *  exporta con render.js por las tres vías (copia, paralelo, normal). Comprueba con ffprobe
 *  que cada MP4 exista, dure lo esperado y tenga video y audio; y que la vía elegida sea la
 *  esperada. Sin dependencias de npm.
 *  Uso: node ci/prueba-export.js            (usa ffmpeg/ffprobe del PATH)
 *       FLASHEO_FFMPEG=/ruta/ffmpeg node ci/prueba-export.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { render } = require('../render.js');

const FF = process.env.FLASHEO_FFMPEG || 'ffmpeg';
const FP = process.env.FLASHEO_FFPROBE || FF.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'flasheo-prueba-'));
const major = +((spawnSync(FF, ['-version'], { encoding: 'utf8' }).stdout || '').match(/version n?(\d+)/) || [0, 6])[1];

let fallos = 0, total = 0;
const ok = (cond, msg) => { total++; if (cond) console.log('  ok   ' + msg); else { fallos++; console.log('  FALLA ' + msg); } };

function ff(args) {
  const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg falló: ' + r.stderr);
}
function probe(file) {
  const r = spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  const j = JSON.parse(r.stdout);
  return { dur: +j.format.duration, v: j.streams.find(s => s.codec_type === 'video'), a: j.streams.find(s => s.codec_type === 'audio') };
}

/* Medios de prueba: 30 s de video 1280x720 30 cps con tono, una imagen y un audio suelto. */
const vid = path.join(TMP, 'clip.mp4'), img = path.join(TMP, 'foto.png'), aud = path.join(TMP, 'musica.m4a');
ff(['-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=30:d=30', '-f', 'lavfi', '-i', 'sine=f=440:d=30', '-c:v', 'libx264', '-g', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', vid]);
ff(['-f', 'lavfi', '-i', 'smptebars=s=640x480', '-frames:v', '1', img]);
ff(['-f', 'lavfi', '-i', 'sine=f=220:d=8', '-c:a', 'aac', aud]);
const media = {
  v1: { path: vid, kind: 'video', codec: 'h264', w: 1280, h: 720, duration: 30, hasAudio: true, fps: 30 },
  i1: { path: img, kind: 'image', w: 640, h: 480 },
  a1: { path: aud, kind: 'audio', duration: 8, hasAudio: true },
};
const base = { in: 0, speed: 1, volume: 1, opacity: 1, x: 0, y: 0, scale: 1, rot: 0, fit: 'contain', f: {} };
const pistas = () => [{ id: 'tv', kind: 'video', main: true, name: 'Video' }, { id: 'ta', kind: 'audio', name: 'Audio' }];

const casos = [
  {
    nombre: 'solo cortes (vía copia)', mode: 'auto', parallel: 1, espera: 'copia', dur: 5,
    P: { name: 'copia', ratio: '16:9', bg: '#000000', fps: 30, tracks: pistas(), clips: [
      { ...base, id: 'c1', trackId: 'tv', kind: 'video', mediaId: 'v1', start: 0, in: 0, out: 3 },
      { ...base, id: 'c2', trackId: 'tv', kind: 'video', mediaId: 'v1', start: 3, in: 4, out: 6 },
    ] },
  },
  {
    nombre: 'filtros + velocidad + imagen + música (vía paralelo)', mode: 'auto', parallel: 3, espera: 'paralelo', dur: 27,
    P: { name: 'paralelo', ratio: '16:9', bg: '#101010', fps: 30, tracks: pistas(), clips: [
      { ...base, id: 'c1', trackId: 'tv', kind: 'video', mediaId: 'v1', start: 0, in: 0, out: 12, f: { sat: 1.2 } },
      { ...base, id: 'c2', trackId: 'tv', kind: 'video', mediaId: 'v1', start: 12, in: 6, out: 30, speed: 2 },
      { ...base, id: 'c3', trackId: 'tv', kind: 'image', mediaId: 'i1', start: 21, in: 0, out: 6, fit: 'cover' },
      { ...base, id: 'c4', trackId: 'ta', kind: 'audio', mediaId: 'a1', start: 0, in: 0, out: 8, volume: 0.5 },
    ] },
  },
  {
    nombre: 'animaciones, rotación y vertical 9:16 (vía normal)', mode: 'normal', parallel: 1, espera: 'normal', dur: 4, W: 720, H: 1280,
    P: { name: 'normal', ratio: '9:16', bg: '#202040', bgMode: 'blur', fps: 30, tracks: pistas(), clips: [
      { ...base, id: 'c1', trackId: 'tv', kind: 'video', mediaId: 'v1', start: 0, in: 1, out: 5, rot: 5, scale: 0.9, animIn: 'zoomIn', animInDur: 0.6, animOut: 'fade', animOutDur: 0.5 },
    ] },
  },
];

(async () => {
  console.log(`Prueba de exportación de Flasheo (FFmpeg ${major}) en ${TMP}`);
  for (const [i, c] of casos.entries()) {
    console.log(`\n${i + 1}. ${c.nombre}`);
    const out = path.join(TMP, `salida_${i}.mp4`), tmp = path.join(TMP, `tmp_${i}`); fs.mkdirSync(tmp);
    const W = c.W || 1280, H = c.H || 720;
    const job = { P: c.P, media, textPngs: {}, o: { W, H, fps: 30, crf: 28, preset: 'ultrafast', codec: 'h264' },
      mode: c.mode, parallel: c.parallel, out, tmp, ff: FF, ffMajor: major, meta: 'Prueba Flasheo' };
    let r;
    try { r = await render(job, {}); } catch (e) { r = { code: -1, tail: String(e && e.stack || e) }; }
    ok(r.code === 0, `FFmpeg terminó bien (código ${r.code})` + (r.code !== 0 ? '\n' + String(r.tail).slice(-1500) : ''));
    ok(r.via === c.espera, `vía usada: ${r.via} (esperada: ${c.espera})`);
    const p = fs.existsSync(out) ? probe(out) : null;
    ok(!!p, 'el MP4 existe y ffprobe lo lee');
    if (!p) continue;
    ok(Math.abs(p.dur - c.dur) <= 0.35, `duración ${p.dur.toFixed(2)} s (esperada ${c.dur} s)`);
    ok(!!p.v && p.v.width === W && p.v.height === H || (c.espera === 'copia' && !!p.v), `video ${p.v ? p.v.width + 'x' + p.v.height : 'ausente'}`);
    ok(!!p.a, 'tiene audio');
  }
  console.log(`\n${total - fallos}/${total} comprobaciones bien.`);
  if (!process.env.FLASHEO_CONSERVAR) fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(fallos ? 1 : 0);
})();
