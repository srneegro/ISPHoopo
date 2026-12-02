/* Hoopo SAT · web unificada (versión de prueba)
   La portada resume las tres apps y cada sección abre la app completa (copia de
   Gastos, Stock + horas y Mapa de caídas) con el diseño Hoopo SAT.
   Los datos son de ejemplo y viven solo en este navegador: mock/supabase-local.js
   sustituye a Supabase y el Mapa usa su propio localStorage. No se conecta a nada real. */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const eur = n => (Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fmtMin = m => { const s = m < 0 ? '−' : ''; m = Math.abs(Math.round(m)); return `${s}${Math.floor(m / 60)} h ${pad(m % 60)}`; };
const dayLabel = iso => { const d = new Date(String(iso).slice(0, 10) + 'T12:00'); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };

/* Abre el panel de horas extra de Stock en cuanto la app ha cargado la sesión. */
function abrirHorasCuandoPueda(w, intentos = 40) {
  try {
    const badge = w.document.getElementById('horasBadge');
    if (badge && badge.offsetParent !== null && typeof w.abrirHoras === 'function') { w.abrirHoras(); return; }
  } catch (e) {}
  if (intentos > 0) setTimeout(() => abrirHorasCuandoPueda(w, intentos - 1), 150);
}
function cerrarHoras(w) { try { w.hxCerrar && w.hxCerrar(); } catch (e) {} }

const APPS = {
  gastos: { src: 'gastos/index.html' },
  stock: { src: 'stock/index.html', after: cerrarHoras },
  horas: { src: 'stock/index.html', after: w => abrirHorasCuandoPueda(w) },
  mapa: { src: 'mapa/index.html' },
};
const VIEWS = { inicio: 'Inicio', gastos: 'Gastos', stock: 'Stock', horas: 'Horas extra', mapa: 'Mapa de caídas' };

/* ---------- Lectura de los datos de ejemplo ---------- */
function datos() {
  const D = HoopoLocal.db() || {};
  const uid = HoopoLocal.user.id;
  const gastos = (D.gastos || []).filter(g => g.user_id === uid);
  const noCob = gastos.filter(g => g.estado !== 'cobrado');
  const perfil = (D.perfiles || []).find(p => p.id === uid) || {};
  const furgo = (D.furgonetas || []).find(f => f.id === perfil.furgo_id) || { nombre: 'tu furgoneta' };
  const low = (D.materiales || []).filter(m => m.furgo_id === perfil.furgo_id && m.activo !== false && !m.borrado_en && m.tipo === 'consumible' && Number(m.cantidad) <= Number(m.minimo || 0));
  const ints = (D.horas_intervenciones || []).filter(i => i.user_id === uid && i.estado === 'validada');
  const descs = (D.horas_descansos || []).filter(d => d.user_id === uid);
  const bolsa = ints.reduce((s, i) => s + (i.min_bolsa || 0), 0) - descs.filter(d => d.estado === 'aprobado').reduce((s, d) => s + d.minutos, 0);
  const porValidar = (D.horas_intervenciones || []).filter(i => i.estado === 'pendiente');
  const descPend = (D.horas_descansos || []).filter(d => d.estado === 'pendiente');
  let inc = null; try { inc = JSON.parse(localStorage.getItem('mapa-caidas-v1') || 'null'); } catch (e) {}
  const pts = (inc && inc.points) || [];
  const caidos = pts.filter(p => p.tipo === 'caido');
  const sinUbicar = pts.filter(p => p.lat == null || p.lng == null);
  return { noCob, perfil, furgo, low, bolsa, porValidar, descPend, inc, caidos, sinUbicar, rol: perfil.rol };
}

/* ---------- Navegación ---------- */
let current = null;
function route() {
  let k = (location.hash || '').slice(1); if (!VIEWS[k]) k = 'inicio';
  current = k;
  $$('[data-nav]').forEach(a => a.dataset.nav === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#where').textContent = VIEWS[k];
  document.title = k === 'inicio' ? 'Hoopo SAT' : `${VIEWS[k]} · Hoopo SAT`;
  document.body.classList.toggle('in-app', k !== 'inicio');
  const view = $('#view'), frame = $('#appFrame');
  if (k === 'inicio') { frame.hidden = true; view.hidden = false; view.innerHTML = inicio(); window.scrollTo(0, 0); }
  else {
    view.hidden = true; frame.hidden = false;
    const a = APPS[k], want = new URL(a.src, location.href).href;
    if (frame.dataset.app !== k) {
      frame.dataset.app = k;
      if (frame.src !== want) { frame.onload = () => { const now = APPS[frame.dataset.app]; now && now.after && now.after(frame.contentWindow); }; frame.src = a.src; }
      else if (a.after) a.after(frame.contentWindow);
    }
  }
  updateBadges();
}
function updateBadges() {
  const d = datos();
  $$('[data-badge="stock"]').forEach(e => e.dataset.n = d.low.length);
  $$('[data-badge="mapa"]').forEach(e => e.dataset.n = d.caidos.length);
}
window.addEventListener('storage', () => { if (current === 'inicio') route(); else updateBadges(); });

/* ---------- Inicio ---------- */
const go = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const ic = {
  gastos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></svg>',
  stock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/></svg>',
  horas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
};
const li = (href, n, t, s) => `<a class="li" href="${href}"><span class="tbadge ${n === '!' ? 'caido' : 'none'}">${n}</span><span class="l"><b>${t}</b><span>${s}</span></span>${go}</a>`;
function inicio() {
  const d = datos(), now = new Date(), nombre = ((HoopoLocal.db()._meta || {}).nombre || 'David').split(' ')[0];
  const pend = d.noCob.filter(g => g.estado === 'pendiente');
  const todo = [];
  if (d.caidos.length) todo.push(`<a class="li" href="#mapa"><span class="tbadge caido">${d.caidos.length}</span><span class="l"><b>${esc(d.inc.titulo || 'Incidencia abierta')}</b><span>${d.caidos.length} clientes sin servicio${d.inc.municipio ? ' en ' + esc(d.inc.municipio) : ''}${d.sinUbicar.length ? ` · ${d.sinUbicar.length} sin ubicar` : ''}</span></span>${go}</a>`);
  d.low.slice(0, 3).forEach(m => todo.push(li('#stock', m.cantidad, esc(m.nombre), `Reponer en ${esc(d.furgo.nombre)} · mínimo ${m.minimo}`)));
  if (d.low.length > 3) todo.push(li('#stock', '+' + (d.low.length - 3), 'Más material por reponer', 'Ábrelo en Stock › Reponer'));
  if (pend.length) todo.push(li('#gastos', pend.length, 'Gastos por entregar', `${eur(pend.reduce((s, g) => s + Number(g.importe), 0))} sin presentar`));
  if (d.rol === 'responsable' && d.porValidar.length) todo.push(li('#horas', d.porValidar.length, 'Horas extra por validar', d.porValidar.slice(0, 2).map(i => esc(String(i.email).split('@')[0]) + ' · ' + dayLabel(i.fecha)).join(', ')));
  if (d.descPend.length) todo.push(li('#horas', d.descPend.length, 'Descansos pedidos', `${d.rol === 'responsable' ? 'Esperan tu aprobación' : 'Esperando aprobación'}: ${d.descPend.slice(0, 2).map(x => dayLabel(x.fecha)).join(', ')}`));
  return `
  <div class="intro">
    <div class="stack" style="gap:6px">
      <span class="eyebrow">${DIAS[now.getDay()]} ${now.getDate()} de ${MESES[now.getMonth()]}</span>
      <div class="title-row"><h1>Hola, ${esc(nombre)}. ${d.caidos.length ? `<em>${d.caidos.length} caídas</em> abiertas.` : '<em>Todo en orden.</em>'}</h1></div>
    </div>
    <img src="img/hoopo-abubilla.png" alt="">
  </div>
  <div class="kpis">
    <a class="card kpi" href="#gastos"><span class="eyebrow">Te deben</span><span class="v">${eur(d.noCob.reduce((s, g) => s + Number(g.importe), 0))}</span><span class="s">Gastos sin cobrar</span></a>
    <a class="card kpi ${d.low.length ? 'alert' : ''}" href="#stock"><span class="eyebrow">Reponer</span><span class="v">${d.low.length}</span><span class="s">en ${esc(d.furgo.nombre)}</span></a>
    <a class="card kpi" href="#horas"><span class="eyebrow">Bolsa de descanso</span><span class="v">${fmtMin(d.bolsa)}</span><span class="s">Horas validadas menos descansos</span></a>
    <a class="card kpi ${d.caidos.length ? 'alert' : ''}" href="#mapa"><span class="eyebrow">Sin servicio</span><span class="v">${d.caidos.length}</span><span class="s">${esc((d.inc && d.inc.titulo) || 'Sin incidencia')}</span></a>
  </div>
  <section class="stack">
    <h2 class="sec">Pendiente</h2>
    <div class="card list">${todo.join('') || '<div class="empty"><b>Nada pendiente</b>Cuando haya caídas, material por reponer, gastos sin entregar u horas por validar, aparecerán aquí.</div>'}</div>
  </section>
  <section class="stack">
    <h2 class="sec">Herramientas</h2>
    <div class="modgrid">
      <a class="card mod" href="#gastos"><span class="ic">${ic.gastos}</span><span><h3>Gastos</h3><p>Dietas, comisiones, guardias, parking y zona azul. Cobros en mano, reclamaciones, PDF e informe Hoopo.</p></span><span class="go">${go}</span></a>
      <a class="card mod" href="#stock"><span class="ic">${ic.stock}</span><span><h3>Stock</h3><p>Almacén y furgonetas, entradas y salidas, devoluciones, papelera, familias e informes.</p></span><span class="go">${go}</span></a>
      <a class="card mod" href="#horas"><span class="ic">${ic.horas}</span><span><h3>Horas extra</h3><p>Intervenciones con factor, validación, bolsa, descansos y resumen por persona.</p></span><span class="go">${go}</span></a>
      <a class="card mod" href="#mapa"><span class="ic">${ic.mapa}</span><span><h3>Mapa de caídas</h3><p>Pega el aviso, ubica por portal, agrupa por zonas y exporta para planta externa.</p></span><span class="go">${go}</span></a>
    </div>
  </section>
  <p class="note">Esta es la <b>versión de prueba</b>: las cuatro herramientas son las apps de siempre con el diseño nuevo, pero con <b>datos de ejemplo</b> que se guardan solo en este navegador. Nada llega a las bases de datos reales. Estás viendo la app como <b>${d.rol === 'responsable' ? 'responsable' : 'técnico'}</b>; puedes cambiarlo en Ajustes.</p>`;
}

/* ---------- Ajustes ---------- */
function ajustes() {
  const rol = HoopoLocal.rol();
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ajT">
    <div class="between"><h2 id="ajT">Ajustes de la prueba</h2><button class="iconbtn" type="button" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><span class="lab">Ver la app como</span><div class="seg" id="ajRol"><button type="button" data-v="tecnico" aria-pressed="${rol === 'tecnico'}">Técnico</button><button type="button" data-v="responsable" aria-pressed="${rol === 'responsable'}">Responsable</button></div>
    <span class="hint">El responsable valida horas, aprueba descansos y puede tocar todas las furgonetas. El técnico solo la suya.</span></div>
    <span class="lab">Tus datos de Stock</span>
    <p class="hint">En el Stock real pulsa 💾 para descargar la copia de seguridad (.json) y cárgala aquí. Verás tus furgonetas, familias, materiales y movimientos. Se quedan solo en este navegador: no se suben a ningún sitio ni cambian nada del Stock real.</p>
    <div class="wraprow"><label class="btn sm" style="cursor:pointer">Cargar copia de Stock (.json)<input type="file" id="ajBackup" accept=".json,application/json" hidden></label></div>
    <span class="lab">Datos de ejemplo</span>
    <p class="hint">Todo se guarda solo en este navegador. Si lo restauras, vuelven los datos de ejemplo del principio y se pierde lo que hayas apuntado.</p>
    <div class="wraprow"><button class="btn danger sm" type="button" id="ajReset">Volver a los datos de ejemplo</button></div>
  </div></div>`;
  const bg = root.firstElementChild, close = () => { root.innerHTML = ''; };
  bg.addEventListener('click', e => { if (e.target === bg) close(); });
  $$('[data-close]', bg).forEach(b => b.onclick = close);
  $$('#ajRol button', bg).forEach(b => b.onclick = () => {
    $$('#ajRol button', bg).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    HoopoLocal.setRol(b.dataset.v); reloadApp(); route();
    toast(b.dataset.v === 'responsable' ? 'Ahora ves la app como responsable.' : 'Ahora ves la app como técnico.');
  });
  $('#ajBackup', bg).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const n = HoopoLocal.importarStock(JSON.parse(await f.text()));
      close(); reloadApp(); route();
      toast(`Cargado: ${n.furgonetas} ubicaciones, ${n.categorias} familias, ${n.materiales} materiales.`);
    } catch (err) { toast('No se pudo cargar: ' + err.message); }
  };
  const r = $('#ajReset', bg);
  r.onclick = () => {
    if (!r.dataset.sure) { r.dataset.sure = '1'; r.textContent = 'Pulsa otra vez para confirmar'; return; }
    HoopoLocal.reset();
    try { Object.keys(localStorage).filter(k => k.startsWith('mapa-caidas') || k === 'hoopo-sat-mapa-sembrado').forEach(k => localStorage.removeItem(k)); } catch (e) {}
    close(); reloadApp(); route(); toast('Datos de ejemplo restaurados.');
  };
}
function reloadApp() { const f = $('#appFrame'); f.dataset.app = ''; f.src = 'about:blank'; }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#sheetRoot').innerHTML = ''; });
$('#btnAjustes').onclick = ajustes;

window.addEventListener('hashchange', route);
route();
