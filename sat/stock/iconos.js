/* Hoopo SAT · versión de prueba: cambia los emojis de Stock por iconos de línea como los del menú.
   Solo toca lo que se ve en pantalla (no cambia datos ni nombres guardados).
   Para volver a los emojis basta con quitar el <script src="iconos.js"> de index.html. */
(function () {
  'use strict';
  var P = {
    box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.3 7 12 12l8.7-5M12 22V12',
    trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
    users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    timer: 'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16a8 8 0 0 0 0 16z',
    clock: 'M12 22a10 10 0 1 0 0-20a10 10 0 0 0 0 20zM12 6v6l4 2',
    save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
    search: 'M11 3a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM21 21l-4.35-4.35',
    up: 'M12 19V5M5 12l7-7 7 7',
    down: 'M12 5v14M19 12l-7 7-7-7',
    cal: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    tool: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z',
    warn: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    pen: 'M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z',
    plus: 'M12 5v14M5 12h14',
    undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
    check: 'M20 6 9 17l-5-5',
    x: 'M18 6 6 18M6 6l12 12',
    restore: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
    lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4',
    van: 'M10 17h4V5H2v12h3M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1M7.5 15a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5zM17.5 15a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z',
    chart: 'M3 3v18h18M18 17V9M13 17V5M8 17v-3',
    upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
    print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
    hard: 'M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1zM10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5M4 15v-3a6 6 0 0 1 6-6M14 6a6 6 0 0 1 6 6v3',
    bed: 'M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9',
    tag: 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.5h.01',
    wait: 'M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2'
  };
  var MAP = {
    '📦': 'box', '🗑': 'trash', '👤': 'user', '👥': 'users', '⏱': 'timer', '🕒': 'clock', '💾': 'save', '🔎': 'search', '🔍': 'search',
    '🔺': 'up', '🔻': 'down', '📅': 'cal', '🛠': 'tool', '⚠': 'warn', '🏠': 'home', '✏': 'pen', '✎': 'pen', '➕': 'plus',
    '↩': 'undo', '✔': 'check', '✅': 'check', '✖': 'x', '♻': 'restore', '🔒': 'lock', '🚐': 'van', '📊': 'chart', '📤': 'upload',
    '📄': 'file', '🖨': 'print', '🚨': 'bell', '👷': 'hard', '🛌': 'bed', '🏷': 'tag', '⏳': 'wait'
  };
  var DOT = { '🔴': '#FF5A5F', '🟢': '#3CD278', '🟠': '#FFA94D' };
  /* Pictogramas: los conocidos se cambian por icono; el resto (p. ej. el de cada familia) se quita. */
  var RE = /(\p{Extended_Pictographic}|[✎↩🖧])️?‍?\s?/gu;
  function svg(name) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'hx-ico');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[name]); s.appendChild(p);
    return s;
  }
  function dot(color) { var i = document.createElement('i'); i.className = 'hx-dot'; i.style.background = color; return i; }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, TITLE: 1 };
  function limpiar(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) { RE.lastIndex = 0; if (RE.test(n.nodeValue)) nodes.push(n); }
    nodes.forEach(function (t) {
      var par = t.parentNode; if (!par || SKIP[par.nodeName] || par.closest && par.closest('svg')) return;
      if (par.nodeName === 'OPTION' || par.closest && par.closest('select')) { t.nodeValue = t.nodeValue.replace(RE, '').trim(); return; }
      var txt = t.nodeValue, frag = document.createDocumentFragment(), last = 0, m; RE.lastIndex = 0;
      while ((m = RE.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var ch = m[1], key = MAP[ch] ? ch : MAP[ch.replace(/️/g, '')] ? ch.replace(/️/g, '') : null;
        if (key) frag.appendChild(svg(MAP[key])); else if (DOT[ch]) frag.appendChild(dot(DOT[ch]));
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      par.replaceChild(frag, t);
    });
  }
  function placeholders(root) { root.querySelectorAll('[placeholder]').forEach(function (el) { var v = el.getAttribute('placeholder'); RE.lastIndex = 0; if (RE.test(v)) el.setAttribute('placeholder', v.replace(RE, '').trim()); }); }
  var pend = false, obs;
  function tanda() { pend = false; obs.disconnect(); try { limpiar(document.body); placeholders(document.body); } finally { obs.observe(document.body, { childList: true, subtree: true, characterData: true }); } }
  obs = new MutationObserver(function () { if (!pend) { pend = true; requestAnimationFrame(tanda); } });
  var css = document.createElement('style');
  css.textContent = '.hx-ico{width:1.05em;height:1.05em;vertical-align:-.16em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none;margin-right:.3em}' +
    'button>.hx-ico:only-child,.papelera-badge>.hx-ico:first-child:last-child{margin-right:0}.hx-dot{display:inline-block;width:.6em;height:.6em;border-radius:50%;margin-right:.35em;vertical-align:.05em}';
  function arrancar() { document.head.appendChild(css); tanda(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
