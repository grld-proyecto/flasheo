/* Flasheo — pantalla de carga con broma de "susto".
   Se carga ANTES que todo (candado, editor). No usa audio ni imágenes externas.
   Controles del usuario:
     - localStorage "montaje.splash.off" === "1"   → no mostrar nunca
     - localStorage "montaje.splash.susto" === "0"  → mostrar solo el logo, sin susto
   Se salta con clic o cualquier tecla. Se muestra una sola vez por apertura
   (sessionStorage), no en la recarga interna tras activar la contraseña.
   © 2026 Grld */
(function () {
  'use strict';
  try {
    // No molestar en las pruebas automáticas ni a quien lo apagó.
    if (navigator.webdriver && !window.__splForce) return;
    if (localStorage.getItem('montaje.splash.off') === '1') return;
    // Una sola vez por apertura del programa (sobrevive a location.reload).
    if (sessionStorage.getItem('montaje.splash.vista') === '1') return;
    sessionStorage.setItem('montaje.splash.vista', '1');
  } catch (_) { /* si localStorage falla, igual mostramos */ }

  var run = function () {
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    var conSusto = true;
    try { conSusto = localStorage.getItem('montaje.splash.susto') !== '0'; } catch (_) {}
    if (reduce) conSusto = false; // sin sacudidas para quien pide menos movimiento

    var V = {
      b0: 'var(--b0,#0F172A)', acc: 'var(--acc,#EC4899)', cta: 'var(--cta,#2563EB)',
      ink: 'var(--ink,#F8FAFC)', dim: 'var(--dim,#94A3B8)'
    };
    var FF = 'Inter,system-ui,-apple-system,sans-serif';

    var ov = document.createElement('div');
    ov.id = 'splash';
    ov.setAttribute('role', 'presentation');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100001;display:grid;place-items:center;' +
      'background:' + V.b0 + ';font-family:' + FF + ';cursor:pointer;transition:opacity .45s ease;overflow:hidden';

    ov.innerHTML =
      '<div id="sp-wrap" style="text-align:center;padding:24px;max-width:460px;width:100%">' +
        '<div id="sp-logo" style="width:92px;height:92px;margin:0 auto 18px;border-radius:22px;' +
          'display:grid;place-items:center;background:color-mix(in srgb,' + V.acc + ' 16%,transparent);' +
          'box-shadow:0 18px 50px #0007">' +
          '<img src="icon.png" alt="" width="60" height="60" style="display:block;border-radius:14px">' +
        '</div>' +
        '<h1 style="margin:0;font-size:24px;letter-spacing:-.02em;color:' + V.ink + '">Flasheo</h1>' +
        '<p id="sp-msg" style="margin:8px 0 22px;font-size:13px;color:' + V.dim + ';min-height:18px">Encendiendo el motor…</p>' +
        '<div style="width:260px;max-width:80%;height:6px;margin:0 auto;border-radius:99px;' +
          'background:color-mix(in srgb,' + V.dim + ' 22%,transparent);overflow:hidden">' +
          '<div id="sp-bar" style="height:100%;width:0;border-radius:99px;' +
          'background:linear-gradient(90deg,' + V.acc + ',' + V.cta + ');transition:width .3s ease"></div>' +
        '</div>' +
        '<p style="margin:26px 0 0;font-size:10.5px;color:color-mix(in srgb,' + V.dim + ' 65%,transparent)">' +
          '⚡ 100% GRATIS · software libre · © 2026 Grld</p>' +
        '<p id="sp-skip" style="margin:10px 0 0;font-size:11px;color:color-mix(in srgb,' + V.dim + ' 75%,transparent)">' +
          'Clic o cualquier tecla para saltar</p>' +
      '</div>';

    // keyframes para el "glitch" (en <style>, permitido por la CSP)
    var st = document.createElement('style');
    st.textContent =
      '@keyframes sp-shake{0%,100%{transform:translate(0,0)}20%{transform:translate(-6px,3px)}' +
      '40%{transform:translate(5px,-4px)}60%{transform:translate(-4px,-3px)}80%{transform:translate(4px,4px)}}' +
      '@keyframes sp-flick{0%,100%{opacity:1}45%{opacity:.35}55%{opacity:.9}}' +
      '#splash.sp-susto #sp-wrap{animation:sp-shake .2s linear infinite}' +
      '#splash.sp-susto{animation:sp-flick .18s steps(2) infinite}';
    (document.head || document.documentElement).appendChild(st);

    (document.body || document.documentElement).appendChild(ov);

    var bar = ov.querySelector('#sp-bar'), msg = ov.querySelector('#sp-msg'),
        wrap = ov.querySelector('#sp-wrap'), skip = ov.querySelector('#sp-skip');
    var timers = [], done = false;
    var T = function (fn, ms) { timers.push(setTimeout(fn, ms)); };

    var cerrar = function () {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey, true);
      ov.style.opacity = '0';
      setTimeout(function () {
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        // si el candado está esperando contraseña, devuélvele el foco
        var gp = document.getElementById('gate-p');
        if (gp) { try { gp.focus(); } catch (_) {} }
      }, 480);
    };
    var onKey = function () { cerrar(); };
    ov.addEventListener('click', cerrar);
    document.addEventListener('keydown', onKey, true);

    // Fase A: carga normal
    var msgs = ['Encendiendo el motor…', 'Afinando las pistas…', 'Calentando FFmpeg…', 'Puliendo los píxeles…'];
    T(function () { bar.style.width = '28%'; msg.textContent = msgs[1]; }, 250);
    T(function () { bar.style.width = '58%'; msg.textContent = msgs[2]; }, 700);
    T(function () { bar.style.width = conSusto ? '90%' : '82%'; msg.textContent = msgs[3]; }, 1150);

    if (!conSusto) {
      // Solo logo: completar y cerrar
      T(function () { bar.style.width = '100%'; msg.textContent = 'Listo ✓'; }, 1500);
      T(cerrar, 2050);
      return;
    }

    // Fase B: el "susto" (broma, se revela enseguida)
    T(function () {
      ov.classList.add('sp-susto');
      ov.style.background = '#180406';
      wrap.innerHTML =
        '<div style="font-size:52px;line-height:1">⚠️</div>' +
        '<h1 style="margin:12px 0 6px;font-size:26px;color:#FF4D4D;letter-spacing:.02em;' +
          'text-shadow:2px 0 #06b6d4,-2px 0 #ff00a0">ERROR CRÍTICO</h1>' +
        '<p id="sp-f1" style="margin:0;font-size:14px;color:#FCA5A5;font-family:monospace">Formateando disco C:\\ …</p>' +
        '<p id="sp-f2" style="margin:6px 0 0;font-size:14px;color:#FCA5A5;font-family:monospace">Eliminando todos los proyectos… 0%</p>';
      // porcentaje falso que sube rápido
      var pf = ov.querySelector('#sp-f2'), n = 0;
      var iv = setInterval(function () {
        n += 17 + Math.floor(Math.random() * 20); if (n > 99) n = 99;
        if (pf) pf.textContent = 'Eliminando todos los proyectos… ' + n + '%';
      }, 120);
      T(function () { clearInterval(iv); }, 1050);
    }, 1550);

    // Fase C: revelar la broma
    T(function () {
      ov.classList.remove('sp-susto');
      ov.style.background = V.b0;
      wrap.style.animation = 'none';
      wrap.innerHTML =
        '<div style="font-size:52px;line-height:1">😄</div>' +
        '<h1 style="margin:12px 0 6px;font-size:28px;color:' + V.ink + ';letter-spacing:-.02em">¡Era broma!</h1>' +
        '<p style="margin:0;font-size:14px;color:' + V.dim + '">Tus proyectos están a salvo. Bienvenido a Montaje. 🎬</p>';
    }, 2700);

    T(cerrar, 3550);
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', run);
  else run();
})();
