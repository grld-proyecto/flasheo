/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
/* Flasheo — puente navegador ⇄ servidor local.
   Ofrece la misma interfaz que la app de Windows (window.montajeDesktop) pero por HTTP a 127.0.0.1.
   Los diálogos de archivos son propios: el navegador no da rutas, así que se navega por las carpetas permitidas del servidor. */
'use strict';
(() => {
  const call = async (name, body) => {
    const r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', 'x-montaje': '1' }, body: JSON.stringify(body || {}), credentials: 'same-origin', cache: 'no-store' });
    if (r.status === 401) throw new Error('Sesión vencida: abre Flasheo otra vez con su acceso directo');
    if (!r.ok) throw new Error('El servidor respondió ' + r.status);
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'error'); return j.v;
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mb = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : (n / 1e6).toFixed(1) + ' MB';

  /* ---------- ventana propia (encima de las del editor) ---------- */
  const st = document.createElement('style');
  st.textContent = `.lgov{z-index:60}.lgl{border:1px solid var(--ln);border-radius:10px;max-height:52vh;overflow:auto;background:var(--b0)}
  .lgl button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--ln);color:var(--ink);padding:9px 12px;font:inherit;cursor:pointer}
  .lgl button:hover{background:var(--b2)}.lgl button.on{background:color-mix(in srgb,var(--acc) 22%,transparent)}.lgl small{margin-left:auto;color:var(--dim)}
  .lgp{font-size:12px;color:var(--dim);word-break:break-all}.lgr{display:flex;gap:6px;flex-wrap:wrap}.lgr button{font-size:12px}.lgi{width:100%;padding:9px 10px;border-radius:8px;border:1px solid var(--ln);background:var(--b0);color:var(--ink);font:inherit}`;
  document.head.appendChild(st);
  function dialog(html, wire) {
    return new Promise(done => {
      const ov = document.createElement('div'); ov.className = 'ov lgov';
      ov.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" style="width:min(720px,100%)">${html}</div>`;
      document.body.appendChild(ov);
      const close = v => { ov.remove(); document.removeEventListener('keydown', key, true); done(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(null); } };
      document.addEventListener('keydown', key, true);
      ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-lg-x]')) close(null); });
      wire(ov.firstElementChild, close);
    });
  }
  const svg = (id, c) => `<svg class="i fi ${c || ''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const KIND = e => /^(mp3|wav|m4a|aac|ogg|oga|flac|opus|wma)$/.test(e) ? svg('faud', 'a') : /^(png|jpe?g|webp|gif|bmp|avif)$/.test(e) ? svg('fimg', 'im') : /^(montaje|json)$/.test(e) ? svg('fproj', 'p') : svg('fvid', 'v');
  let lastDir = null;
  /* navegador de carpetas del servidor. mode: 'media' (varios) | 'project' (uno) */
  function browse(mode) {
    return dialog(`<header><h2>${mode === 'media' ? 'Importar medios' : 'Buscar proyecto'}</h2><button class="tb ic" data-lg-x title="Cerrar" aria-label="Cerrar">${svg('x')}</button></header>
      <div class="bd"><div class="lgr" id="lgroots"></div><div class="lgp" id="lgpath"></div><div class="lgl" id="lglist"><p style="padding:12px">Cargando…</p></div>
      <p class="note" style="margin:0">${mode === 'media' ? 'Haz clic para marcar varios archivos. Doble clic en una carpeta para entrar. Los archivos no se copian: se usan desde donde están.' : 'Elige un archivo .montaje.'}</p></div>
      <footer><button class="btn" data-lg-x>Cancelar</button><button class="btn pri" id="lgok" disabled>${mode === 'media' ? 'Importar' : 'Abrir'}</button></footer>`, async (d, close) => {
      const picked = new Map();
      const ok = d.querySelector('#lgok');
      const upd = () => { ok.disabled = !picked.size; ok.textContent = mode === 'media' ? (picked.size ? `Importar ${picked.size}` : 'Importar') : 'Abrir'; };
      const go = async dir => {
        let r; try { r = await call('list', { dir }); } catch (e) { d.querySelector('#lglist').innerHTML = `<p style="padding:12px">${esc(e.message)}</p>`; return; }
        lastDir = r.dir; d.querySelector('#lgpath').textContent = r.dir;
        const items = r.items.filter(i => i.dir || (mode === 'media' ? !/^(montaje|json)$/.test(i.ext) : /^(montaje|json)$/.test(i.ext)));
        d.querySelector('#lglist').innerHTML = (r.up ? `<button data-dir="${esc(r.up)}" data-up="1">${svg('up')} <span>Subir un nivel</span></button>` : '') +
          (items.map(i => i.dir ? `<button data-dir="${esc(i.path)}">${svg('dir')} <span>${esc(i.name)}</span></button>` : `<button data-f="${esc(i.path)}" class="${picked.has(i.path) ? 'on' : ''}">${KIND(i.ext)} <span>${esc(i.name)}</span><small>${mb(i.size)}</small></button>`).join('') || '<p style="padding:12px">No hay archivos compatibles aquí.</p>');
      };
      const roots = await call('roots').catch(() => []);
      d.querySelector('#lgroots').innerHTML = roots.map(r => `<button class="btn" data-root="${esc(r.path)}">${svg(r.name === 'Mi carpeta personal' ? 'house' : 'drive')} ${esc(r.name)}</button>`).join('');
      d.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.root) return go(b.dataset.root);
        if (b.dataset.dir && (e.detail >= 2 || b.dataset.up)) return go(b.dataset.dir);
        if (b.dataset.dir) { b.classList.add('on'); setTimeout(() => go(b.dataset.dir), 120); return; }
        if (b.dataset.f) { const p = b.dataset.f; if (mode !== 'media') { picked.clear(); d.querySelectorAll('[data-f].on').forEach(x => x.classList.remove('on')); }
          if (picked.has(p)) { picked.delete(p); b.classList.remove('on'); } else { picked.set(p, b.querySelector('span').textContent); b.classList.add('on'); }
          if (mode !== 'media' && e.detail >= 2) return close([...picked.keys()]); upd(); return; }
        if (b === ok) close([...picked.keys()]);
      });
      go(lastDir || (roots[0] && roots[0].path));
    });
  }
  function askName(title, def) {
    return dialog(`<header><h2>${esc(title)}</h2><button class="tb ic" data-lg-x aria-label="Cerrar">${svg('x')}</button></header><div class="bd"><input class="lgi" id="lgn" maxlength="90" value="${esc(def || '')}"><p class="note" style="margin:0">Se guarda en tu carpeta de proyectos de Flasheo.</p></div>
      <footer><button class="btn" data-lg-x>Cancelar</button><button class="btn pri" id="lgok">Guardar</button></footer>`, (d, close) => {
      const i = d.querySelector('#lgn'); setTimeout(() => { i.focus(); i.select(); }, 30);
      const fin = () => { const v = i.value.trim(); if (v) close(v); };
      d.querySelector('#lgok').onclick = fin; i.onkeydown = e => { if (e.key === 'Enter') fin(); };
    });
  }
  async function pickProject() {
    const list = await call('projectList').catch(() => []);
    return dialog(`<header><h2>Abrir proyecto</h2><button class="tb ic" data-lg-x aria-label="Cerrar">${svg('x')}</button></header><div class="bd">
      <div class="lgl">${list.map(p => `<button data-p="${esc(p.path)}">${svg('fproj', 'p')} <span>${esc(p.name)}</span><small>${new Date(p.mtime).toLocaleString('es-PA')}</small></button>`).join('') || '<p style="padding:12px">Todavía no hay proyectos guardados.</p>'}</div></div>
      <footer><button class="btn" id="lgb">Buscar en otra carpeta…</button><button class="btn" data-lg-x>Cancelar</button></footer>`, (d, close) => {
      d.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) close(b.dataset.p); else if (b.id === 'lgb') { const r = await browse('project'); close(r && r[0] || null); } });
    });
  }

  /* ---------- progreso por eventos del servidor ---------- */
  let es = null; const subs = new Set(), subNotes = new Set();
  const ensureES = () => { if (es) return; es = new EventSource('/eventos'); es.addEventListener('progreso', e => { const d = JSON.parse(e.data); for (const f of subs) f({ t: d.t, speed: d.via === 'paralelo' ? `${d.parts} tramos a la vez` : d.via === 'copia' ? 'sin recodificar' : '', via: d.via }); }); es.addEventListener('subprog', e => { const d = JSON.parse(e.data); for (const f of subNotes) f({ pct: d.pct }); }); es.addEventListener('subnota', e => { const d = JSON.parse(e.data); for (const f of subNotes) f({ nota: d.m }); }); };

  let title = document.title;
  window.montajeDesktop = Object.freeze({
    ligero: true,
    info: () => call('info'),
    appendLog: lines => { call('log', { lines }).catch(() => {}); },
    openLogFolder: () => call('openLogs'),
    setTitle: t => { title = String(t).slice(0, 300); document.title = title; },
    setBusy: () => {},
    pathForFile: () => '',
    fileUrl: p => '/media?p=' + encodeURIComponent(p),
    exists: p => call('exists', { p }),
    probe: p => call('probe', { p }),
    thumb: (p, t) => call('thumb', { p, t }),
    wave: p => call('wave', { p }).catch(() => null),
    proxy: p => call('proxy', { p }),
    clearProxies: () => call('clearProxies'),
    autosaveWrite: json => call('autosaveWrite', { json }).catch(() => false),
    autosaveRead: () => call('autosaveRead').catch(() => null),
    projectSave: async o => {
      if (o.path && !o.saveAs) { try { return await call('projectSave', o); } catch (_) {} }
      const name = await askName(o.saveAs ? 'Guardar proyecto como' : 'Guardar proyecto', o.name || 'Mi proyecto'); if (!name) return null;
      return call('projectSave', { json: o.json, name, saveAs: true });
    },
    projectOpen: async p => { if (!p) p = await pickProject(); if (!p) return null; return call('projectOpen', { path: p }); },
    pickMedia: () => browse('media').then(r => r || []),
    /* arrastrar/pegar: copia el archivo a «Importados» con barra de progreso (XHR permite medir la subida) */
    upload: async (file, onp) => {
      const chk = await call('uploadCheck', { name: file.name, size: file.size });
      if (!chk.ok) throw new Error(chk.error);
      if (chk.path) { onp && onp(1); return chk.path; }
      return new Promise((ok, ko) => {
        const x = new XMLHttpRequest();
        x.open('POST', '/api/upload?name=' + encodeURIComponent(file.name) + '&size=' + file.size);
        x.setRequestHeader('x-montaje', '1'); x.setRequestHeader('content-type', 'application/octet-stream');
        x.upload.onprogress = e => onp && e.lengthComputable && onp(e.loaded / e.total);
        x.onload = () => { try { const j = JSON.parse(x.responseText); j.ok ? ok(j.v) : ko(new Error(j.error || 'error')); } catch (_) { ko(new Error('El servidor respondió ' + x.status)); } };
        x.onerror = () => ko(new Error('Se perdió la conexión con Flasheo'));
        x.send(file);
      });
    },
    exportTarget: o => call('exportTarget', o),
    exportRun: job => call('render', job).catch(e => ({ code: -1, error: e.message })),
    exportCancel: () => call('cancel'),
    onExportProgress: cb => { ensureES(); subs.add(cb); return () => subs.delete(cb); },
    showItem: p => call('show', { p }),
    openPath: p => call('open', { p }),
    desactivar: password => call('uninstall', { password }).catch(e => ({ ok: false, error: e.message })),
    subsInfo: () => call('subsInfo').catch(() => ({ instalado: false })),
    subsAuto: o => call('subsAuto', o).catch(e => ({ ok: false, error: e.message })),
    onSubProgress: cb => { ensureES(); subNotes.add(cb); return () => subNotes.delete(cb); }
  });
  document.addEventListener('dragover', e => e.preventDefault());

  /* ── Candado: contraseña + atado a la computadora ── */
  (async function gate() {
    let st; try { st = (await call('lockstate')).estado; } catch (_) { return; }
    if (st === 'open') return;   // ya activado en esta PC: abre sin pedir nada
    if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));
    const setup = st === 'setup', otra = st === 'otra_pc';
    const ov = document.createElement('div'); ov.id = 'gate';
    ov.innerHTML = `<div class="gate-card" role="dialog" aria-modal="true" aria-label="${setup ? 'Activar Flasheo' : otra ? 'Atado a otra computadora' : 'Flasheo'}">
      <div class="gate-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>
      <h1>Flasheo</h1>
      ${otra ? `<p class="gate-sub">Este Flasheo se activó en <b>otra computadora</b>. Por seguridad, no se puede abrir ni leer sus proyectos aquí. Ábrelo en la PC donde lo activaste.</p>
        <p class="gate-note">Si quieres usarlo en esta PC, haz una copia nueva del programa en una carpeta aparte y actívala con su propia contraseña.</p>
        <p class="gate-cr">© 2026 Grld · GNU GPL-3.0 · Flasheo es GRATIS: búscalo gratis</p></div>`
      : `<p class="gate-sub">Primera vez: crea una contraseña para activar Flasheo en esta computadora. Después abrirá solo aquí, sin volver a pedirla. Solo se pedirá para borrar o desactivar.</p>
      <form id="gate-f" autocomplete="off">
        <input type="password" id="gate-p" placeholder="Contraseña" aria-label="Contraseña" autocomplete="new-password" minlength="4" required>
        <input type="password" id="gate-p2" placeholder="Repite la contraseña" aria-label="Repite la contraseña" required>
        <label class="gate-show"><input type="checkbox" id="gate-sh"> Mostrar</label>
        <button type="submit" class="gate-btn" id="gate-ok">Activar en esta PC</button>
        <p class="gate-err" id="gate-e" role="alert"></p>
      </form>
      <p class="gate-note">Guárdala bien: hace falta para desactivar o borrar, y si reinstalas Windows o cambias de PC los proyectos cifrados no se podrán recuperar. Exporta a MP4 lo importante.</p>
      <p class="gate-cr">© 2026 Grld · GNU GPL-3.0 · Flasheo es GRATIS: búscalo gratis</p></div>`}`;
    const css = document.createElement('style');
    css.textContent = `#gate{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:var(--b0,#0F172A);padding:20px;overflow:auto}
    #gate .gate-card{width:min(400px,100%);background:var(--b2,#192134);border:1px solid var(--ln,#253049);border-radius:16px;padding:30px 26px;text-align:center;box-shadow:0 20px 50px #0007;font-family:Inter,system-ui,sans-serif}
    #gate .gate-lock{width:52px;height:52px;margin:0 auto 14px;display:grid;place-items:center;border-radius:14px;background:color-mix(in srgb,var(--acc,#EC4899) 18%,transparent)}
    #gate .gate-lock svg{width:26px;height:26px;fill:none;stroke:var(--acc,#EC4899);stroke-width:2;stroke-linecap:round}
    #gate h1{margin:0 0 6px;font-size:21px;color:var(--ink,#F8FAFC);letter-spacing:-.01em}
    #gate .gate-sub{margin:0 0 20px;font-size:13.5px;line-height:1.5;color:var(--dim,#94A3B8)}
    #gate input[type=password]{width:100%;box-sizing:border-box;padding:12px 14px;margin-bottom:10px;border-radius:9px;border:1px solid var(--ln,#253049);background:var(--b0,#0F172A);color:var(--ink,#F8FAFC);font-size:15px}
    #gate input[type=password]:focus{outline:none;border-color:var(--acc,#EC4899);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc,#EC4899) 22%,transparent)}
    #gate .gate-show{display:flex;align-items:center;gap:7px;justify-content:flex-start;font-size:12.5px;color:var(--dim,#94A3B8);margin-bottom:16px;cursor:pointer}
    #gate .gate-btn{width:100%;padding:12px;border-radius:9px;border:0;background:var(--cta,#2563EB);color:#fff;font-size:15px;font-weight:600;cursor:pointer;transition:opacity .15s}
    #gate .gate-btn:hover{opacity:.9}#gate .gate-btn:disabled{opacity:.6;cursor:wait}
    #gate .gate-err{min-height:16px;margin:10px 0 0;font-size:13px;color:#F87171}
    #gate .gate-note{margin:16px 0 0;font-size:12px;line-height:1.5;color:var(--dim,#94A3B8)}
    #gate .gate-cr{margin:14px 0 0;font-size:10.5px;color:color-mix(in srgb,var(--dim,#94A3B8) 70%,transparent)}`;
    document.head.appendChild(css); document.body.appendChild(ov);
    if (otra) return;
    const f = ov.querySelector('#gate-f'), p = ov.querySelector('#gate-p'), p2 = ov.querySelector('#gate-p2'), e = ov.querySelector('#gate-e'), ok = ov.querySelector('#gate-ok');
    ov.querySelector('#gate-sh').addEventListener('change', ev => { const t = ev.target.checked ? 'text' : 'password'; p.type = t; if (p2) p2.type = t; });
    setTimeout(() => p.focus(), 50);
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); e.textContent = '';
      if (p.value.length < 4) { e.textContent = 'La contraseña debe tener al menos 4 caracteres'; return; }
      if (p.value !== p2.value) { e.textContent = 'Las dos contraseñas no coinciden'; return; }
      ok.disabled = true; ok.textContent = 'Activando…';
      try {
        const r = await call('setup', { password: p.value });
        if (r && r.ok === false) { e.textContent = r.error || 'No se pudo activar'; ok.disabled = false; ok.textContent = 'Activar en esta PC'; return; }
        location.reload();
      } catch (err) { e.textContent = err.message; ok.disabled = false; ok.textContent = 'Activar en esta PC'; }
    });
  })();
})();
