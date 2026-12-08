/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
/* Flasheo — traductor de proyecto a FFmpeg.
   Entrada: proyecto P (mismo modelo que el editor), mapa de medios {id: {path, kind, w, h, duration, hasAudio}},
   opciones {W,H,fps,crf,preset,codec,audioOnly,out} y textPngs {clipId: {path,w,h}} (textos ya dibujados por el editor).
   Salida: {args, script, duration, warnings}. El script va a un archivo y se pasa con -filter_complex_script.
   Funciona igual en el navegador (Electron) y en Node (pruebas). */
(function (root) {
  'use strict';
  const len = c => Math.max(0.01, (c.out - c.in) / (c.speed || 1));
  const endOf = c => c.start + len(c);
  const n = v => (Math.round(v * 1e5) / 1e5).toString();           // número corto y seguro
  const ev = v => Math.max(2, Math.round(v / 2) * 2);                // par >= 2
  const hex = c => '0x' + String(c || '#000000').replace('#', '').slice(0, 6).padEnd(6, '0');
  const easeOut = p => `(1-pow(1-${p},3))`;
  const clamp01 = e => `clip(${e},0,1)`;

  function atempoChain(s) {
    const parts = []; let x = s;
    while (x > 2.0001) { parts.push('atempo=2'); x /= 2; }
    while (x < 0.4999) { parts.push('atempo=0.5'); x /= 0.5; }
    if (Math.abs(x - 1) > 1e-4) parts.push(`atempo=${n(x)}`);
    return parts;
  }

  /* expresiones de animación (mismo comportamiento que anim() en el editor). tl = tiempo local del clip */
  function animExprs(c, L, tl) {
    const dx = [], dy = [], sc = []; let fadeIn = 0, fadeOut = 0;
    const add = (type, pExpr, out, D) => {
      const e = easeOut(pExpr), sg = out ? -1 : 1;
      switch (type) {
        case 'fade': if (out) fadeOut = D; else fadeIn = D; break;
        case 'left': dx.push(`${sg}*(1-${e})`); out ? (fadeOut = D / 3) : (fadeIn = D / 3); break;
        case 'right': dx.push(`${-sg}*(1-${e})`); out ? (fadeOut = D / 3) : (fadeIn = D / 3); break;
        case 'up': dy.push(`${sg}*0.3*(1-${e})`); out ? (fadeOut = D) : (fadeIn = D); break;
        case 'down': dy.push(`${-sg}*0.3*(1-${e})`); out ? (fadeOut = D) : (fadeIn = D); break;
        case 'zoomIn': sc.push(out ? `(1+0.5*(1-${e}))` : `(0.5+0.5*${e})`); out ? (fadeOut = D) : (fadeIn = D); break;
        case 'zoomOut': sc.push(out ? `(0.5+0.5*${e})` : `(1.5-0.5*${e})`); out ? (fadeOut = D) : (fadeIn = D); break;
        case 'pop': sc.push(`if(lt(${pExpr},1),0.6+0.4*${e}+sin(${pExpr}*PI)*0.15,1)`); out ? (fadeOut = D / 2.5) : (fadeIn = D / 2.5); break;
      }
    };
    if (c.animIn && c.animIn !== 'none' && c.animIn !== 'type' && c.animInDur > 0) add(c.animIn, clamp01(`(${tl})/${n(c.animInDur)}`), false, Math.min(c.animInDur, L));
    if (c.animOut && c.animOut !== 'none' && c.animOutDur > 0) add(c.animOut, clamp01(`(${n(L)}-(${tl}))/${n(c.animOutDur)}`), true, Math.min(c.animOutDur, L));
    return { dx: dx.join('+') || '0', dy: dy.join('+') || '0', sc: sc.length ? sc.join('*') : null, fadeIn, fadeOut };
  }

  function colorFilters(f, base) {
    const out = []; if (!f) return out;
    if (f.vdenoise) out.push(`hqdn3d=luma_spatial=${n(Math.min(12, f.vdenoise * 10))}:chroma_spatial=${n(Math.min(10, f.vdenoise * 8))}:luma_tmp=${n(f.vdenoise * 6)}`);   // reducir ruido de video
    if (f.bright !== undefined && Math.abs(f.bright - 1) > 1e-3) out.push(`colorchannelmixer=rr=${n(f.bright)}:gg=${n(f.bright)}:bb=${n(f.bright)}`);
    const sat = (f.sat ?? 1) * (1 - (f.gray || 0));
    if (Math.abs((f.contrast ?? 1) - 1) > 1e-3 || Math.abs(sat - 1) > 1e-3) out.push(`eq=contrast=${n(f.contrast ?? 1)}:saturation=${n(Math.max(0, Math.min(3, sat)))}`);
    if (f.hue) out.push(`hue=h=${n(f.hue)}`);
    if (f.sepia) {
      const a = f.sepia, b = 1 - a;
      out.push(`colorchannelmixer=rr=${n(.393 + .607 * b)}:rg=${n(.769 - .769 * b)}:rb=${n(.189 - .189 * b)}:gr=${n(.349 - .349 * b)}:gg=${n(.686 + .314 * b)}:gb=${n(.168 - .168 * b)}:br=${n(.272 - .272 * b)}:bg=${n(.534 - .534 * b)}:bb=${n(.131 + .869 * b)}`);
    }
    if (f.smooth) out.push(`smartblur=lr=${n(1 + f.smooth * 2)}:ls=${n(Math.min(1, f.smooth))}:lt=${Math.round(20 + f.smooth * 20)}`);   // suavizar piel/rostro (conserva bordes)
    if (f.blur) out.push(`gblur=sigma=${n(Math.max(0.1, f.blur * base / 1080))}`);
    if (f.sharp) out.push(`unsharp=5:5:${n(Math.min(2.5, f.sharp * 1.8))}:5:5:0`);   // nitidez / mejorar calidad
    if (f.vig) out.push(`vignette=a=${n(Math.PI / 5 * (0.6 + f.vig * 1.6))}`);
    return out;
  }

  function build(P, media, o, textPngs) {
    const W = o.W, H = o.H, fps = o.fps || 30, warnings = [];
    const tracksVisual = P.tracks.slice().reverse().filter(t => t.kind !== 'audio' && !t.hidden);
    const dur = Math.max(0.1, P._dur || P.clips.reduce((m, c) => Math.max(m, endOf(c)), 0));   // _dur: duración exacta de un tramo
    const args = ['-hide_banner', '-y', '-progress', 'pipe:1', '-nostats'];
    const lines = []; let inputs = 0;
    const addInput = a => { args.push(...a); return inputs++; };
    const trackOf = id => P.tracks.find(t => t.id === id);
    const base = Math.min(W, H);

    /* 0: fondo */
    const bgIdx = addInput(['-f', 'lavfi', '-t', n(dur), '-i', `color=c=${hex(P.bg)}:s=${W}x${H}:r=${fps}`]);
    let cur = `[${bgIdx}:v]`; let vn = 0;
    const srcIdx = {};                   // clip.id -> índice de entrada (video reutiliza su audio)

    /* capa de fondo desenfocado: bajo cada clip de la pista visual más baja con medios */
    const lowest = tracksVisual.find(t => P.clips.some(c => c.trackId === t.id && (c.kind === 'video' || c.kind === 'image') && media[c.mediaId]));

    const visualInput = c => {
      const m = media[c.mediaId], L = len(c);
      if (c.kind === 'video') return addInput(['-ss', n(c.in), '-t', n(c.out - c.in), '-i', m.path]);
      return addInput(['-loop', '1', '-framerate', '2', '-t', n(L + 1), '-i', m.path]);   // imagen fija: 2 cps, se duplica después (mucho más rápido)
    };

    if (!o.audioOnly) for (const tr of tracksVisual) {
      const clips = P.clips.filter(c => c.trackId === tr.id).sort((a, b) => a.start - b.start);
      for (const c of clips) {
        const L = len(c), s = c.start, e = s + L;
        let k, sw, sh, isText = c.kind === 'text';
        if (isText) {
          const tp = textPngs && textPngs[c.id]; if (!tp) { warnings.push(`Texto sin imagen: ${c.id}`); continue; }
          k = addInput(['-loop', '1', '-framerate', '2', '-t', n(L + 1), '-i', tp.path]); sw = tp.w; sh = tp.h;
        } else {
          const m = media[c.mediaId]; if (!m) { warnings.push(`Falta el medio "${c.mediaName || c.mediaId}": se omite`); continue; }
          if (c.kind === 'video' && !m.w) { srcIdx[c.id] = visualInput(c); continue; }   // video sin imagen: solo audio
          k = visualInput(c); srcIdx[c.id] = k; sw = m.w || W; sh = m.h || H;
        }
        const fitK = isText ? 1 : (c.fit === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh)) * (c.scale || 1);
        const dw = isText ? sw : ev(sw * fitK), dh = isText ? sh : ev(sh * fitK);
        const tl = 't';                                   // dentro de la cadena del clip t empieza en 0
        const A = animExprs(c, L, tl);
        const ch = [];
        ch.push(c.kind === 'video' ? `setpts=(PTS-STARTPTS)/${n(c.speed || 1)}` : 'setpts=PTS-STARTPTS');
        if (c.kind === 'video') ch.push(`fps=${fps}`);
        if (!isText) ch.push(`scale=${dw}:${dh}:flags=bicubic`);
        if (c.flip) ch.push('hflip');
        if (!isText) ch.push(...colorFilters(c.f, base));
        ch.push('format=rgba');
        if (c.kind !== 'video') ch.push(`fps=${fps}`, `trim=duration=${n(L)}`);   // duplica cuadros ya procesados
        if (isText && c.animIn === 'type' && c.animInDur > 0) ch.push(`geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lt(X,W*clip(T/${n(c.animInDur)},0,1)),alpha(X,Y),0)'`);
        if (A.sc) ch.push(`scale=w='max(2,trunc(${dw}*(${A.sc})/2)*2)':h='max(2,trunc(${dh}*(${A.sc})/2)*2)':eval=frame`);
        if ((c.opacity ?? 1) < 0.999) ch.push(`colorchannelmixer=aa=${n(Math.max(0, c.opacity))}`);
        if (c.rot) { const r = c.rot * Math.PI / 180; ch.push(`rotate=a=${n(r)}:ow='rotw(${n(r)})':oh='roth(${n(r)})':c=none`); }
        if (A.fadeIn > 0) ch.push(`fade=t=in:st=0:d=${n(A.fadeIn)}:alpha=1`);
        if (A.fadeOut > 0) ch.push(`fade=t=out:st=${n(Math.max(0, L - A.fadeOut))}:d=${n(A.fadeOut)}:alpha=1`);
        ch.push(`setpts=PTS+round(${n(s)}/TB)`);   // redondeo al cuadro exacto (evita perder un cuadro en uniones)
        const cl = `c${vn}`;
        lines.push(`[${k}:v]${ch.join(',')}[${cl}]`);

        let srcLabel = `[${cl}]`;
        if (P.bgMode === 'blur' && lowest && tr === lowest && !isText) {
          const bl = `b${vn}`, ck = Math.max(W / sw, H / sh) * 1.12;
          lines.push(`[${cl}]split[${cl}a][${cl}b]`);
          lines.push(`[${cl}b]scale=${ev(sw * ck)}:${ev(sh * ck)},crop=${W}:${H},gblur=sigma=${n(base * 0.035)},colorchannelmixer=rr=.7:gg=.7:bb=.7[${bl}]`);
          lines.push(`${cur}[${bl}]overlay=x=0:y=0:eof_action=pass:enable='between(t,${n(s)},${n(e)})'[v${vn}x]`);
          cur = `[v${vn}x]`; srcLabel = `[${cl}a]`;
        }
        const G = animExprs(c, L, `(t-${n(s)})`);   // mismas animaciones en tiempo de línea de tiempo (para overlay)
        const X = `W/2+${n(c.x || 0)}*W+(${G.dx})*W-w/2`;
        const Y = `H/2+${n(c.y || 0)}*H+(${G.dy})*H-h/2`;
        lines.push(`${cur}${srcLabel}overlay=x='${X}':y='${Y}':eval=frame:eof_action=pass:enable='between(t,${n(s)},${n(e)})'[v${vn}]`);
        cur = `[v${vn}]`; vn++;
      }
    }
    if (!o.audioOnly) {
      if (o.marca && o.marca.path) {   // marca "⚡ Flasheo" (chiquita, esquina inferior derecha)
        const wi = addInput(['-loop', '1', '-framerate', '2', '-t', n(dur + 1), '-i', o.marca.path]);
        const mg = Math.round(base * 0.025), ww = Math.max(2, Math.round(W * 0.16 / 2) * 2);
        const en = o.marca.modo === 'siempre' ? '' : `:enable='between(t,0,${n(o.marca.dur || 1.5)})'`;
        lines.push(`[${wi}:v]scale=${ww}:-1:flags=bicubic,format=rgba,fps=${fps},trim=duration=${n(dur)},setpts=PTS-STARTPTS[wm]`);
        lines.push(`${cur}[wm]overlay=x=W-w-${mg}:y=H-h-${mg}:eof_action=pass${en}[vwm]`);
        cur = `[vwm]`;
      }
      lines.push(`${cur}format=yuv420p[vout]`);
    }

    /* audio */
    const aLabels = []; let an = 0;
    if (!o.noAudio) {
    for (const c of P.clips) {
      if (c.kind !== 'video' && c.kind !== 'audio') continue;
      const tr = trackOf(c.trackId), m = media[c.mediaId];
      if (!m || !m.hasAudio || (tr && tr.muted) || !(c.volume > 0)) continue;
      const L = len(c);
      let k = c.kind === 'video' && srcIdx[c.id] !== undefined ? srcIdx[c.id] : addInput(['-ss', n(c.in), '-t', n(c.out - c.in), '-i', m.path]);
      const ch = ['asetpts=PTS-STARTPTS', ...atempoChain(c.speed || 1)];
      if (c.aDeclip) ch.push('adeclip');   // quitar saturación / recortes del audio
      if (c.aDenoise > 0) ch.push(`afftdn=nr=${n(Math.min(40, c.aDenoise * 30))}:nf=${Math.round(-20 - c.aDenoise * 20)}:tn=1`);   // reducir ruido de fondo
      ch.push(`volume=${n(c.volume)}`);
      if (c.aDeclip || c.aDenoise > 0) ch.push('dynaudnorm=f=200:g=5');   // emparejar el volumen tras limpiar
      if (c.afIn > 0) ch.push(`afade=t=in:st=0:d=${n(Math.min(c.afIn, L))}`);
      if (c.afOut > 0) ch.push(`afade=t=out:st=${n(Math.max(0, L - c.afOut))}:d=${n(Math.min(c.afOut, L))}`);
      ch.push('aresample=48000', 'aformat=sample_fmts=fltp:channel_layouts=stereo');
      const ms = Math.round(c.start * 1000); if (ms > 0) ch.push(`adelay=${ms}:all=1`);
      lines.push(`[${k}:a]${ch.join(',')}[a${an}]`); aLabels.push(`[a${an}]`); an++;
    }
    if (aLabels.length) {
      lines.push(`${aLabels.join('')}${aLabels.length > 1 ? `amix=inputs=${aLabels.length}:normalize=0:duration=longest:dropout_transition=0,` : ''}apad,atrim=0:${n(dur)},aformat=sample_rates=48000:channel_layouts=stereo[aout]`);
    } else {
      const si = addInput(['-f', 'lavfi', '-t', n(dur), '-i', 'anullsrc=r=48000:cl=stereo']);
      lines.push(`[${si}:a]anull[aout]`);
    }
    }

    const script = lines.join(';\n');
    args.push('-filter_complex_script', o.scriptPath || 'filtro.txt');
    if (o.threads) args.push('-filter_threads', String(o.threads), '-threads', String(o.threads));
    if (o.audioOnly) {
      args.push('-map', '[aout]', ...(o.audioCodec === 'aac' ? ['-c:a', 'aac', '-b:a', '192k'] : ['-c:a', 'libmp3lame', '-b:a', '256k']), '-t', n(dur), o.out);
    } else if (o.noAudio) {
      args.push('-map', '[vout]', '-r', String(fps), '-frames:v', String(Math.round(dur * fps)));   // tramo: cuadros exactos para que la unión no sume ni pierda cuadros
      if (o.venc) args.push(...o.venc);
      else if (o.codec === 'h265') args.push('-c:v', 'libx265', '-tag:v', 'hvc1', '-crf', String((o.crf || 21) + 3), '-preset', o.preset || 'fast');
      else args.push('-c:v', 'libx264', '-crf', String(o.crf || 21), '-preset', o.preset || 'veryfast', '-profile:v', 'high');
      args.push('-pix_fmt', 'yuv420p', '-an', o.out);
    } else {
      args.push('-map', '[vout]', '-map', '[aout]', '-r', String(fps), '-t', n(dur));
      if (o.venc) args.push(...o.venc);
      else if (o.codec === 'h265') args.push('-c:v', 'libx265', '-tag:v', 'hvc1', '-crf', String((o.crf || 21) + 3), '-preset', o.preset || 'fast');
      else args.push('-c:v', 'libx264', '-crf', String(o.crf || 21), '-preset', o.preset || 'veryfast', '-profile:v', 'high');
      args.push('-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', o.out);
    }
    return { args, script, duration: dur, warnings, inputs };
  }

  /* ---------- render en paralelo: cortar la línea de tiempo en tramos independientes ---------- */
  /* un punto x es seguro si ningún clip que lo cruza está en medio de su animación de entrada o salida */
  function safeAt(P, x) {
    for (const c of P.clips) {
      if (c.kind === 'audio') continue;
      const s = c.start, e = endOf(c); if (!(s < x && x < e)) continue;
      if (c.animIn && c.animIn !== 'none' && x - s < (c.animInDur || 0) + 0.05) return false;
      if (c.animOut && c.animOut !== 'none' && e - x < (c.animOutDur || 0) + 0.05) return false;
    }
    return true;
  }
  function splitPoints(P, N, fps) {
    const dur = P.clips.reduce((m, c) => Math.max(m, endOf(c)), 0); const pts = [];
    if (N < 2 || dur < 20) return pts;
    const step = dur / N, fr = 1 / (fps || 30);
    for (let k = 1; k < N; k++) {
      const target = k * step; let found = null;
      for (let d = 0; d <= step * 0.3 && found === null; d += 0.25) for (const cand of [target + d, target - d]) {
        const x = Math.round(cand / fr) * fr;
        if (x > (pts[pts.length - 1] || 0) + 5 && x < dur - 5 && safeAt(P, x)) { found = x; break; }
      }
      if (found !== null) pts.push(found);
    }
    return pts;
  }
  function sliceProject(P, a, b) {
    const clips = [];
    for (const c of P.clips) {
      if (c.kind === 'audio') continue;
      const s = c.start, e = endOf(c); if (e <= a || s >= b) continue;
      const ns = Math.max(s, a), ne = Math.min(e, b), k = JSON.parse(JSON.stringify(c));
      k.start = ns - a;
      if (c.kind === 'video') { k.in = c.in + (ns - s) * (c.speed || 1); k.out = c.in + (ne - s) * (c.speed || 1); }
      else { k.in = 0; k.out = ne - ns; }
      if (s < a) { k.animIn = 'none'; }
      if (e > b) { k.animOut = 'none'; }
      clips.push(k);
    }
    return { ...P, clips, _dur: b - a };
  }
  /* ---------- corte sin recodificar: solo si el proyecto es una secuencia de cortes "puros" ---------- */
  function canFastCopy(P, media) {
    const vis = P.tracks.filter(t => t.kind !== 'audio' && !t.hidden);
    const vc = P.clips.filter(c => vis.some(t => t.id === c.trackId)).sort((x, y) => x.start - y.start);
    if (!vc.length) return { ok: false, reason: 'no hay clips de video' };
    if (P.clips.some(c => c.kind === 'audio')) return { ok: false, reason: 'tiene pistas de audio aparte (música); requiere mezclar' };
    if (vc.some(c => c.kind !== 'video')) return { ok: false, reason: 'tiene textos o imágenes' };
    if (new Set(vc.map(c => c.trackId)).size > 1) return { ok: false, reason: 'usa más de una pista de video' };
    let t = 0, sig = null;
    for (const c of vc) {
      const m = media[c.mediaId]; if (!m) return { ok: false, reason: 'falta un medio' };
      if (Math.abs(c.start - t) > 0.05) return { ok: false, reason: 'hay huecos o superposiciones entre clips' };
      const f = c.f || {};
      const fx = (c.speed || 1) !== 1 || (c.opacity ?? 1) !== 1 || (c.scale || 1) !== 1 || c.x || c.y || c.rot || c.flip || (c.animIn && c.animIn !== 'none') || (c.animOut && c.animOut !== 'none') ||
        ['bright', 'contrast', 'sat'].some(k => f[k] !== undefined && f[k] !== 1) || ['hue', 'gray', 'sepia', 'blur', 'vig', 'vdenoise', 'sharp', 'smooth'].some(k => f[k]) || (c.volume ?? 1) !== 1 || c.afIn || c.afOut || c.aDenoise || c.aDeclip;
      if (fx) return { ok: false, reason: 'algún clip tiene efectos, velocidad, volumen o animación' };
      const sg = `${m.codec}|${m.w}x${m.h}`; if (sig && sig !== sg) return { ok: false, reason: 'los videos tienen distinto formato o tamaño' }; sig = sg;
      if (!/^(h264|hevc)$/.test(m.codec || '')) return { ok: false, reason: 'formato de video no apto para corte directo (' + (m.codec || '?') + ')' };
      t = endOf(c);
    }
    if (P.tracks.some(tr => tr.muted)) return { ok: false, reason: 'hay pistas silenciadas' };
    return { ok: true, clips: vc.map(c => ({ path: media[c.mediaId].path, inp: c.in, dur: c.out - c.in })) };
  }
  const api = { build, len, endOf, splitPoints, sliceProject, canFastCopy, safeAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MontajeExport = api;
})(typeof self !== 'undefined' ? self : this);
