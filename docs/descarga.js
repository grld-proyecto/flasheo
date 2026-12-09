// Botón de descarga: apunta directo al .zip de la última versión publicada en GitHub.
// Si la visita viene de Economizando (?desde=e) y esa versión tiene su zip con sufijo «e»,
// se entrega ese; así se sabe de dónde vino cada descarga por el contador de GitHub, sin telemetría.
// Sin JavaScript, o si la consulta falla, el botón sigue llevando a la página de la última versión.
(function () {
  'use strict';
  var boton = document.getElementById('descargar');
  var detalle = document.getElementById('detalleDescarga');
  var fuente = new URLSearchParams(location.search).get('desde') === 'e' ? 'e' : 'g';

  function esZipDe(nombre, sufijo) {
    return new RegExp('^Flasheo-[0-9.]+' + sufijo + '-Windows-x64\\.zip$').test(nombre);
  }

  fetch('https://api.github.com/repos/grld-proyecto/flasheo/releases/latest', {
    headers: { Accept: 'application/vnd.github+json' }
  })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (version) {
      var archivos = Array.isArray(version.assets) ? version.assets : [];
      var elegido = archivos.find(function (a) { return esZipDe(a.name, fuente); }) ||
                    archivos.find(function (a) { return esZipDe(a.name, 'g'); });
      if (!elegido || !/^https:\/\/github\.com\//.test(elegido.browser_download_url)) return;
      boton.href = elegido.browser_download_url;
      var mb = Math.round(elegido.size / 1048576);
      var etiqueta = String(version.tag_name || '').replace(/[^0-9A-Za-z.]/g, '');
      detalle.textContent = 'Versión ' + etiqueta + ' · Windows 10 u 11 de 64 bits · .zip de ' + mb + ' MB';
    })
    .catch(function () { /* se queda el enlace a la página de la última versión */ });
})();
