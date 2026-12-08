/* Flasheo — i18n (GPL-3.0). Fase 1: superficie central en EN y PT.
   Traduce por coincidencia EXACTA contra un diccionario (es = fuente). El contenido del
   usuario (nombres, textos de clips) no está en el diccionario, así que nunca se toca.
   Cambia en caliente sin recargar (recargar quemaría el token de sesión). Un MutationObserver
   traduce SOLO los nodos nuevos (no el playhead ni cada frame). FLSHO-CANARY-7Q2X9K */
'use strict';
(function () {
  const DICT = {
    en: {
      // Barra de herramientas y pestañas
      'Medios': 'Media', 'Texto': 'Text', 'Filtros': 'Filters', 'Títulos': 'Titles', 'Animar': 'Animate',
      'Audio': 'Audio', 'Color': 'Color', 'Editar': 'Edit', 'Dividir': 'Split', 'Duplicar': 'Duplicate',
      'Eliminar': 'Delete', 'Separar audio': 'Detach audio', 'Nuevo': 'New', 'Abrir': 'Open', 'Guardar': 'Save',
      'Exportar': 'Export', 'Apoyar': 'Support', 'Registro': 'Log', 'Pista': 'Track', 'Imán': 'Magnet',
      'Guiado': 'Guided', 'Empieza tu proyecto': 'Start your project', 'Proyecto': 'Project', 'Tema': 'Theme',
      // Títulos (tooltips) — se conservan los atajos entre paréntesis
      'Proyecto nuevo': 'New project', 'Abrir proyecto (.json)': 'Open project (.json)',
      'Guardar proyecto como archivo (Ctrl+S)': 'Save project as file (Ctrl+S)',
      'Exportar video (Ctrl+E)': 'Export video (Ctrl+E)', 'Deshacer (Ctrl+Z)': 'Undo (Ctrl+Z)',
      'Rehacer (Ctrl+Shift+Z)': 'Redo (Ctrl+Shift+Z)', 'Dividir en el cursor (S)': 'Split at playhead (S)',
      'Duplicar (Ctrl+D)': 'Duplicate (Ctrl+D)', 'Eliminar (Supr)': 'Delete (Del)', 'Añadir pista': 'Add track',
      'Separar el audio del video seleccionado': 'Detach audio from the selected video',
      'Reproducir / pausar (Espacio)': 'Play / pause (Space)', 'Cuadro anterior (←)': 'Previous frame (←)',
      'Cuadro siguiente (→)': 'Next frame (→)', 'Ir al inicio (Inicio)': 'Go to start (Home)',
      'Ir al final (Fin)': 'Go to end (End)', 'Acercar (+)': 'Zoom in (+)', 'Alejar (−)': 'Zoom out (−)',
      'Ajustar todo a la vista': 'Fit all to view', 'Imán: ajustar a bordes y cursor': 'Magnet: snap to edges and playhead',
      'Pantalla completa': 'Fullscreen', 'Tema y apariencia': 'Theme and appearance',
      'Atajos y ayuda (?)': 'Shortcuts and help (?)', 'Apoyar a Flasheo': 'Support Flasheo',
      'Buscar un comando (Ctrl+K)': 'Search a command (Ctrl+K)', 'Abrir registro': 'Open log',
      'Formato del lienzo': 'Canvas format', 'Panel de medios (Alt+1)': 'Media panel (Alt+1)',
      'Propiedades (Alt+2)': 'Properties (Alt+2)', 'Línea de tiempo (Alt+3)': 'Timeline (Alt+3)',
      'Editar: todo a la vista (Alt+Shift+1)': 'Edit: everything in view (Alt+Shift+1)',
      'Color: filtros y ajustes de color (Alt+Shift+2)': 'Color: filters and color adjustments (Alt+Shift+2)',
      'Audio: pistas grandes y volumen (Alt+Shift+3)': 'Audio: large tracks and volume (Alt+Shift+3)',
      'Títulos: textos y animaciones (Alt+Shift+4)': 'Titles: text and animations (Alt+Shift+4)',
      'Muestra lo esencial con ayudas paso a paso': 'Shows the essentials with step-by-step tips',
      'Todos los controles, códigos de tiempo con cuadros y vista compacta': 'All controls, frame-accurate timecodes and compact view',
      'Vista: ocultar automáticamente, enfoque, pantalla completa': 'View: auto-hide, focus, fullscreen',
      'Arrastra para cambiar el alto de la línea de tiempo': 'Drag to change the timeline height',
      // aria-labels
      'Espacio de trabajo': 'Workspace', 'Herramientas': 'Tools', 'Modo de interfaz': 'Interface mode',
      'Nombre del proyecto': 'Project name', 'Paneles': 'Panels', 'Vista previa': 'Preview',
      'Propiedades': 'Properties', 'Línea de tiempo': 'Timeline', 'Zoom de la línea de tiempo': 'Timeline zoom',
      'Acciones del clip elegido': 'Selected clip actions',
      // Modales y botones
      'Exportar video': 'Export video', 'Bienvenido a Flasheo': 'Welcome to Flasheo',
      'Atajos y ayuda': 'Shortcuts and help', 'Atajos de teclado': 'Keyboard shortcuts',
      'Activar subtítulos automáticos': 'Turn on automatic subtitles', 'Importar subtítulos': 'Import subtitles',
      'Desactivar Flasheo en esta PC': 'Deactivate Flasheo on this PC', 'Cancelar': 'Cancel', 'Cerrar': 'Close',
      'Listo': 'Done', 'Entendido': 'Got it', 'Importar': 'Import', 'Cancelar exportación': 'Cancel export',
      'Abrir carpeta de registros': 'Open logs folder', 'Buscar comando': 'Search command',
      'Soy editor (modo Pro)': "I'm an editor (Pro mode)", 'Restablecer todo': 'Reset all',
      'Quitar modo seguro': 'Remove safe mode', 'Ver bienvenida': 'See welcome',
      '💚 Apoya a Flasheo': '💚 Support Flasheo', '💚 Apoyar a Flasheo': '💚 Support Flasheo',
      'Idioma': 'Language',
    },
    pt: {
      'Medios': 'Mídia', 'Texto': 'Texto', 'Filtros': 'Filtros', 'Títulos': 'Títulos', 'Animar': 'Animar',
      'Audio': 'Áudio', 'Color': 'Cor', 'Editar': 'Editar', 'Dividir': 'Dividir', 'Duplicar': 'Duplicar',
      'Eliminar': 'Excluir', 'Separar audio': 'Separar áudio', 'Nuevo': 'Novo', 'Abrir': 'Abrir', 'Guardar': 'Salvar',
      'Exportar': 'Exportar', 'Apoyar': 'Apoiar', 'Registro': 'Registro', 'Pista': 'Trilha', 'Imán': 'Ímã',
      'Guiado': 'Guiado', 'Empieza tu proyecto': 'Comece seu projeto', 'Proyecto': 'Projeto', 'Tema': 'Tema',
      'Proyecto nuevo': 'Novo projeto', 'Abrir proyecto (.json)': 'Abrir projeto (.json)',
      'Guardar proyecto como archivo (Ctrl+S)': 'Salvar projeto como arquivo (Ctrl+S)',
      'Exportar video (Ctrl+E)': 'Exportar vídeo (Ctrl+E)', 'Deshacer (Ctrl+Z)': 'Desfazer (Ctrl+Z)',
      'Rehacer (Ctrl+Shift+Z)': 'Refazer (Ctrl+Shift+Z)', 'Dividir en el cursor (S)': 'Dividir no cursor (S)',
      'Duplicar (Ctrl+D)': 'Duplicar (Ctrl+D)', 'Eliminar (Supr)': 'Excluir (Del)', 'Añadir pista': 'Adicionar trilha',
      'Separar el audio del video seleccionado': 'Separar o áudio do vídeo selecionado',
      'Reproducir / pausar (Espacio)': 'Reproduzir / pausar (Espaço)', 'Cuadro anterior (←)': 'Quadro anterior (←)',
      'Cuadro siguiente (→)': 'Próximo quadro (→)', 'Ir al inicio (Inicio)': 'Ir ao início (Home)',
      'Ir al final (Fin)': 'Ir ao fim (End)', 'Acercar (+)': 'Aproximar (+)', 'Alejar (−)': 'Afastar (−)',
      'Ajustar todo a la vista': 'Ajustar tudo à vista', 'Imán: ajustar a bordes y cursor': 'Ímã: ajustar a bordas e cursor',
      'Pantalla completa': 'Tela cheia', 'Tema y apariencia': 'Tema e aparência',
      'Atajos y ayuda (?)': 'Atalhos e ajuda (?)', 'Apoyar a Flasheo': 'Apoiar o Flasheo',
      'Buscar un comando (Ctrl+K)': 'Buscar um comando (Ctrl+K)', 'Abrir registro': 'Abrir registro',
      'Formato del lienzo': 'Formato da tela', 'Panel de medios (Alt+1)': 'Painel de mídia (Alt+1)',
      'Propiedades (Alt+2)': 'Propriedades (Alt+2)', 'Línea de tiempo (Alt+3)': 'Linha do tempo (Alt+3)',
      'Editar: todo a la vista (Alt+Shift+1)': 'Editar: tudo à vista (Alt+Shift+1)',
      'Color: filtros y ajustes de color (Alt+Shift+2)': 'Cor: filtros e ajustes de cor (Alt+Shift+2)',
      'Audio: pistas grandes y volumen (Alt+Shift+3)': 'Áudio: trilhas grandes e volume (Alt+Shift+3)',
      'Títulos: textos y animaciones (Alt+Shift+4)': 'Títulos: textos e animações (Alt+Shift+4)',
      'Muestra lo esencial con ayudas paso a paso': 'Mostra o essencial com dicas passo a passo',
      'Todos los controles, códigos de tiempo con cuadros y vista compacta': 'Todos os controles, códigos de tempo com quadros e vista compacta',
      'Vista: ocultar automáticamente, enfoque, pantalla completa': 'Vista: ocultar automaticamente, foco, tela cheia',
      'Arrastra para cambiar el alto de la línea de tiempo': 'Arraste para mudar a altura da linha do tempo',
      'Espacio de trabajo': 'Espaço de trabalho', 'Herramientas': 'Ferramentas', 'Modo de interfaz': 'Modo de interface',
      'Nombre del proyecto': 'Nome do projeto', 'Paneles': 'Painéis', 'Vista previa': 'Pré-visualização',
      'Propiedades': 'Propriedades', 'Línea de tiempo': 'Linha do tempo', 'Zoom de la línea de tiempo': 'Zoom da linha do tempo',
      'Acciones del clip elegido': 'Ações do clipe selecionado',
      'Exportar video': 'Exportar vídeo', 'Bienvenido a Flasheo': 'Bem-vindo ao Flasheo',
      'Atajos y ayuda': 'Atalhos e ajuda', 'Atajos de teclado': 'Atalhos de teclado',
      'Activar subtítulos automáticos': 'Ativar legendas automáticas', 'Importar subtítulos': 'Importar legendas',
      'Desactivar Flasheo en esta PC': 'Desativar o Flasheo neste PC', 'Cancelar': 'Cancelar', 'Cerrar': 'Fechar',
      'Listo': 'Pronto', 'Entendido': 'Entendi', 'Importar': 'Importar', 'Cancelar exportación': 'Cancelar exportação',
      'Abrir carpeta de registros': 'Abrir pasta de registros', 'Buscar comando': 'Buscar comando',
      'Soy editor (modo Pro)': 'Sou editor (modo Pro)', 'Restablecer todo': 'Restaurar tudo',
      'Quitar modo seguro': 'Remover modo seguro', 'Ver bienvenida': 'Ver boas-vindas',
      '💚 Apoya a Flasheo': '💚 Apoie o Flasheo', '💚 Apoyar a Flasheo': '💚 Apoiar o Flasheo',
      'Idioma': 'Idioma',
    },
  };
  const ATTRS = ['title', 'placeholder', 'aria-label', 'data-tip'];   // data-tip: tooltips propios de la app (title se mueve ahí al pasar el mouse)
  let lang = 'es';
  try { lang = localStorage.getItem('flasheo.lang') || 'es'; } catch (_) {}
  const keyOf = s => String(s).replace(/\s+/g, ' ').trim();

  function trText(tn, d) {
    const src = tn.__es !== undefined ? tn.__es : tn.nodeValue;
    const k = keyOf(src);
    if (!k || d[k] === undefined) return;
    if (tn.__es === undefined) tn.__es = src;
    tn.nodeValue = src.replace(k, d[k]);
  }
  function trAttrs(el, d) {
    if (el.nodeType !== 1 || !el.getAttribute) return;
    for (const a of ATTRS) {
      const cur = el.getAttribute(a); if (cur == null) continue;
      el.__esA = el.__esA || {};
      const src = el.__esA[a] !== undefined ? el.__esA[a] : cur;
      const k = keyOf(src);
      if (d[k] === undefined) continue;
      if (el.__esA[a] === undefined) el.__esA[a] = src;
      el.setAttribute(a, src.replace(k, d[k]));
    }
  }
  function walk(root, d) {
    if (root.nodeType === 3) { trText(root, d); return; }
    if (root.nodeType !== 1) return;
    trAttrs(root, d);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = []; let n; while (n = tw.nextNode()) texts.push(n);
    for (const t of texts) trText(t, d);
    const els = root.querySelectorAll('*'); for (const el of els) trAttrs(el, d);
  }
  function restore(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = []; let n; while (n = tw.nextNode()) texts.push(n);
    for (const t of texts) if (t.__es !== undefined) t.nodeValue = t.__es;
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) if (el.__esA) for (const a in el.__esA) el.setAttribute(a, el.__esA[a]);
  }
  function translateAll() {
    if (!document.body) return;
    if (lang === 'es') { restore(document.body); return; }
    const d = DICT[lang]; if (!d) return; walk(document.body, d);
  }
  let obs = null;
  function startObserver() {
    if (obs || !document.body) return;
    obs = new MutationObserver(muts => {
      if (lang === 'es') return; const d = DICT[lang]; if (!d) return;
      for (const m of muts) for (const node of m.addedNodes)
        if (node.nodeType === 1 || node.nodeType === 3) walk(node, d);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  function setLang(l) {
    if (!(l === 'es' || DICT[l])) l = 'es';
    lang = l;
    try { localStorage.setItem('flasheo.lang', l); } catch (_) {}
    if (document.documentElement) document.documentElement.lang = l;
    translateAll();
  }
  function boot() { if (document.documentElement) document.documentElement.lang = lang; startObserver(); if (lang !== 'es') translateAll(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.FL_I18N = {
    t: s => { if (lang === 'es') return s; const d = DICT[lang]; if (!d) return s; const k = keyOf(s); return d[k] === undefined ? s : String(s).replace(k, d[k]); },
    setLang, lang: () => lang, translateAll, idiomas: ['es', 'en', 'pt'],
  };
})();
