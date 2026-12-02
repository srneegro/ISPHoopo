/* Hoopo SAT · web unificada (versión de prueba)
   Gastos, Stock, Horas extra y Mapa de caídas en una sola web.
   Todos los datos son de ejemplo y se guardan solo en este navegador (localStorage).
   No se conecta a ninguna base de datos: las apps actuales siguen intactas. */
'use strict';

/* ================= Utilidades ================= */
const KEY = 'hoopo-sat-web-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const round2 = n => Math.round(n * 100) / 100;
const eur = n => (Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const parseNum = v => { const n = parseFloat(String(v ?? '').replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoDay(new Date());
const monthOf = iso => iso.slice(0, 7);
const addDays = (n, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() + n); return isoDay(d); };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const monthLabel = ym => { const [y, m] = ym.split('-').map(Number); return `${MESES[m - 1]} de ${y}`; };
const monthShort = ym => { const [y, m] = ym.split('-').map(Number); return `${MESES[m - 1].slice(0, 3)} ${String(y).slice(2)}`; };
const dayLabel = iso => { const d = new Date(iso + 'T12:00'); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fmtMin = m => { const s = m < 0 ? '−' : ''; m = Math.abs(Math.round(m)); return `${s}${Math.floor(m / 60)} h ${pad(m % 60)}`; };
const hhmmToMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

/* ================= Datos de ejemplo ================= */
const CONCEPTOS = [
  { nombre: 'Dieta', rapidos: [15, 16, 17] },
  { nombre: 'Comisión', unidades: [{ nombre: 'Fibra', precio: 30 }, { nombre: 'Línea móvil', precio: 10 }] },
  { nombre: 'Guardia', rapidos: [50, 80] },
  { nombre: 'Parking', rapidos: [] },
  { nombre: 'Zona azul', rapidos: [1.2, 2.4] },
];
const ESTADOS = { pendiente: { t: 'Por entregar', c: 'pend' }, presentado: { t: 'Entregado', c: 'pres' }, cobrado: { t: 'Cobrado', c: 'ok' } };
const FAMILIAS = [
  { key: 'acometida', label: 'Acometidas fibra' }, { key: 'bobina', label: 'Bobinas fibra' }, { key: 'latiguillo', label: 'Latiguillos' },
  { key: 'red', label: 'Cableado de red' }, { key: 'router', label: 'Routers' }, { key: 'wifi', label: 'WiFi / AP' },
  { key: 'tornilleria', label: 'Tornillería' }, { key: 'herramienta', label: 'Herramientas' },
];
const famLabel = k => (FAMILIAS.find(f => f.key === k) || { label: k }).label;
const TIPOS = { caido: 'Sin servicio', servicio: 'Con servicio', cto: 'CTO / caja', otro: 'Otro' };

function seed() {
  const now = new Date();
  const g = (dd, concepto, importe, estado, nota = '', extra = {}) => ({ id: uid(), fecha: addDays(-dd, now), concepto, importe, estado, nota, ...extra });
  const gastos = [
    g(0, 'Dieta', 16, 'pendiente', 'Avería en Salobreña'),
    g(1, 'Zona azul', 2.4, 'pendiente', 'C/ Nueva, Motril'),
    g(2, 'Comisión', 40, 'pendiente', 'Alta cliente Almuñécar', { unidades: { Fibra: 1, 'Línea móvil': 1 } }),
    g(4, 'Parking', 6.5, 'pendiente', 'Parking hospital'),
    g(6, 'Dieta', 15, 'presentado', 'Guardia fin de semana'),
    g(9, 'Guardia', 80, 'presentado', 'Guardia sábado'),
    g(12, 'Dieta', 17, 'presentado'),
    g(33, 'Dieta', 16, 'cobrado'),
    g(36, 'Comisión', 30, 'cobrado', '', { unidades: { Fibra: 1, 'Línea móvil': 0 } }),
    g(40, 'Parking', 4.2, 'cobrado'),
  ];
  const ubicaciones = [{ id: 'alm', nombre: 'Almacén Motril' }, { id: 'f1', nombre: 'Furgoneta David' }, { id: 'f2', nombre: 'Furgoneta José' }];
  const m = (nombre, familia, min, alm, f1, f2) => ({ id: uid(), nombre, familia, min, qty: { alm, f1, f2 } });
  const materiales = [
    m('Acometida drop 50 m', 'acometida', 4, 30, 3, 6), m('Acometida drop 100 m', 'acometida', 3, 18, 5, 2),
    m('Bobina fibra 12F 1000 m', 'bobina', 1, 3, 0, 0), m('Latiguillo SC/APC 3 m', 'latiguillo', 6, 80, 12, 4),
    m('Latiguillo SC/APC 1 m', 'latiguillo', 6, 60, 2, 9), m('Cable UTP Cat6 (m)', 'red', 50, 900, 120, 60),
    m('Conector RJ45 Cat6', 'red', 30, 400, 25, 70), m('Router MikroTik hAP ax²', 'router', 2, 14, 1, 3),
    m('ONT Huawei HG8145', 'router', 2, 22, 4, 0), m('Punto de acceso cAP ax', 'wifi', 1, 6, 1, 0),
    m('Tacos y tornillos (bolsa)', 'tornilleria', 3, 25, 5, 2), m('Grapas cable (caja)', 'tornilleria', 2, 12, 1, 4),
    m('Cortadora de precisión', 'herramienta', 1, 2, 1, 1), m('Medidor de potencia óptica', 'herramienta', 1, 1, 1, 0),
  ];
  const movs = [
    { id: uid(), ts: Date.now() - 3600e3 * 3, ubic: 'f1', mat: materiales[0].id, delta: -1, nota: 'Alta C/ Ancha 4' },
    { id: uid(), ts: Date.now() - 3600e3 * 26, ubic: 'f1', mat: materiales[3].id, delta: -2, nota: 'Avería CTO-14' },
    { id: uid(), ts: Date.now() - 3600e3 * 50, ubic: 'alm', mat: materiales[7].id, delta: 6, nota: 'Pedido proveedor' },
  ];
  const ints = [
    { id: uid(), fecha: addDays(-1, now), ini: '19:30', fin: '22:15', ot: 'OT-4821', nota: 'Caída nodo Salobreña' },
    { id: uid(), fecha: addDays(-8, now), ini: '07:00', fin: '09:30', ot: 'OT-4790', nota: 'Corte fibra troncal' },
    { id: uid(), fecha: addDays(-15, now), ini: '23:00', fin: '01:30', ot: 'OT-4702', nota: 'Avería CTO Varadero' },
  ];
  const descs = [
    { id: uid(), fecha: addDays(-5, now), min: 120, estado: 'aprobado', nota: 'Tarde libre' },
    { id: uid(), fecha: addDays(6, now), min: 240, estado: 'pedido', nota: 'Mañana del viernes' },
  ];
  const P = (nombre, telefono, direccion, tipo, lat, lng, notas = '') => ({ id: uid(), nombre, telefono, direccion, tipo, lat, lng, notas });
  const inc = {
    titulo: 'Caída zona Nueva', municipio: 'Motril', ref: 'AV-1207', fecha: today(),
    points: [
      P('Ana Ruiz', '600111222', 'C/ Nueva 3', 'caido', 36.7469, -3.5181, 'Sin luz en la ONT'),
      P('Bar Paco', '600333444', 'C/ Nueva 4', 'caido', 36.7462, -3.5170),
      P('Luis Martín', '600555666', 'C/ Ancha 5', 'servicio', 36.7475, -3.5190, 'Le funciona bien'),
      P('CTO-14', '', 'Esquina C/ Nueva', 'cto', 36.7466, -3.5186),
      P('Rosa Pérez', '600777888', 'C/ Nueva 9', 'caido', 36.7458, -3.5178),
      P('Juan López', '600999000', 'C/ Cruz 2', 'caido', null, null, 'Pendiente de ubicar'),
    ],
  };
  return {
    v: 1, demo: true,
    ajustes: { nombre: 'David', f_dia: 1.6, f_noche: 1.8, f_madrugada: 1.8 },
    gastos, ubicaciones, materiales, movs, ints, descs, inc,
    ui: { mes: monthOf(today()), ubic: 'f1', fam: 'all', soloReponer: false, q: '', hmes: monthOf(today()) },
  };
}

let S;
function load() { try { const t = localStorage.getItem(KEY); if (t) { const o = JSON.parse(t); if (o && o.v === 1) return o; } } catch (e) {} return null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} updateBadges(); }
S = load() || seed();

/* ================= Cálculos ================= */
function compMin(it, aj = S.ajustes) {
  // Minuto a minuto: madrugada 0-8 h, día 8-21 h, noche 21-24 h. Si la hora de fin es menor, cruza la medianoche.
  let a = hhmmToMin(it.ini), b = hhmmToMin(it.fin); if (b <= a) b += 1440;
  let real = 0, comp = 0;
  for (let t = a; t < b && real < 1440; t++) {
    const h = Math.floor((t % 1440) / 60);
    const f = h < 8 ? aj.f_madrugada : h < 21 ? aj.f_dia : aj.f_noche;
    real++; comp += f;
  }
  return { real, comp: Math.round(comp) };
}
const bolsa = () => S.ints.reduce((s, i) => s + compMin(i).comp, 0) - S.descs.filter(d => d.estado === 'aprobado').reduce((s, d) => s + d.min, 0);
const teDeben = () => round2(S.gastos.filter(g => g.estado !== 'cobrado').reduce((s, g) => s + g.importe, 0));
const qtyAt = (m, u = S.ui.ubic) => m.qty[u] || 0;
const lowItems = (u = S.ui.ubic) => S.materiales.filter(m => qtyAt(m, u) <= m.min);
const caidos = () => S.inc.points.filter(p => p.tipo === 'caido');
const hasLL = p => p.lat != null && p.lng != null && isFinite(p.lat) && isFinite(p.lng);
function distM(a, b) { const R = 6371000, r = x => x * Math.PI / 180; const dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function analisis() {
  const c = caidos().filter(hasLL); if (!c.length) return null;
  const centro = { lat: c.reduce((s, p) => s + p.lat, 0) / c.length, lng: c.reduce((s, p) => s + p.lng, 0) / c.length };
  const radio = Math.max(25, ...c.map(p => distM(centro, p)));
  const ctos = S.inc.points.filter(p => p.tipo === 'cto' && hasLL(p)).map(p => ({ p, d: distM(centro, p) })).sort((a, b) => a.d - b.d);
  return { centro, radio, n: c.length, cto: ctos[0] || null };
}
const fmtM = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;

/* ================= Navegación ================= */
const VIEWS = { inicio: 'Inicio', gastos: 'Gastos', stock: 'Stock', horas: 'Horas extra', mapa: 'Mapa de caídas' };
let current = null, map = null;
function route() {
  let k = (location.hash || '').slice(1); if (!VIEWS[k]) k = 'inicio';
  if (map) { map.remove(); map = null; }
  current = k;
  $$('[data-nav]').forEach(a => a.dataset.nav === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#where').textContent = VIEWS[k];
  document.title = k === 'inicio' ? 'Hoopo SAT' : `${VIEWS[k]} · Hoopo SAT`;
  render();
  window.scrollTo(0, 0);
}
function render() { const v = $('#view'); v.innerHTML = R[current](); A[current] && A[current](v); updateBadges(); }
function updateBadges() {
  const ns = lowItems().length, nm = caidos().length;
  $$('[data-badge="stock"]').forEach(e => e.dataset.n = ns);
  $$('[data-badge="mapa"]').forEach(e => e.dataset.n = nm);
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
async function copy(txt) {
  try { await navigator.clipboard.writeText(txt); toast('Copiado. Pégalo en WhatsApp o donde quieras.'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copiado.'); } catch (_) { toast('No se pudo copiar.'); } ta.remove(); }
}

/* ================= Hoja de formulario ================= */
function sheet(html, onMount) {
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="sheet-bg" data-close-bg><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  const bg = root.firstElementChild;
  bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); });
  $$('[data-close]', bg).forEach(b => b.addEventListener('click', closeSheet));
  onMount && onMount(bg.firstElementChild);
  const f = $('input,select,textarea,button', bg.firstElementChild); f && f.focus({ preventScroll: true });
}
function closeSheet() { $('#sheetRoot').innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheetRoot').innerHTML) closeSheet(); });
function segBind(root, sel, cb) {
  $$(sel + ' button', root).forEach(b => b.addEventListener('click', () => {
    $$(sel + ' button', root).forEach(x => x.setAttribute('aria-pressed', String(x === b))); cb && cb(b.dataset.v);
  }));
}
const segVal = (root, sel) => { const b = $(sel + ' button[aria-pressed="true"]', root); return b ? b.dataset.v : null; };

/* ================= Vistas ================= */
const R = {}, A = {};
const icon = {
  gastos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></svg>',
  stock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/></svg>',
  horas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  go: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
};

/* ---------- Inicio ---------- */
R.inicio = () => {
  const d = new Date(), low = lowItems(), b = bolsa(), cai = caidos(), sinUbicar = S.inc.points.filter(p => !hasLL(p));
  const pend = S.gastos.filter(g => g.estado === 'pendiente');
  const pedidos = S.descs.filter(x => x.estado === 'pedido');
  const ubic = S.ubicaciones.find(u => u.id === S.ui.ubic);
  const todo = [];
  if (cai.length) todo.push(`<a class="li" href="#mapa"><span class="tbadge caido">${cai.length}</span><span class="l"><b>${esc(S.inc.titulo)}</b><span>${cai.length} clientes sin servicio en ${esc(S.inc.municipio)}${sinUbicar.length ? ` · ${sinUbicar.length} sin ubicar` : ''}</span></span>${icon.go}</a>`);
  low.slice(0, 3).forEach(m => todo.push(`<a class="li" href="#stock"><span class="tbadge none">${qtyAt(m)}</span><span class="l"><b>${esc(m.nombre)}</b><span>Reponer en ${esc(ubic.nombre)} · mínimo ${m.min}</span></span>${icon.go}</a>`));
  if (pend.length) todo.push(`<a class="li" href="#gastos"><span class="tbadge none">${pend.length}</span><span class="l"><b>Gastos por entregar</b><span>${eur(pend.reduce((s, g) => s + g.importe, 0))} sin presentar</span></span>${icon.go}</a>`);
  if (pedidos.length) todo.push(`<a class="li" href="#horas"><span class="tbadge none">${pedidos.length}</span><span class="l"><b>Descanso pedido</b><span>Esperando aprobación: ${pedidos.map(x => dayLabel(x.fecha)).join(', ')}</span></span>${icon.go}</a>`);
  return `
  <div class="intro">
    <div class="stack" style="gap:6px">
      <span class="eyebrow">${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}</span>
      <div class="title-row"><h1>Hola, ${esc(S.ajustes.nombre)}. <em>${cai.length ? cai.length + ' caídas' : 'Todo en orden'}</em> ${cai.length ? 'abiertas.' : ''}</h1></div>
    </div>
    <img src="img/hoopo-abubilla.png" alt="">
  </div>
  <div class="kpis">
    <a class="card kpi" href="#gastos"><span class="eyebrow">Te deben</span><span class="v">${eur(teDeben())}</span><span class="s">Gastos sin cobrar</span></a>
    <a class="card kpi ${low.length ? 'alert' : ''}" href="#stock"><span class="eyebrow">Reponer</span><span class="v">${low.length}</span><span class="s">en ${esc(ubic.nombre)}</span></a>
    <a class="card kpi" href="#horas"><span class="eyebrow">Bolsa de descanso</span><span class="v">${fmtMin(b)}</span><span class="s">Horas extra compensadas</span></a>
    <a class="card kpi ${cai.length ? 'alert' : ''}" href="#mapa"><span class="eyebrow">Sin servicio</span><span class="v">${cai.length}</span><span class="s">${esc(S.inc.titulo || 'Sin incidencia')}</span></a>
  </div>
  <section class="stack">
    <h2 class="sec">Pendiente</h2>
    <div class="card list">${todo.join('') || '<div class="empty"><b>Nada pendiente</b>Cuando haya caídas, material por reponer o gastos sin entregar, aparecerán aquí.</div>'}</div>
  </section>
  <section class="stack">
    <h2 class="sec">Herramientas</h2>
    <div class="modgrid">
      <a class="card mod" href="#gastos"><span class="ic">${icon.gastos}</span><span><h3>Gastos</h3><p>Dietas, comisiones, guardias, parking y zona azul, mes a mes.</p></span><span class="go">${icon.go}</span></a>
      <a class="card mod" href="#stock"><span class="ic">${icon.stock}</span><span><h3>Stock</h3><p>Almacén y furgonetas: entradas, salidas y qué hay que reponer.</p></span><span class="go">${icon.go}</span></a>
      <a class="card mod" href="#horas"><span class="ic">${icon.horas}</span><span><h3>Horas extra</h3><p>Intervenciones de guardia con su factor y la bolsa de descanso.</p></span><span class="go">${icon.go}</span></a>
      <a class="card mod" href="#mapa"><span class="ic">${icon.mapa}</span><span><h3>Mapa de caídas</h3><p>Pega el aviso, ubica a los clientes y encuentra la zona del corte.</p></span><span class="go">${icon.go}</span></a>
    </div>
  </section>
  <p class="note">Esta es la <b>versión de prueba</b> de la web unificada. Usa datos de ejemplo que se guardan solo en este navegador. Las apps de siempre, con los datos reales, siguen en <a href="../">la app unificada</a>.</p>`;
};

/* ---------- Gastos ---------- */
R.gastos = () => {
  const months = Array.from(new Set([monthOf(today()), ...S.gastos.map(g => monthOf(g.fecha))])).sort().reverse();
  if (!months.includes(S.ui.mes)) S.ui.mes = months[0];
  const del = S.gastos.filter(g => monthOf(g.fecha) === S.ui.mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const pend = S.gastos.filter(g => g.estado === 'pendiente'), pres = S.gastos.filter(g => g.estado === 'presentado');
  const sum = a => a.reduce((s, g) => s + g.importe, 0);
  const byDay = {}; del.forEach(g => (byDay[g.fecha] = byDay[g.fecha] || []).push(g));
  const porConcepto = {}; del.forEach(g => porConcepto[g.concepto] = (porConcepto[g.concepto] || 0) + g.importe);
  return `
  <div class="hero-ink">
    <span class="eyebrow">Te deben</span>
    <span class="big">${eur(teDeben())}</span>
    <div class="split"><div><span>Por entregar</span><b>${eur(sum(pend))}</b></div><div><span>Entregado, esperando</span><b>${eur(sum(pres))}</b></div></div>
    <div class="wraprow" style="position:relative;z-index:1">
      <button class="btn red sm" data-act="entregar" ${pend.length ? '' : 'disabled'}>Entregar lo pendiente</button>
      <button class="btn ghost sm" data-act="cobrar" ${pres.length ? '' : 'disabled'}>Me han pagado</button>
      <button class="btn ghost sm" data-act="resumen">Copiar resumen</button>
    </div>
  </div>
  <div class="chips" role="group" aria-label="Mes">${months.map(m => `<button class="chip" data-mes="${m}" aria-pressed="${m === S.ui.mes}">${monthShort(m)} <small>${eur(sum(S.gastos.filter(g => monthOf(g.fecha) === m)))}</small></button>`).join('')}</div>
  <div class="title-row"><h1 style="font-size:32px">${monthLabel(S.ui.mes).replace(/^./, c => c.toUpperCase())}</h1><span class="muted">${del.length} gastos · ${eur(sum(del))}</span></div>
  ${Object.keys(porConcepto).length ? `<div class="wraprow">${Object.entries(porConcepto).map(([k, v]) => `<span class="pill line">${esc(k)} · ${eur(v)}</span>`).join('')}</div>` : ''}
  <div class="card list">${Object.keys(byDay).length ? Object.entries(byDay).map(([d, arr]) => `<div class="dayhead">${dayLabel(d)}</div>` + arr.map(g => `
      <button class="li" data-gasto="${g.id}"><span class="l"><b>${esc(g.concepto)}</b><span>${esc(g.nota || (g.unidades ? Object.entries(g.unidades).filter(([, n]) => n).map(([k, n]) => `${n} × ${k}`).join(', ') : ''))}</span></span>
      <span class="r"><b>${eur(g.importe)}</b><span class="pill ${ESTADOS[g.estado].c}">${ESTADOS[g.estado].t}</span></span></button>`).join('')).join('')
    : '<div class="empty"><b>Sin gastos este mes</b>Pulsa «Añadir gasto» cuando pagues una dieta, un parking o la zona azul.</div>'}</div>
  <button class="fab" data-act="nuevo-gasto">+ Añadir gasto</button>`;
};
A.gastos = v => {
  $$('[data-mes]', v).forEach(b => b.onclick = () => { S.ui.mes = b.dataset.mes; save(); render(); });
  $$('[data-gasto]', v).forEach(b => b.onclick = () => gastoSheet(S.gastos.find(g => g.id === b.dataset.gasto)));
  $('[data-act="nuevo-gasto"]', v).onclick = () => gastoSheet(null);
  $('[data-act="entregar"]', v).onclick = () => { const n = S.gastos.filter(g => g.estado === 'pendiente').length; S.gastos.forEach(g => { if (g.estado === 'pendiente') g.estado = 'presentado'; }); save(); render(); toast(`${n} gastos marcados como entregados.`); };
  $('[data-act="cobrar"]', v).onclick = () => { const n = S.gastos.filter(g => g.estado === 'presentado').length; S.gastos.forEach(g => { if (g.estado === 'presentado') g.estado = 'cobrado'; }); save(); render(); toast(`${n} gastos marcados como cobrados.`); };
  $('[data-act="resumen"]', v).onclick = () => {
    const arr = S.gastos.filter(g => g.estado !== 'cobrado').sort((a, b) => a.fecha.localeCompare(b.fecha));
    const txt = `Gastos de ${S.ajustes.nombre} pendientes de cobro\n` + arr.map(g => `• ${g.fecha.split('-').reverse().join('/')} ${g.concepto}${g.nota ? ' (' + g.nota + ')' : ''}: ${eur(g.importe)}`).join('\n') + `\nTotal: ${eur(teDeben())}`;
    copy(txt);
  };
};
function gastoSheet(g) {
  const isNew = !g; g = g ? { ...g, unidades: { ...(g.unidades || {}) } } : { id: uid(), fecha: today(), concepto: 'Dieta', importe: 0, estado: 'pendiente', nota: '', unidades: {} };
  const draw = root => {
    const c = CONCEPTOS.find(x => x.nombre === g.concepto) || CONCEPTOS[0];
    $('#gExtra', root).innerHTML = c.unidades
      ? c.unidades.map(u => `<div class="counter"><span><b>${u.nombre}</b> <span class="muted">· ${eur(u.precio)}</span></span><span class="qty"><button type="button" data-u="${u.nombre}" data-d="-1" aria-label="Quitar">−</button><output>${g.unidades[u.nombre] || 0}</output><button type="button" data-u="${u.nombre}" data-d="1" aria-label="Añadir">+</button></span></div>`).join('')
      : (c.rapidos.length ? `<div class="wraprow">${c.rapidos.map(r => `<button type="button" class="chip" data-rap="${r}">${eur(r)}</button>`).join('')}</div>` : '');
    $('#gImp', root).readOnly = !!c.unidades;
    if (c.unidades) { g.importe = c.unidades.reduce((s, u) => s + (g.unidades[u.nombre] || 0) * u.precio, 0); $('#gImp', root).value = String(g.importe).replace('.', ','); }
    $$('[data-u]', root).forEach(b => b.onclick = () => { g.unidades[b.dataset.u] = Math.max(0, (g.unidades[b.dataset.u] || 0) + Number(b.dataset.d)); draw(root); });
    $$('[data-rap]', root).forEach(b => b.onclick = () => { $('#gImp', root).value = String(b.dataset.rap).replace('.', ','); });
  };
  sheet(`
    <div class="between"><h2>${isNew ? 'Nuevo gasto' : 'Editar gasto'}</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><span class="lab">Concepto</span><div class="seg wrapseg" id="gCon">${CONCEPTOS.map(c => `<button type="button" data-v="${c.nombre}" aria-pressed="${c.nombre === g.concepto}">${c.nombre}</button>`).join('')}</div></div>
    <div id="gExtra"></div>
    <div class="two"><div class="f"><label for="gFecha">Fecha</label><input type="date" id="gFecha" value="${g.fecha}"></div>
    <div class="f"><label for="gImp">Importe (€)</label><input id="gImp" inputmode="decimal" value="${g.importe ? String(g.importe).replace('.', ',') : ''}" placeholder="0,00"></div></div>
    <div class="f"><label for="gNota">Nota</label><input id="gNota" value="${esc(g.nota)}" placeholder="Dónde o para qué"></div>
    <div class="f"><span class="lab">Estado</span><div class="seg" id="gEst">${Object.entries(ESTADOS).map(([k, e]) => `<button type="button" data-v="${k}" aria-pressed="${k === g.estado}">${e.t}</button>`).join('')}</div></div>
    <p class="err" id="gErr" hidden></p>
    <div class="acts">${isNew ? '' : '<button class="btn danger" type="button" id="gDel">Borrar</button>'}<span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="gOk">Guardar</button></div>`,
    root => {
      draw(root);
      segBind(root, '#gCon', v => { g.concepto = v; g.unidades = {}; if (!CONCEPTOS.find(c => c.nombre === v).unidades) { g.importe = 0; $('#gImp', root).value = ''; } draw(root); });
      segBind(root, '#gEst');
      $('#gOk', root).onclick = () => {
        const imp = round2(parseNum($('#gImp', root).value));
        if (!(imp > 0)) { const e = $('#gErr', root); e.textContent = 'Pon un importe mayor que 0.'; e.hidden = false; return; }
        const c = CONCEPTOS.find(x => x.nombre === g.concepto);
        const out = { id: g.id, fecha: $('#gFecha', root).value || today(), concepto: g.concepto, importe: imp, estado: segVal(root, '#gEst'), nota: $('#gNota', root).value.trim() };
        if (c.unidades) out.unidades = g.unidades;
        const i = S.gastos.findIndex(x => x.id === g.id); if (i >= 0) S.gastos[i] = out; else S.gastos.push(out);
        S.ui.mes = monthOf(out.fecha); save(); closeSheet(); render(); toast(isNew ? 'Gasto añadido.' : 'Gasto guardado.');
      };
      const d = $('#gDel', root); if (d) d.onclick = () => {
        if (d.dataset.sure) { S.gastos = S.gastos.filter(x => x.id !== g.id); save(); closeSheet(); render(); toast('Gasto borrado.'); }
        else { d.dataset.sure = '1'; d.textContent = 'Pulsa otra vez para borrar'; }
      };
    });
}

/* ---------- Stock ---------- */
R.stock = () => {
  const u = S.ui.ubic, q = S.ui.q.trim().toLowerCase();
  let items = S.materiales.filter(m => (S.ui.fam === 'all' || m.familia === S.ui.fam) && (!q || m.nombre.toLowerCase().includes(q)) && (!S.ui.soloReponer || qtyAt(m) <= m.min));
  items.sort((a, b) => Number(qtyAt(b) <= b.min) - Number(qtyAt(a) <= a.min));
  const low = lowItems(), total = S.materiales.reduce((s, m) => s + qtyAt(m), 0);
  const movs = S.movs.filter(x => x.ubic === u).sort((a, b) => b.ts - a.ts).slice(0, 8);
  const fams = FAMILIAS.filter(f => S.materiales.some(m => m.familia === f.key));
  return `
  <div class="chips" role="group" aria-label="Ubicación">${S.ubicaciones.map(x => `<button class="chip" data-ubic="${x.id}" aria-pressed="${x.id === u}">${esc(x.nombre)} <small>${lowItems(x.id).length ? lowItems(x.id).length + ' reponer' : ''}</small></button>`).join('')}</div>
  <div class="kpis">
    <div class="card kpi"><span class="eyebrow">Materiales</span><span class="v">${S.materiales.length}</span><span class="s">${total.toLocaleString('es-ES')} unidades</span></div>
    <button class="card kpi ${low.length ? 'alert' : ''}" data-act="solo-reponer" style="text-align:left;font:inherit;color:inherit"><span class="eyebrow">Reponer</span><span class="v">${low.length}</span><span class="s">${S.ui.soloReponer ? 'Mostrando solo estos · ver todo' : 'Ver solo lo que falta'}</span></button>
  </div>
  <input class="search" id="q" type="search" placeholder="Buscar material, router, latiguillo…" value="${esc(S.ui.q)}" aria-label="Buscar material">
  <div class="chips" role="group" aria-label="Familia"><button class="chip" data-fam="all" aria-pressed="${S.ui.fam === 'all'}">Todas</button>${fams.map(f => `<button class="chip" data-fam="${f.key}" aria-pressed="${S.ui.fam === f.key}">${f.label}</button>`).join('')}</div>
  <div class="card" id="items">${items.length ? items.map(m => `
    <div class="item ${qtyAt(m) <= m.min ? 'low' : ''}"><div class="l"><b>${esc(m.nombre)}</b><span>${famLabel(m.familia)} · mínimo ${m.min}${qtyAt(m) <= m.min ? ' · <span class="rep">Reponer</span>' : ''}</span></div>
    <div class="qty"><button type="button" data-mov="${m.id}" data-d="-1" aria-label="Salida de ${esc(m.nombre)}">−</button><output>${qtyAt(m)}</output><button type="button" data-mov="${m.id}" data-d="1" aria-label="Entrada de ${esc(m.nombre)}">+</button></div></div>`).join('')
    : '<div class="empty"><b>No hay materiales aquí</b>Cambia el filtro o añade un material nuevo.</div>'}</div>
  <section class="stack"><h2 class="sec">Últimos movimientos</h2>
  <div class="card list">${movs.length ? movs.map(x => { const m = S.materiales.find(k => k.id === x.mat); const d = new Date(x.ts); return `<div class="li"><span class="l"><b>${esc(m ? m.nombre : 'Material borrado')}</b><span>${d.getDate()}/${d.getMonth() + 1} ${pad(d.getHours())}:${pad(d.getMinutes())}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span><span class="r"><b class="${x.delta > 0 ? 'mov-in' : 'mov-out'}">${x.delta > 0 ? '+' : '−'}${Math.abs(x.delta)}</b></span></div>`; }).join('')
    : '<div class="empty">Todavía no hay entradas ni salidas en esta ubicación.</div>'}</div></section>
  <button class="fab" data-act="nuevo-mat">+ Material</button>`;
};
A.stock = v => {
  $$('[data-ubic]', v).forEach(b => b.onclick = () => { S.ui.ubic = b.dataset.ubic; save(); render(); });
  $$('[data-fam]', v).forEach(b => b.onclick = () => { S.ui.fam = b.dataset.fam; save(); render(); });
  $('[data-act="solo-reponer"]', v).onclick = () => { S.ui.soloReponer = !S.ui.soloReponer; save(); render(); };
  const q = $('#q', v); q.oninput = () => { S.ui.q = q.value; const pos = q.selectionStart; render(); const n = $('#q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
  $$('[data-mov]', v).forEach(b => b.onclick = () => movSheet(S.materiales.find(m => m.id === b.dataset.mov), Number(b.dataset.d)));
  $('[data-act="nuevo-mat"]', v).onclick = matSheet;
};
function movSheet(m, dir) {
  const u = S.ubicaciones.find(x => x.id === S.ui.ubic);
  sheet(`
    <div class="between"><h2>${dir > 0 ? 'Entrada' : 'Salida'}</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <p><b>${esc(m.nombre)}</b> <span class="muted">· ${esc(u.nombre)} · hay ${qtyAt(m)}</span></p>
    <div class="f"><span class="lab">Movimiento</span><div class="seg" id="mDir"><button type="button" data-v="1" aria-pressed="${dir > 0}">Entrada</button><button type="button" data-v="-1" aria-pressed="${dir < 0}">Salida</button></div></div>
    <div class="two"><div class="f"><label for="mCant">Cantidad</label><input id="mCant" type="number" inputmode="numeric" min="1" value="1"></div>
    <div class="f"><label for="mDest">${dir > 0 ? 'Viene de' : 'Pasa a'}</label><select id="mDest"><option value="">Cliente / proveedor</option>${S.ubicaciones.filter(x => x.id !== u.id).map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></div></div>
    <div class="f"><label for="mNota">Nota</label><input id="mNota" placeholder="OT, cliente o motivo"></div>
    <p class="err" id="mErr" hidden></p>
    <div class="acts"><span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="mOk">Guardar</button></div>`,
    root => {
      segBind(root, '#mDir', v => { $('label[for="mDest"]', root).textContent = v === '1' ? 'Viene de' : 'Pasa a'; });
      $('#mOk', root).onclick = () => {
        const d = Number(segVal(root, '#mDir')), n = Math.round(parseNum($('#mCant', root).value)), dest = $('#mDest', root).value, nota = $('#mNota', root).value.trim();
        const e = $('#mErr', root);
        if (!(n > 0)) { e.textContent = 'La cantidad tiene que ser 1 o más.'; e.hidden = false; return; }
        if (d < 0 && n > qtyAt(m)) { e.textContent = `Solo hay ${qtyAt(m)} en ${u.nombre}.`; e.hidden = false; return; }
        if (d > 0 && dest && n > qtyAt(m, dest)) { e.textContent = `En ${S.ubicaciones.find(x => x.id === dest).nombre} solo hay ${qtyAt(m, dest)}.`; e.hidden = false; return; }
        m.qty[u.id] = qtyAt(m) + d * n;
        const destName = dest ? S.ubicaciones.find(x => x.id === dest).nombre : '';
        S.movs.push({ id: uid(), ts: Date.now(), ubic: u.id, mat: m.id, delta: d * n, nota: [destName && (d > 0 ? 'De ' : 'A ') + destName, nota].filter(Boolean).join(' · ') });
        if (dest) { m.qty[dest] = qtyAt(m, dest) - d * n; S.movs.push({ id: uid(), ts: Date.now(), ubic: dest, mat: m.id, delta: -d * n, nota: (d > 0 ? 'A ' : 'De ') + u.nombre }); }
        save(); closeSheet(); render(); toast(`${d > 0 ? 'Entrada' : 'Salida'} de ${n} guardada.`);
      };
    });
}
function matSheet() {
  sheet(`
    <div class="between"><h2>Nuevo material</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><label for="nNom">Nombre</label><input id="nNom" placeholder="Ej. Latiguillo SC/APC 5 m"></div>
    <div class="two"><div class="f"><label for="nFam">Familia</label><select id="nFam">${FAMILIAS.map(f => `<option value="${f.key}">${f.label}</option>`).join('')}</select></div>
    <div class="f"><label for="nMin">Mínimo</label><input id="nMin" type="number" inputmode="numeric" min="0" value="2"></div></div>
    <div class="f"><label for="nQty">Cantidad inicial en ${esc(S.ubicaciones.find(x => x.id === S.ui.ubic).nombre)}</label><input id="nQty" type="number" inputmode="numeric" min="0" value="0"></div>
    <p class="err" id="nErr" hidden></p>
    <div class="acts"><span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="nOk">Añadir</button></div>`,
    root => {
      $('#nOk', root).onclick = () => {
        const nombre = $('#nNom', root).value.trim(); if (!nombre) { const e = $('#nErr', root); e.textContent = 'Ponle un nombre.'; e.hidden = false; return; }
        const qty = {}; S.ubicaciones.forEach(x => qty[x.id] = 0); qty[S.ui.ubic] = Math.max(0, Math.round(parseNum($('#nQty', root).value)));
        S.materiales.push({ id: uid(), nombre, familia: $('#nFam', root).value, min: Math.max(0, Math.round(parseNum($('#nMin', root).value))), qty });
        save(); closeSheet(); render(); toast('Material añadido.');
      };
    });
}

/* ---------- Horas extra ---------- */
R.horas = () => {
  const months = Array.from(new Set([monthOf(today()), ...S.ints.map(i => monthOf(i.fecha)), ...S.descs.map(d => monthOf(d.fecha))])).sort().reverse();
  if (!months.includes(S.ui.hmes)) S.ui.hmes = months[0];
  const ints = S.ints.filter(i => monthOf(i.fecha) === S.ui.hmes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const descs = S.descs.filter(d => monthOf(d.fecha) === S.ui.hmes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const b = bolsa(), pedidos = S.descs.filter(d => d.estado === 'pedido').reduce((s, d) => s + d.min, 0);
  const mesReal = ints.reduce((s, i) => s + compMin(i).real, 0), mesComp = ints.reduce((s, i) => s + compMin(i).comp, 0);
  const aj = S.ajustes, f = n => String(n).replace('.', ',');
  return `
  <div class="hero-ink">
    <span class="eyebrow">Tu bolsa de descanso</span>
    <span class="big ${b < 0 ? 'neg' : ''}">${fmtMin(b)}</span>
    <div class="split"><div><span>Pedido, sin aprobar</span><b>${fmtMin(pedidos)}</b></div><div><span>${monthLabel(S.ui.hmes)}</span><b>${fmtMin(mesComp)}</b></div></div>
    <div class="wraprow" style="position:relative;z-index:1"><button class="btn red sm" data-act="nueva-int">+ Intervención</button><button class="btn ghost sm" data-act="pedir">Pedir descanso</button></div>
  </div>
  <div class="chips" role="group" aria-label="Mes">${months.map(m => `<button class="chip" data-hmes="${m}" aria-pressed="${m === S.ui.hmes}">${monthShort(m)}</button>`).join('')}</div>
  <p class="hint">Factores: ×${f(aj.f_dia)} de 8:00 a 21:00, ×${f(aj.f_noche)} de 21:00 a 24:00 y ×${f(aj.f_madrugada)} de 0:00 a 8:00. Se cambian en Ajustes.</p>
  <section class="stack"><div class="between"><h2 class="sec">Intervenciones</h2><span class="muted mono" style="font-size:13px">${fmtMin(mesReal)} reales → ${fmtMin(mesComp)}</span></div>
  <div class="card list">${ints.length ? ints.map(i => { const c = compMin(i); return `<button class="li" data-int="${i.id}"><span class="l"><b>${esc(i.ot || 'Sin OT')} · ${i.ini}–${i.fin}</b><span>${dayLabel(i.fecha)}${i.nota ? ' · ' + esc(i.nota) : ''}</span></span><span class="r"><b>+${fmtMin(c.comp)}</b><span class="pill line">${fmtMin(c.real)} reales</span></span></button>`; }).join('')
    : '<div class="empty"><b>Sin intervenciones</b>Apunta cada salida de guardia con su hora de inicio y fin.</div>'}</div></section>
  <section class="stack"><h2 class="sec">Descansos</h2>
  <div class="card list">${descs.length ? descs.map(d => `<button class="li" data-desc="${d.id}"><span class="l"><b>${dayLabel(d.fecha)}</b><span>${esc(d.nota || 'Descanso')}</span></span><span class="r"><b>−${fmtMin(d.min)}</b><span class="pill ${d.estado === 'aprobado' ? 'ok' : 'pend'}">${d.estado === 'aprobado' ? 'Aprobado' : 'Pedido'}</span></span></button>`).join('')
    : '<div class="empty">No hay descansos este mes.</div>'}</div></section>`;
};
A.horas = v => {
  $$('[data-hmes]', v).forEach(b => b.onclick = () => { S.ui.hmes = b.dataset.hmes; save(); render(); });
  $('[data-act="nueva-int"]', v).onclick = () => intSheet(null);
  $('[data-act="pedir"]', v).onclick = () => descSheet(null);
  $$('[data-int]', v).forEach(b => b.onclick = () => intSheet(S.ints.find(i => i.id === b.dataset.int)));
  $$('[data-desc]', v).forEach(b => b.onclick = () => descSheet(S.descs.find(i => i.id === b.dataset.desc)));
};
function intSheet(it) {
  const isNew = !it; it = it ? { ...it } : { id: uid(), fecha: today(), ini: '21:00', fin: '23:00', ot: '', nota: '' };
  sheet(`
    <div class="between"><h2>${isNew ? 'Nueva intervención' : 'Editar intervención'}</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><label for="iFecha">Fecha</label><input type="date" id="iFecha" value="${it.fecha}"></div>
    <div class="two"><div class="f"><label for="iIni">Inicio</label><input type="time" id="iIni" value="${it.ini}"></div><div class="f"><label for="iFin">Fin</label><input type="time" id="iFin" value="${it.fin}"></div></div>
    <p class="hint mono" id="iCalc"></p>
    <div class="two"><div class="f"><label for="iOt">OT / ticket</label><input id="iOt" value="${esc(it.ot)}" placeholder="OT-0000"></div><div class="f"><label for="iNota">Nota</label><input id="iNota" value="${esc(it.nota)}" placeholder="Qué pasó"></div></div>
    <div class="acts">${isNew ? '' : '<button class="btn danger" type="button" id="iDel">Borrar</button>'}<span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="iOk">Guardar</button></div>`,
    root => {
      const calc = () => { const c = compMin({ ini: $('#iIni', root).value, fin: $('#iFin', root).value }); $('#iCalc', root).textContent = `${fmtMin(c.real)} reales → ${fmtMin(c.comp)} a tu bolsa${hhmmToMin($('#iFin', root).value) <= hhmmToMin($('#iIni', root).value) ? ' (acaba al día siguiente)' : ''}`; };
      ['#iIni', '#iFin'].forEach(s => $(s, root).oninput = calc); calc();
      $('#iOk', root).onclick = () => {
        const out = { id: it.id, fecha: $('#iFecha', root).value || today(), ini: $('#iIni', root).value || '00:00', fin: $('#iFin', root).value || '00:00', ot: $('#iOt', root).value.trim(), nota: $('#iNota', root).value.trim() };
        const i = S.ints.findIndex(x => x.id === it.id); if (i >= 0) S.ints[i] = out; else S.ints.push(out);
        S.ui.hmes = monthOf(out.fecha); save(); closeSheet(); render(); toast('Intervención guardada.');
      };
      const d = $('#iDel', root); if (d) d.onclick = () => { if (d.dataset.sure) { S.ints = S.ints.filter(x => x.id !== it.id); save(); closeSheet(); render(); toast('Intervención borrada.'); } else { d.dataset.sure = '1'; d.textContent = 'Pulsa otra vez para borrar'; } };
    });
}
function descSheet(ds) {
  const isNew = !ds; ds = ds ? { ...ds } : { id: uid(), fecha: addDays(1), min: 240, estado: 'pedido', nota: '' };
  sheet(`
    <div class="between"><h2>${isNew ? 'Pedir descanso' : 'Descanso'}</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="two"><div class="f"><label for="dFecha">Día</label><input type="date" id="dFecha" value="${ds.fecha}"></div>
    <div class="f"><label for="dHoras">Horas</label><input id="dHoras" inputmode="decimal" value="${String(ds.min / 60).replace('.', ',')}"></div></div>
    <div class="f"><label for="dNota">Nota</label><input id="dNota" value="${esc(ds.nota)}" placeholder="Mañana, tarde, día completo…"></div>
    <div class="f"><span class="lab">Estado</span><div class="seg" id="dEst"><button type="button" data-v="pedido" aria-pressed="${ds.estado === 'pedido'}">Pedido</button><button type="button" data-v="aprobado" aria-pressed="${ds.estado === 'aprobado'}">Aprobado</button></div><span class="hint">En la versión real lo aprueba el responsable. Aquí puedes probar los dos estados.</span></div>
    <div class="acts">${isNew ? '' : '<button class="btn danger" type="button" id="dDel">Borrar</button>'}<span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="dOk">Guardar</button></div>`,
    root => {
      segBind(root, '#dEst');
      $('#dOk', root).onclick = () => {
        const out = { id: ds.id, fecha: $('#dFecha', root).value || today(), min: Math.max(15, Math.round(parseNum($('#dHoras', root).value) * 60)), estado: segVal(root, '#dEst'), nota: $('#dNota', root).value.trim() };
        const i = S.descs.findIndex(x => x.id === ds.id); if (i >= 0) S.descs[i] = out; else S.descs.push(out);
        S.ui.hmes = monthOf(out.fecha); save(); closeSheet(); render(); toast(isNew ? 'Descanso pedido.' : 'Descanso guardado.');
      };
      const d = $('#dDel', root); if (d) d.onclick = () => { if (d.dataset.sure) { S.descs = S.descs.filter(x => x.id !== ds.id); save(); closeSheet(); render(); toast('Descanso borrado.'); } else { d.dataset.sure = '1'; d.textContent = 'Pulsa otra vez para borrar'; } };
    });
}

/* ---------- Mapa de caídas ---------- */
let placing = null; // id del punto que se está colocando en el mapa
R.mapa = () => {
  const inc = S.inc, pts = inc.points, an = analisis(), sin = pts.filter(p => !hasLL(p));
  return `
  <div class="title-row"><div class="stack" style="gap:4px"><span class="eyebrow">${esc(inc.ref || 'Sin referencia')} · ${esc(inc.municipio || 'Sin municipio')}</span><h1 style="font-size:32px">${esc(inc.titulo || 'Incidencia sin título')}</h1></div>
  <div class="wraprow"><button class="btn ghost sm" data-act="editar-inc">Editar</button><button class="btn ghost sm" data-act="nueva-inc">Nueva incidencia</button></div></div>
  <div class="kpis">
    <div class="card kpi alert"><span class="eyebrow">Sin servicio</span><span class="v">${caidos().length}</span><span class="s">de ${pts.length} puntos</span></div>
    <div class="card kpi"><span class="eyebrow">Radio de la caída</span><span class="v">${an ? fmtM(an.radio) : '—'}</span><span class="s">${an ? 'desde el centro de las caídas' : 'Ubica al menos un caído'}</span></div>
    <div class="card kpi"><span class="eyebrow">CTO más cercana</span><span class="v">${an && an.cto ? esc(an.cto.p.nombre) : '—'}</span><span class="s">${an && an.cto ? 'a ' + fmtM(an.cto.d) + ' del centro' : 'Sin CTO ubicada'}</span></div>
    <div class="card kpi ${sin.length ? 'alert' : ''}"><span class="eyebrow">Sin ubicar</span><span class="v">${sin.length}</span><span class="s">${sin.length ? 'Pulsa «Ubicar» en la lista' : 'Todos en el mapa'}</span></div>
  </div>
  <div class="mapbox"><div id="map" aria-label="Mapa de la incidencia"></div>
    <div class="mapctl"><button class="btn sm" data-act="encuadrar">Encuadrar</button></div>
    ${placing ? `<div class="mapbanner">Toca el mapa donde está <b>${esc((pts.find(p => p.id === placing) || {}).nombre || 'el punto')}</b><button class="btn ghost sm" data-act="cancelar-pin" style="color:#fff;border-color:rgba(255,255,255,.35)">Cancelar</button></div>` : ''}
  </div>
  <div class="legend"><span><i style="background:var(--accent)"></i>Sin servicio</span><span><i style="background:var(--servicio)"></i>Con servicio</span><span><i style="background:var(--cto);border-radius:3px"></i>CTO / caja</span><span><i style="background:var(--ink)"></i>Centro de las caídas</span></div>
  <section class="stack"><div class="between"><h2 class="sec">Clientes y puntos</h2><div class="wraprow"><button class="btn sm" data-act="pegar">Pegar aviso</button><button class="btn ghost sm" data-act="nuevo-punto">+ Punto</button><button class="btn ghost sm" data-act="copiar-lista">Copiar lista</button></div></div>
  <div class="card list">${pts.length ? pts.map((p, i) => `
    <div class="li"><span class="tbadge ${hasLL(p) ? p.tipo : 'none'}">${i + 1}</span><span class="l"><b>${esc(p.nombre || 'Sin nombre')}</b><span>${esc(p.direccion || 'Sin dirección')}${p.telefono ? ' · ' + esc(p.telefono) : ''}${p.notas ? ' · ' + esc(p.notas) : ''}</span></span>
    <span class="r"><span class="pill ${p.tipo === 'caido' ? 'red' : 'line'}">${TIPOS[p.tipo]}</span><span class="row" style="gap:6px">${hasLL(p) ? '' : `<button class="btn sm red" data-ubicar="${p.id}">Ubicar</button>`}<button class="btn ghost sm" data-punto="${p.id}">Editar</button></span></span></div>`).join('')
    : '<div class="empty"><b>Sin puntos</b>Pega el texto del aviso y la web saca nombre, dirección y teléfono de cada cliente.</div>'}</div></section>`;
};
A.mapa = v => {
  const pts = S.inc.points;
  map = L.map($('#map', v), { zoomControl: true, maxZoom: 20 }).setView([36.7466, -3.518], 16);
  L.tileLayer('https://www.ign.es/wmts/ign-base?service=WMTS&request=GetTile&version=1.0.0&Format=image/jpeg&layer=IGNBaseTodo&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}', { maxZoom: 20, maxNativeZoom: 19, attribution: '© IGN / CNIG (CC BY 4.0) · CartoCiudad' }).addTo(map);
  const an = analisis();
  if (an) {
    L.circle([an.centro.lat, an.centro.lng], { radius: an.radio, color: '#D91628', weight: 2, dashArray: '6 6', fillColor: '#D91628', fillOpacity: .08 }).addTo(map);
    L.marker([an.centro.lat, an.centro.lng], { icon: L.divIcon({ className: '', html: '<div class="centro">+</div>', iconSize: [24, 24], iconAnchor: [12, 12] }), title: 'Centro de las caídas' }).addTo(map);
  }
  pts.forEach((p, i) => {
    if (!hasLL(p)) return;
    const mk = L.marker([p.lat, p.lng], { draggable: true, icon: L.divIcon({ className: '', html: `<div class="pin ${p.tipo}">${i + 1}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).addTo(map);
    mk.bindPopup(`<b>${esc(p.nombre)}</b><br>${esc(p.direccion)}${p.telefono ? `<br>${esc(p.telefono)}` : ''}<br><small>Arrástralo para recolocarlo</small>`);
    mk.on('dragend', e => { const ll = e.target.getLatLng(); p.lat = round6(ll.lat); p.lng = round6(ll.lng); save(); render(); toast('Punto recolocado.'); });
  });
  fit(false);
  map.on('click', e => {
    if (!placing) return;
    const p = pts.find(x => x.id === placing); placing = null;
    if (p) { p.lat = round6(e.latlng.lat); p.lng = round6(e.latlng.lng); save(); toast(`${p.nombre || 'Punto'} ubicado.`); }
    render();
  });
  const on = (act, fn) => { const b = $(`[data-act="${act}"]`, v); if (b) b.onclick = fn; };
  on('encuadrar', () => fit(true));
  on('cancelar-pin', () => { placing = null; render(); });
  on('pegar', pegarSheet);
  on('nuevo-punto', () => puntoSheet(null));
  on('editar-inc', incSheet);
  on('nueva-inc', () => { const b = $('[data-act="nueva-inc"]', v); if (b.dataset.sure) { S.inc = { titulo: 'Nueva incidencia', municipio: S.inc.municipio, ref: '', fecha: today(), points: [] }; save(); render(); toast('Incidencia nueva en blanco.'); } else { b.dataset.sure = '1'; b.textContent = '¿Seguro? Se borra la actual'; } });
  on('copiar-lista', () => {
    const a = analisis();
    const txt = `${S.inc.titulo} (${S.inc.municipio}${S.inc.ref ? ', ' + S.inc.ref : ''})\n` + pts.map((p, i) => `${i + 1}. ${p.nombre} · ${TIPOS[p.tipo]} · ${p.direccion}${p.telefono ? ' · ' + p.telefono : ''}${hasLL(p) ? ` · https://maps.google.com/?q=${p.lat},${p.lng}` : ' · sin ubicar'}`).join('\n') + (a ? `\nCentro de las caídas: https://maps.google.com/?q=${a.centro.lat.toFixed(6)},${a.centro.lng.toFixed(6)} · radio ${fmtM(a.radio)}` : '');
    copy(txt);
  });
  $$('[data-ubicar]', v).forEach(b => b.onclick = () => ubicar(S.inc.points.find(p => p.id === b.dataset.ubicar), b));
  $$('[data-punto]', v).forEach(b => b.onclick = () => puntoSheet(S.inc.points.find(p => p.id === b.dataset.punto)));
};
const round6 = n => Math.round(n * 1e6) / 1e6;
function fit(animate) {
  if (!map) return;
  const ll = S.inc.points.filter(hasLL).map(p => [p.lat, p.lng]);
  if (ll.length > 1) map.fitBounds(ll, { padding: [40, 40], maxZoom: 18, animate });
  else if (ll.length === 1) map.setView(ll[0], 17, { animate });
}

/* Geocodificación: CartoCiudad (IGN) y, si no encuentra, OpenStreetMap. Si ninguno, se coloca a mano en el mapa. */
let jsonpSeq = 0;
function jsonp(url, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const cb = '__cc' + (++jsonpSeq), sc = document.createElement('script'); let done = false;
    const finish = (err, data) => { if (done) return; done = true; clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); err ? reject(err) : resolve(data); };
    window[cb] = d => finish(null, d);
    const t = setTimeout(() => finish(new Error('timeout')), timeout);
    sc.onerror = () => finish(new Error('network'));
    sc.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
    document.head.appendChild(sc);
  });
}
async function geocode(dir, muni) {
  const q = [dir, muni].filter(Boolean).join(', ');
  try {
    const r = await jsonp(`https://www.cartociudad.es/geocoder/api/geocoder/candidatesJsonp?limit=3&q=${encodeURIComponent(q)}`);
    const c = (Array.isArray(r) ? r : r ? [r] : []).find(x => isFinite(parseFloat(x.lat)) && isFinite(parseFloat(x.lng)));
    if (c) return { lat: round6(parseFloat(c.lat)), lng: round6(parseFloat(c.lng)) };
  } catch (e) {}
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=es&q=${encodeURIComponent(q)}`, { headers: { 'Accept-Language': 'es' } });
    const j = await res.json(); if (j && j[0]) return { lat: round6(+j[0].lat), lng: round6(+j[0].lon) };
  } catch (e) {}
  return null;
}
async function ubicar(p, btn) {
  if (!p) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Buscando…'; }
  const r = p.direccion ? await geocode(p.direccion, S.inc.municipio) : null;
  if (r) { p.lat = r.lat; p.lng = r.lng; save(); render(); toast(`${p.nombre || 'Punto'} ubicado. Si no es el portal exacto, arrástralo.`); }
  else { placing = p.id; render(); toast('No he encontrado la dirección. Tócala en el mapa.'); $('#map') && $('#map').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}

/* Lectura del aviso pegado: un cliente por bloque, cortando en cada teléfono. */
const RX_PHONE = /(?:\+?34[\s.-]?)?([6789]\d{2})[\s.-]?(\d{3})[\s.-]?(\d{3})\b/;
const RX_STREET = /^(c\/|c\.|calle|avda\.?|avenida|av\.|plaza|pza\.?|camino|paseo|traves[ií]a|carretera|ctra\.?|urb\.?|urbanizaci[oó]n|barriada|bda\.?|pasaje|ronda|cuesta|callej[oó]n|carril|glorieta|vereda|edificio|edif\.?)\b/i;
function parseAviso(text) {
  const lines = String(text).replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim()).filter(Boolean);
  const blocks = []; let cur = [];
  for (const l of lines) { cur.push(l); if (RX_PHONE.test(l)) { blocks.push(cur); cur = []; } }
  if (cur.length) { if (blocks.length && !cur.some(l => RX_STREET.test(l))) blocks[blocks.length - 1].push(...cur); else blocks.push(cur); }
  return blocks.map(b => {
    const r = { id: uid(), nombre: '', telefono: '', direccion: '', tipo: 'caido', lat: null, lng: null, notas: '' }, rest = [];
    for (let l of b) {
      const ph = l.match(RX_PHONE);
      if (ph && !r.telefono) { r.telefono = ph[1] + ph[2] + ph[3]; l = l.replace(ph[0], '').replace(/\b(tel[eé]fono|tlf\.?|tel\.?|m[oó]vil)\s*:?/i, '').replace(/^[\s:,\-–]+|[\s:,\-–]+$/g, ''); if (!l) continue; }
      const lab = l.match(/^(direcci[oó]n|domicilio)\s*:\s*(.+)$/i); if (lab && !r.direccion) { r.direccion = lab[2]; continue; }
      const nam = l.match(/^(nombre|titular|cliente)\s*:\s*(.+)$/i); if (nam && !r.nombre) { r.nombre = nam[2]; continue; }
      if (!r.direccion && (RX_STREET.test(l) || /\b\d+\b/.test(l) && l.split(/\s+/).length <= 7 && /[a-z]/i.test(l) && /\b(n[º°]|num|portal)\b/i.test(l))) { r.direccion = l; continue; }
      if (!r.nombre && !/\d/.test(l) && l.split(/\s+/).length <= 6) { r.nombre = l; continue; }
      rest.push(l);
    }
    r.notas = rest.join(' ');
    if (/\b(con servicio|s[ií] tiene servicio|funciona bien|le funciona)\b/i.test(r.notas)) r.tipo = 'servicio';
    return r;
  }).filter(r => r.nombre || r.direccion || r.telefono);
}
const AVISO_EJEMPLO = `Carmen Gil
C/ Nueva 12
658 112 233
Manuel Ortega
Calle Cruz 7, sin luz desde las 9
Tlf: 699 445 566
Pilar Díaz
Avenida de Salobreña 3
611 223 344 le funciona bien`;
function pegarSheet() {
  sheet(`
    <div class="between"><h2>Pegar aviso</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <p class="hint">Pega el texto tal como te llega: un cliente detrás de otro, con nombre, dirección y teléfono. Cada teléfono cierra un cliente.</p>
    <div class="f"><label for="aTxt">Texto del aviso</label><textarea id="aTxt" rows="8" placeholder="${esc(AVISO_EJEMPLO)}"></textarea></div>
    <button class="btn ghost sm" type="button" id="aEj" style="align-self:flex-start">Usar texto de ejemplo</button>
    <div id="aPrev"></div>
    <div class="acts"><span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="aOk" disabled>Añadir</button></div>`,
    root => {
      const ta = $('#aTxt', root);
      const prev = () => {
        const rs = parseAviso(ta.value); $('#aOk', root).disabled = !rs.length; $('#aOk', root).textContent = rs.length ? `Añadir ${rs.length}` : 'Añadir';
        $('#aPrev', root).innerHTML = rs.length ? `<div class="card list">${rs.map(r => `<div class="li"><span class="tbadge ${r.tipo}">·</span><span class="l"><b>${esc(r.nombre || 'Sin nombre')}</b><span>${esc(r.direccion || 'Sin dirección')} · ${esc(r.telefono || 'sin teléfono')}</span></span></div>`).join('')}</div>` : '';
        return rs;
      };
      ta.oninput = prev;
      $('#aEj', root).onclick = () => { ta.value = AVISO_EJEMPLO; prev(); };
      $('#aOk', root).onclick = async () => {
        const rs = prev(); if (!rs.length) return;
        S.inc.points.push(...rs); save(); closeSheet(); render(); toast(`${rs.length} clientes añadidos. Buscando sus direcciones…`);
        let ok = 0;
        for (const r of rs) { if (!r.direccion) continue; const g = await geocode(r.direccion, S.inc.municipio); const p = S.inc.points.find(x => x.id === r.id); if (g && p) { p.lat = g.lat; p.lng = g.lng; ok++; save(); if (current === 'mapa') render(); } }
        toast(ok === rs.length ? 'Todos ubicados. Revisa que caigan en su portal.' : `${ok} de ${rs.length} ubicados. El resto, pulsa «Ubicar» y tócalo en el mapa.`);
      };
    });
}
function puntoSheet(p) {
  const isNew = !p; p = p ? { ...p } : { id: uid(), nombre: '', telefono: '', direccion: '', tipo: 'caido', lat: null, lng: null, notas: '' };
  sheet(`
    <div class="between"><h2>${isNew ? 'Nuevo punto' : 'Editar punto'}</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><span class="lab">Tipo</span><div class="seg wrapseg" id="pTipo">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === p.tipo}">${t}</button>`).join('')}</div></div>
    <div class="two"><div class="f"><label for="pNom">Nombre</label><input id="pNom" value="${esc(p.nombre)}"></div><div class="f"><label for="pTel">Teléfono</label><input id="pTel" inputmode="tel" value="${esc(p.telefono)}"></div></div>
    <div class="f"><label for="pDir">Dirección</label><input id="pDir" value="${esc(p.direccion)}" placeholder="C/ Nueva 3"></div>
    <div class="f"><label for="pNotas">Notas</label><input id="pNotas" value="${esc(p.notas)}"></div>
    <div class="acts">${isNew ? '' : '<button class="btn danger" type="button" id="pDel">Borrar</button>'}${!isNew && hasLL(p) ? '<button class="btn ghost" type="button" id="pMover">Recolocar en el mapa</button>' : ''}<span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="pOk">Guardar</button></div>`,
    root => {
      segBind(root, '#pTipo');
      $('#pOk', root).onclick = () => {
        const out = { ...p, tipo: segVal(root, '#pTipo'), nombre: $('#pNom', root).value.trim(), telefono: $('#pTel', root).value.replace(/\s/g, ''), direccion: $('#pDir', root).value.trim(), notas: $('#pNotas', root).value.trim() };
        const i = S.inc.points.findIndex(x => x.id === p.id); if (i >= 0) S.inc.points[i] = out; else S.inc.points.push(out);
        save(); closeSheet(); render(); toast('Punto guardado.');
        if (!hasLL(out) && out.direccion) ubicar(S.inc.points.find(x => x.id === out.id), null);
      };
      const mv = $('#pMover', root); if (mv) mv.onclick = () => { placing = p.id; closeSheet(); render(); };
      const d = $('#pDel', root); if (d) d.onclick = () => { if (d.dataset.sure) { S.inc.points = S.inc.points.filter(x => x.id !== p.id); save(); closeSheet(); render(); toast('Punto borrado.'); } else { d.dataset.sure = '1'; d.textContent = 'Pulsa otra vez para borrar'; } };
    });
}
function incSheet() {
  const inc = S.inc;
  sheet(`
    <div class="between"><h2>Incidencia</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><label for="cTit">Título</label><input id="cTit" value="${esc(inc.titulo)}"></div>
    <div class="two"><div class="f"><label for="cMun">Municipio</label><input id="cMun" value="${esc(inc.municipio)}"></div><div class="f"><label for="cRef">Referencia / OT</label><input id="cRef" value="${esc(inc.ref)}"></div></div>
    <div class="acts"><span class="sp"></span><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn" type="button" id="cOk">Guardar</button></div>`,
    root => { $('#cOk', root).onclick = () => { inc.titulo = $('#cTit', root).value.trim(); inc.municipio = $('#cMun', root).value.trim(); inc.ref = $('#cRef', root).value.trim(); save(); closeSheet(); render(); }; });
}

/* ---------- Ajustes ---------- */
function ajustesSheet() {
  const aj = S.ajustes, f = n => String(n).replace('.', ',');
  sheet(`
    <div class="between"><h2>Ajustes</h2><button class="iconbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><label for="sNom">Tu nombre</label><input id="sNom" value="${esc(aj.nombre)}"></div>
    <span class="lab">Factores de horas extra</span>
    <div class="two"><div class="f"><label for="sDia">Día (8–21 h)</label><input id="sDia" inputmode="decimal" value="${f(aj.f_dia)}"></div><div class="f"><label for="sNoc">Noche (21–24 h)</label><input id="sNoc" inputmode="decimal" value="${f(aj.f_noche)}"></div></div>
    <div class="f"><label for="sMad">Madrugada (0–8 h)</label><input id="sMad" inputmode="decimal" value="${f(aj.f_madrugada)}"></div>
    <p class="err" id="sErr" hidden></p>
    <div class="acts"><span class="sp"></span><button class="btn" type="button" id="sOk">Guardar</button></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:4px 0">
    <span class="lab">Datos de prueba</span>
    <p class="hint">Todo lo que ves se guarda solo en este navegador. No toca las bases de datos de las apps reales.</p>
    <div class="wraprow"><button class="btn ghost sm" type="button" id="sReset">Volver a los datos de ejemplo</button><button class="btn danger sm" type="button" id="sEmpty">Empezar vacío</button></div>`,
    root => {
      $('#sOk', root).onclick = () => {
        const d = parseNum($('#sDia', root).value), n = parseNum($('#sNoc', root).value), m = parseNum($('#sMad', root).value);
        if (![d, n, m].every(x => x > 0 && x <= 5)) { const e = $('#sErr', root); e.textContent = 'Cada factor debe ser un número entre 0 y 5, por ejemplo 1,60.'; e.hidden = false; return; }
        Object.assign(aj, { nombre: $('#sNom', root).value.trim() || 'Técnico', f_dia: d, f_noche: n, f_madrugada: m }); save(); closeSheet(); render(); toast('Ajustes guardados.');
      };
      const two = (id, fn, msg) => { const b = $(id, root); b.onclick = () => { if (b.dataset.sure) fn(); else { b.dataset.sure = '1'; b.textContent = msg; } }; };
      two('#sReset', () => { S = seed(); save(); closeSheet(); render(); toast('Datos de ejemplo restaurados.'); }, 'Pulsa otra vez: se pierde lo apuntado');
      two('#sEmpty', () => { const s = seed(); s.demo = false; s.gastos = []; s.movs = []; s.ints = []; s.descs = []; s.inc = { titulo: 'Nueva incidencia', municipio: 'Motril', ref: '', fecha: today(), points: [] }; s.materiales.forEach(m => Object.keys(m.qty).forEach(k => m.qty[k] = 0)); S = s; save(); closeSheet(); render(); toast('Empiezas de cero. El catálogo de materiales se mantiene.'); }, 'Pulsa otra vez para vaciar');
    });
}
$('#btnAjustes').onclick = ajustesSheet;

window.addEventListener('hashchange', route);
route();
