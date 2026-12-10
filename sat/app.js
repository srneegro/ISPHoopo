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

/* Dentro de Hoopo SAT cada app esconde su propia marca (logo y nombre), porque arriba ya está la barra de Hoopo SAT.
   Los botones de cada app se quedan. Para volver atrás basta con quitar esta llamada. */
function marcarEmbebido(w) { try { w.document.documentElement.classList.add('en-hoopo'); } catch (e) {} aplicarTemaApp(w); }

/* Mejora 5: modo claro opcional. Se recuerda en este navegador. */
const TEMA_KEY = 'hoopo-sat-tema';
function temaActual() { try { return localStorage.getItem(TEMA_KEY) === 'claro' ? 'claro' : 'oscuro'; } catch (e) { return 'oscuro'; } }
function aplicarTemaApp(w) { try { w.document.documentElement.classList.toggle('tema-claro', temaActual() === 'claro'); } catch (e) {} }
function aplicarTema() {
  const claro = temaActual() === 'claro';
  document.documentElement.dataset.tema = claro ? 'claro' : 'oscuro';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = claro ? '#F2F7F7' : '#04090B';
  const f = document.getElementById('appFrame'); if (f && f.contentWindow) aplicarTemaApp(f.contentWindow);
}
aplicarTema();

/* Misma versión que en index.html: así, tras publicar, cada app se pide de nuevo en vez de salir de la caché. */
const VERSION = '20261210-3';
const APPS = {
  gastos: { src: `gastos/index.html?v=${VERSION}` },
  stock: { src: `stock/index.html?v=${VERSION}`, after: cerrarHoras },
  horas: { src: `stock/index.html?v=${VERSION}`, after: w => abrirHorasCuandoPueda(w) },
  mapa: { src: `mapa/index.html?v=${VERSION}` },
  repuestos: { src: `repuestos/index.html?v=${VERSION}` },
  usuarios: { src: `usuarios/index.html?v=${VERSION}` },
};
const VIEWS = { inicio: 'Inicio', calendario: 'Calendario laboral', gastos: 'Gastos', stock: 'Stock', horas: 'Horas extra', mapa: 'Mapa de caídas', repuestos: 'Repuestos', usuarios: 'Usuarios' };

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
/* Mapa de caídas: con datos reales solo lo ven David y Rovi (decisión de David, 6-dic). */
const MAPA_PERMITIDOS = ['david.villa@hoopo.es', 'jrovira1987@gmail.com'];
/* Usuarios (altas y bajas): solo David (6-dic). */
const USUARIOS_PERMITIDOS = ['david.villa@hoopo.es'];
function veMapa() { return typeof REAL === 'undefined' || !REAL || MAPA_PERMITIDOS.includes(String(HoopoLocal.user.email || '').toLowerCase()); }
function veUsuarios() { return typeof REAL !== 'undefined' && REAL && HoopoLocal.rol() === 'responsable' && USUARIOS_PERMITIDOS.includes(String(HoopoLocal.user.email || '').toLowerCase()); }
function aplicarMapa() { const v = veMapa(); $$('[data-nav="mapa"]').forEach(a => { a.hidden = !v; }); const u = veUsuarios(); $$('[data-nav="usuarios"]').forEach(a => { a.hidden = !u; }); }
function route() {
  aplicarMapa();
  let k = (location.hash || '').slice(1); if (!VIEWS[k] || (k === 'mapa' && !veMapa()) || (k === 'usuarios' && realListo && !veUsuarios())) k = 'inicio';
  current = k;
  $$('[data-nav]').forEach(a => a.dataset.nav === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#where').textContent = VIEWS[k];
  document.title = k === 'inicio' ? 'Hoopo SAT' : `${VIEWS[k]} · Hoopo SAT`;
  document.body.classList.toggle('in-app', !PAGINAS[k]);
  const view = $('#view'), frame = $('#appFrame');
  if (PAGINAS[k]) { frame.hidden = true; view.hidden = false; view.innerHTML = PAGINAS[k](); window.scrollTo(0, 0); if (k === 'inicio' && REAL && realListo) refrescarReal(); }
  else {
    view.hidden = true; frame.hidden = false;
    const a = APPS[k], want = new URL(a.src, location.href).href;
    if (frame.dataset.app !== k) {
      frame.dataset.app = k;
      if (frame.src !== want) { frame.onload = () => { marcarEmbebido(frame.contentWindow); const now = APPS[frame.dataset.app]; now && now.after && now.after(frame.contentWindow); }; frame.src = a.src; }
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

/* ---------- Inicio: el pájaro de Hoopo y el calendario de horas extra ---------- */
const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const isoDia = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const cal = { y: new Date().getFullYear(), m: new Date().getMonth(), sel: null };
function nombreDe(email, uid) {
  if (uid === HoopoLocal.user.id) { const m = ((HoopoLocal.db() || {})._meta || {}).nombre; if (m) return String(m).split(' ')[0]; }
  const n = String(email || '').split('@')[0].split(/[._-]/)[0];
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : 'Compañero';
}
const horasTxt = min => { const h = Math.floor(min / 60), m = min % 60; return min >= 480 && !m ? (min === 480 ? 'Día completo' : `${h} h`) : (m ? `${h} h ${pad(m)}` : `${h} h`); };
function eventosMes() {
  const D = HoopoLocal.db() || {}, ym = `${cal.y}-${pad(cal.m + 1)}`, porDia = {};
  const add = (f, e) => { (porDia[f] = porDia[f] || []).push(e); };
  (D.horas_descansos || []).filter(d => d.estado !== 'rechazado' && String(d.fecha).startsWith(ym))
    .forEach(d => add(d.fecha, { k: d.estado === 'aprobado' ? 'ok' : 'pend', quien: nombreDe(d.email, d.user_id), txt: `Recuperación horas · ${horasTxt(d.minutos)}`, nota: d.nota || '' }));
  (D.horas_intervenciones || []).filter(i => i.estado !== 'rechazada' && String(i.fecha).startsWith(ym))
    .forEach(i => add(i.fecha, { k: 'g', quien: nombreDe(i.email, i.user_id), txt: `Guardia ${String(i.inicio).slice(0, 5)}–${String(i.fin).slice(0, 5)}${i.estado === 'pendiente' ? ' · por validar' : ''}`, nota: i.aviso ? 'Aviso ' + i.aviso : '' }));
  return porDia;
}
function calendario() {
  const ev = eventosMes(), hoy = isoDia(new Date());
  const first = new Date(cal.y, cal.m, 1), dias = new Date(cal.y, cal.m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="cal-day out" aria-hidden="true"></span>';
  for (let d = 1; d <= dias; d++) {
    const f = `${cal.y}-${pad(cal.m + 1)}-${pad(d)}`, e = ev[f] || [];
    const desc = e.filter(x => x.k !== 'g'), g = e.filter(x => x.k === 'g');
    const cls = desc.length ? 'has-ev' : '';
    const chips = desc.slice(0, 3).map(x => `<span class="cal-ev ${x.k}"><span class="full">Recuperación horas </span>${esc(x.quien)}</span>`).join('') + (desc.length > 3 ? `<span class="cal-ev mas">+${desc.length - 3}</span>` : '');
    const etiqueta = `${d} de ${MESES[cal.m]}${e.length ? ': ' + e.map(x => `${x.quien}, ${x.txt}`).join('; ') : ''}`;
    cells += `<button type="button" class="cal-day ${cls}${f === hoy ? ' today' : ''}${f === cal.sel ? ' sel' : ''}" data-f="${f}" aria-label="${esc(etiqueta)}"${f === hoy ? ' aria-current="date"' : ''}><span class="num">${d}</span>${chips}<span class="dots">${g.slice(0, 3).map(x => `<i class="${/por validar/.test(x.txt) ? 'p' : ''}"></i>`).join('')}</span></button>`;
  }
  const lista = Object.keys(ev).filter(f => !cal.sel || f === cal.sel).sort()
    .flatMap(f => ev[f].filter(x => cal.sel || x.k !== 'g').map(x => ({ f, ...x })));
  const titulo = cal.sel ? dayLabel(cal.sel) : 'Días pedidos este mes';
  const filas = lista.map(x => { const dt = new Date(x.f + 'T12:00'); return `<div class="ev"><span class="d"><b>${dt.getDate()}</b><small>${MES_CORTO[dt.getMonth()]}</small></span><span class="t"><b>${esc(x.quien)}</b><span>${esc(x.txt)}${x.nota && !x.txt.includes(x.nota) ? ' · ' + esc(x.nota) : ''}</span></span><span class="pill ${x.k}">${x.k === 'ok' ? 'Aprobado' : x.k === 'pend' ? 'Pendiente' : 'Guardia'}</span></div>`; }).join('');
  return `<section class="card cal" aria-labelledby="calT">
    <div class="cal-head">
      <h2 id="calT">Calendario de horas extra<small>${MESES[cal.m].charAt(0).toUpperCase() + MESES[cal.m].slice(1)} de ${cal.y} · todo el equipo</small></h2>
      <button class="iconbtn" type="button" data-cal="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button class="iconbtn" type="button" data-cal="1" aria-label="Mes siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>
    <div class="cal-grid" role="group" aria-label="Días del mes">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span class="cal-dow" aria-hidden="true">${x}</span>`).join('')}${cells}</div>
    <div class="cal-legend"><span><i class="pend"></i>Recuperación pedida</span><span><i class="ok"></i>Recuperación aprobada</span><span><i class="g"></i>Guardia</span></div>
    <div class="cal-list"><h3>${esc(titulo)}</h3>${filas || `<p class="empty">${cal.sel ? 'Nada apuntado este día.' : 'Nadie ha pedido días este mes.'}</p>`}</div>
    <div class="wraprow" style="margin-top:12px"><a class="btn ghost sm" href="#horas">Abrir horas extra</a>${cal.sel ? '<button class="btn ghost sm" type="button" data-cal="todo">Ver todo el mes</button>' : ''}</div>
    ${enlaceCalLaboral()}
  </section>`;
}
const REAL = !!HoopoLocal.real;
let realListo = !REAL, realSesion = false;
function bloqueReal() {
  if (!REAL) return '';
  if (!realListo) return `<p class="note">Cargando tus datos…</p>`;
  if (!realSesion) return `<form class="card cal entrar" id="fEntrar">
      <h2 style="font-weight:600;font-size:18px">Entra con tu usuario</h2>
      <p class="hint">El mismo correo y contraseña que usas en el Stock de siempre. Todo lo que hagas se guarda de verdad.</p>
      <div class="f"><span class="lab">Correo</span><input class="in" type="email" id="eMail" autocomplete="username" required></div>
      <div class="f"><span class="lab">Contraseña</span><input class="in" type="password" id="ePass" autocomplete="current-password" required></div>
      <p class="hint" id="eErr" hidden style="color:var(--danger)"></p>
      <div class="wraprow"><button class="btn" type="submit">Entrar</button></div>
    </form>`;
  const errs = HoopoLocal.errores || [];
  return errs.length ? `<p class="note" style="color:var(--pend)">No se ha podido leer todo: ${esc(errs.join(' · '))}</p>` : '';
}
async function refrescarReal() {
  if (!REAL) return;
  try { realSesion = await HoopoLocal.cargar(); } catch (e) { realSesion = false; (HoopoLocal.errores = HoopoLocal.errores || []).push(e.message); }
  realListo = true;
  aplicarMapa(); if ((current === 'mapa' && !veMapa()) || (current === 'usuarios' && !veUsuarios())) location.hash = '#inicio';
  if (current === 'inicio') { const v = $('#view'); if (v) v.innerHTML = inicio(); }
  updateBadges();
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'fEntrar') return;
  e.preventDefault();
  const err = $('#eErr'); err.hidden = true;
  const r = await HoopoLocal.entrar($('#eMail').value.trim(), $('#ePass').value);
  if (r.error) { err.textContent = 'No se ha podido entrar: ' + r.error.message; err.hidden = false; return; }
  reloadApp(); await refrescarReal(); toast('Has entrado con tus datos reales.');
});
function inicio() {
  return `
  <div class="hero">
    <div class="bird"><img src="img/hoopo-abubilla-cascos.png" alt="Abubilla de Hoopo con cascos y portátil" width="560" height="661"></div>
    <h1>Servicio Técnico <span>Hoopo</span></h1>
  </div>
  ${bloqueReal()}
  <div class="hoys" aria-live="polite">${hoyManana()}</div>
  <div id="calBox">${calendario()}</div>
  ${avisos()}`;
}
/* Enlace al calendario laboral dentro del calendario de horas extra de Inicio */
function enlaceCalLaboral() {
  const anio = (window.CALENDARIO_LABORAL || {}).anio;
  if (!anio) return '';
  return `<a class="cl-enlace" href="#calendario"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><span>¿Quieres ver los festivos de ${esc(anio)}? <b>Pincha aquí</b></span><svg class="cl-flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>`;
}
/* Mejora 3: avisos de las otras apps bajo el calendario */
function avisos() {
  const d = datos(), pend = d.noCob.filter(g => g.estado === 'pendiente'), sumPend = pend.reduce((s, g) => s + Number(g.importe), 0);
  const item = (href, n, t, s, alerta) => `<a class="aviso${alerta ? ' on' : ''}" href="${href}"><b>${n}</b><span><strong>${t}</strong>${s}</span></a>`;
  return `<section class="avisos" aria-label="Avisos">
    ${item('#stock', d.low.length, 'Por reponer', `en ${esc(d.furgo.nombre)}`, d.low.length > 0)}
    ${item('#gastos', eur(sumPend).replace(' €', '<small> €</small>'), 'Gastos sin entregar', `${pend.length} ${pend.length === 1 ? 'apunte' : 'apuntes'}`, pend.length > 0)}
    ${!veMapa() ? '' : item('#mapa', d.caidos.length, 'Sin servicio', esc((d.inc && d.inc.titulo) || 'Sin caídas abiertas'), d.caidos.length > 0)}
  </section>`;
}
/* Mejora 4: aviso de hoy y mañana (descansos y guardias apuntados) */
function hoyManana() {
  const D = HoopoLocal.db() || {}, h = new Date(), m = new Date(h.getFullYear(), h.getMonth(), h.getDate() + 1);
  const dias = [[isoDia(h), 'Hoy'], [isoDia(m), 'Mañana']], frases = [];
  dias.forEach(([f, cuando]) => {
    (D.horas_descansos || []).filter(d => d.fecha === f && d.estado !== 'rechazado').forEach(d => {
      frases.push({ k: d.estado === 'aprobado' ? 'ok' : 'pend', t: `${cuando}: Recuperación horas ${nombreDe(d.email, d.user_id)}`, s: `${horasTxt(d.minutos)} · ${d.estado === 'aprobado' ? 'aprobada' : 'pendiente de aprobar'}` });
    });
    (D.horas_intervenciones || []).filter(i => i.fecha === f && i.estado !== 'rechazada').forEach(i => {
      frases.push({ k: 'g', t: `${cuando}: Guardia ${nombreDe(i.email, i.user_id)}`, s: `${String(i.inicio).slice(0, 5)}–${String(i.fin).slice(0, 5)}` });
    });
  });
  if (!frases.length) return `<div class="hoy"><span class="hoy-i" aria-hidden="true"></span><span><b>Hoy y mañana, sin recuperaciones ni guardias apuntadas</b></span></div>`;
  return frases.slice(0, 3).map(x => `<div class="hoy ${x.k}"><span class="hoy-i" aria-hidden="true"></span><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></div>`).join('');
}
function pintarCal() { const b = $('#calBox'); if (b) b.innerHTML = calendario(); }
document.addEventListener('click', e => {
  const n = e.target.closest('[data-cal]');
  if (n) { const v = n.dataset.cal; if (v === 'todo') cal.sel = null; else { cal.m += Number(v); if (cal.m < 0) { cal.m = 11; cal.y--; } if (cal.m > 11) { cal.m = 0; cal.y++; } cal.sel = null; } pintarCal(); return; }
  const d = e.target.closest('.cal-day[data-f]');
  if (d) { cal.sel = cal.sel === d.dataset.f ? null : d.dataset.f; pintarCal(); }
});


/* ---------- Calendario laboral (contenido estático de calendario-laboral.js, sin base de datos) ---------- */
const CL_TIPOS = {
  andalucia: { corto: 'Andalucía', largo: 'Festivo de Andalucía' },
  local: { corto: 'Motril', largo: 'Fiesta local de Motril' },
  convenio: { corto: 'Convenio', largo: 'No laborable de convenio' },
  ajuste: { corto: 'Ajuste', largo: 'Ajuste de jornada de la empresa' },
};
function calendarioLaboral() {
  const C = window.CALENDARIO_LABORAL;
  if (!C) return `<p class="empty">No se ha podido cargar el calendario laboral.</p>`;
  const porDia = {}; C.dias.forEach(d => { porDia[d.f] = d; });
  const hoy = isoDia(new Date());
  const entreSemana = C.dias.filter(d => { const w = new Date(d.f + 'T12:00').getDay(); return w > 0 && w < 6; }).length;
  const proximo = C.dias.filter(d => d.f >= hoy).sort((a, b) => a.f < b.f ? -1 : 1)[0];
  const meses = MESES.map((nom, m) => {
    const first = new Date(C.anio, m, 1), dias = new Date(C.anio, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="cl-d out" aria-hidden="true"></span>';
    for (let d = 1; d <= dias; d++) {
      const f = `${C.anio}-${pad(m + 1)}-${pad(d)}`, e = porDia[f], w = new Date(C.anio, m, d).getDay();
      const cls = ['cl-d', e ? 't-' + e.tipo : '', (w === 0 || w === 6) ? 'fin' : '', f === hoy ? 'hoy' : ''].filter(Boolean).join(' ');
      cells += e ? `<span class="${cls}" title="${esc(e.nombre)}" aria-label="${d} de ${nom}: ${esc(CL_TIPOS[e.tipo].largo)}, ${esc(e.nombre)}">${d}</span>` : `<span class="${cls}" aria-hidden="true">${d}</span>`;
    }
    return `<div class="cl-mes"><h3>${nom}</h3><div class="cl-grid">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span class="cl-dow" aria-hidden="true">${x}</span>`).join('')}${cells}</div></div>`;
  }).join('');
  const lista = C.dias.slice().sort((a, b) => a.f < b.f ? -1 : 1).map(d => {
    const dt = new Date(d.f + 'T12:00');
    return `<div class="ev${d.f < hoy ? ' pasado' : ''}"><span class="d"><b>${dt.getDate()}</b><small>${MES_CORTO[dt.getMonth()]}</small></span><span class="t"><b>${esc(d.nombre)}</b><span>${DIAS[dt.getDay()].charAt(0).toUpperCase() + DIAS[dt.getDay()].slice(1)}</span></span><span class="pill cl-p t-${d.tipo}">${CL_TIPOS[d.tipo].corto}</span></div>`;
  }).join('');
  const leyenda = Object.keys(CL_TIPOS).filter(t => t !== 'ajuste' || C.dias.some(d => d.tipo === 'ajuste'))
    .map(t => `<span><i class="t-${t}"></i>${CL_TIPOS[t].largo}</span>`).join('');
  const aviso = C.definitivo ? '' : `<div class="hoy pend cl-aviso" role="note"><span class="hoy-i" aria-hidden="true"></span><span><b>Calendario definitivo de la empresa: pendiente</b><small>Aquí solo están los festivos y fiestas locales ya confirmados. Los días de ajuste de jornada los fija la Comisión Paritaria y la empresa debe comunicarlos antes del 15 de diciembre. Se añadirán en cuanto se publiquen.</small></span></div>`;
  return `
  <section class="card cal" aria-labelledby="clT">
    <div class="cal-head"><h2 id="clT">Calendario laboral ${C.anio}<small>Convenio del metal de Granada · Motril</small></h2></div>
    ${aviso}
    <div class="avisos cl-datos">
      <div class="aviso"><b>${entreSemana}</b><span><strong>Días no laborables</strong>entre semana</span></div>
      <div class="aviso"><b>${C.vacaciones}</b><span><strong>Vacaciones</strong>días al año</span></div>
      <div class="aviso"><b>${String(C.jornadaHoras).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}<small> h</small></b><span><strong>Jornada anual</strong>trabajo efectivo</span></div>
    </div>
    ${proximo ? `<p class="hint cl-prox">Próximo día no laborable: <b>${esc(dayLabel(proximo.f))}</b> · ${esc(proximo.nombre)}</p>` : ''}
  </section>
  <section class="card cal" aria-labelledby="clMesesT">
    <div class="cal-head"><h2 id="clMesesT">Todo el año<small>Sábados y domingos en gris</small></h2></div>
    <div class="cal-legend cl-leyenda">${leyenda}</div>
    <div class="cl-meses">${meses}</div>
  </section>
  <section class="card cal" aria-labelledby="clListaT">
    <div class="cal-head"><h2 id="clListaT">Días no laborables<small>${C.dias.length} días en ${C.anio}</small></h2></div>
    <div class="cal-list cl-lista">${lista}</div>
    ${(C.notas || []).map(n => `<p class="hint cl-nota">${esc(n)}</p>`).join('')}
    ${C.fuente ? `<p class="hint cl-nota">Fuente: <a href="${esc(C.fuente.url)}" target="_blank" rel="noopener">${esc(C.fuente.texto)}</a> (consultado el ${esc(C.fuente.consultado)}).</p>` : ''}
  </section>`;
}
const PAGINAS = { inicio, calendario: calendarioLaboral };

/* ---------- Ajustes ---------- */
function ajustes() {
  const rol = HoopoLocal.rol();
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ajT">
    <div class="between"><h2 id="ajT">Ajustes de la prueba</h2><button class="iconbtn" type="button" data-close aria-label="Cerrar">✕</button></div>
    <div class="f"><span class="lab">Datos</span><div class="seg" id="ajModo"><button type="button" data-v="ejemplo" aria-pressed="${!REAL}">De ejemplo</button><button type="button" data-v="real" aria-pressed="${REAL}">Reales</button></div>
    <span class="hint">${REAL ? 'Conectada a la base unificada con tu usuario. Lo que cambies en Stock, horas extra y Gastos se guarda de verdad.' : 'Con «Reales» entras con tu usuario y trabajas con tus datos de verdad.'}</span></div>
    ${REAL ? `<div class="wraprow"><button class="btn ghost sm" type="button" id="ajSalir">Cerrar sesión</button></div>` : ''}
    ${REAL ? '' : `<div class="f"><span class="lab">Ver la app como</span><div class="seg" id="ajRol"><button type="button" data-v="tecnico" aria-pressed="${rol === 'tecnico'}">Técnico</button><button type="button" data-v="responsable" aria-pressed="${rol === 'responsable'}">Responsable</button></div>
    <span class="hint">El responsable valida horas, aprueba descansos y puede tocar todas las furgonetas. El técnico solo la suya.</span></div>`}
    <div class="f"><span class="lab">Aspecto</span><div class="seg" id="ajTema"><button type="button" data-v="oscuro" aria-pressed="${temaActual() === 'oscuro'}">Oscuro (Hoopo)</button><button type="button" data-v="claro" aria-pressed="${temaActual() === 'claro'}">Claro</button></div>
    <span class="hint">El claro se lee mejor a pleno sol. Se recuerda en este navegador.</span></div>
    ${REAL ? '' : `<span class="lab">Tus datos de Stock</span>
    <p class="hint">En el Stock real pulsa 💾 para descargar la copia de seguridad (.json) y cárgala aquí. Verás tus furgonetas, familias, materiales y movimientos. Se quedan solo en este navegador: no se suben a ningún sitio ni cambian nada del Stock real.</p>
    <div class="wraprow"><label class="btn sm" style="cursor:pointer">Cargar copia de Stock (.json)<input type="file" id="ajBackup" accept=".json,application/json" hidden></label></div>
    <span class="lab">Datos de ejemplo</span>
    <p class="hint">Todo se guarda solo en este navegador. Si lo restauras, vuelven los datos de ejemplo del principio y se pierde lo que hayas apuntado.</p>
    <div class="wraprow"><button class="btn danger sm" type="button" id="ajReset">Volver a los datos de ejemplo</button></div>`}
  </div></div>`;
  const bg = root.firstElementChild, close = () => { root.innerHTML = ''; };
  bg.addEventListener('click', e => { if (e.target === bg) close(); });
  $$('[data-close]', bg).forEach(b => b.onclick = close);
  $$('#ajModo button', bg).forEach(b => b.onclick = () => {
    if ((b.dataset.v === 'real') === REAL) return;
    try { localStorage.setItem('hoopo-sat-modo', b.dataset.v === 'real' ? 'real' : 'ejemplo'); Object.keys(localStorage).filter(k => k.startsWith('mapa-caidas') || k === 'hoopo-sat-mapa-sembrado').forEach(k => localStorage.removeItem(k)); } catch (e) {}
    location.hash = '#inicio'; location.reload();
  });
  const sal = $('#ajSalir', bg); if (sal) sal.onclick = async () => { await HoopoLocal.salir(); close(); reloadApp(); await refrescarReal(); route(); toast('Sesión cerrada.'); };
  $$('#ajRol button', bg).forEach(b => b.onclick = () => {
    $$('#ajRol button', bg).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    HoopoLocal.setRol(b.dataset.v); reloadApp(); route();
    toast(b.dataset.v === 'responsable' ? 'Ahora ves la app como responsable.' : 'Ahora ves la app como técnico.');
  });
  $$('#ajTema button', bg).forEach(b => b.onclick = () => {
    $$('#ajTema button', bg).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    try { localStorage.setItem(TEMA_KEY, b.dataset.v); } catch (e) {}
    aplicarTema();
  });
  const bk = $('#ajBackup', bg); if (bk) bk.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const n = HoopoLocal.importarStock(JSON.parse(await f.text()));
      close(); reloadApp(); route();
      toast(`Cargado: ${n.furgonetas} ubicaciones, ${n.categorias} familias, ${n.materiales} materiales.`);
    } catch (err) { toast('No se pudo cargar: ' + err.message); }
  };
  const r = $('#ajReset', bg);
  if (r) r.onclick = () => {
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
if (REAL) { const ch = $('.demo-chip'); if (ch) { ch.textContent = 'Datos reales'; ch.classList.add('real'); ch.title = 'Conectada a la base unificada. Los cambios se guardan de verdad.'; }
  const rf = $('.rail-foot span'); if (rf) rf.textContent = 'Datos reales: Stock, horas extra y Gastos se guardan de verdad. El Mapa de caídas sigue guardándose solo en este navegador.';
  const ft = $('.foot'); if (ft) ft.textContent = '© 2026 David Villa · Hoopo SAT · Datos reales'; }
route();
refrescarReal();
