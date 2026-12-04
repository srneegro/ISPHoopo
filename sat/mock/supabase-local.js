/* Hoopo SAT · Supabase simulado en el navegador
   Sustituye a supabase-js para que Gastos y Stock funcionen igual que las apps reales,
   pero guardando todo en localStorage de este navegador. Nunca se conecta a ningún servidor.
   Implementa lo que usan las apps: from().select/insert/update/delete/upsert con eq, neq, in,
   gt, gte, lt, lte, is, match, order, limit, single, maybeSingle, count y relaciones
   (materiales(...) / materiales!inner(...)); auth; storage (fotos como data URL); rpc del stock;
   y un canal de tiempo real que avisa a las otras pestañas/marcos de la misma web. */
/* Modo «Datos reales · solo lectura» (Ajustes de la web): en vez del simulador se carga supabase-js
   y mock/conexion-real.js, que conecta con la base unificada y bloquea cualquier cambio. */
(function () {
  var real = false; try { real = localStorage.getItem('hoopo-sat-modo') === 'real'; } catch (e) {}
  if (!real) return;
  window.__HOOPO_REAL__ = true;
  var base = (document.currentScript && document.currentScript.src || '').replace(/supabase-local\.js.*$/, '');
  document.write('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"><\/script>' +
    '<script src="' + base + 'conexion-real.js?v=20261204-1"><\/script>');
})();
(function () {
  'use strict';
  if (window.__HOOPO_REAL__) return;
  var DB_KEY = 'hoopo-sat-db-v1', FILES_KEY = 'hoopo-sat-files-v1', SES_KEY = 'hoopo-sat-session-v1';
  var DEMO_USER = { id: '0b7e3c1a-5d2f-4c8e-9a10-7f6d2e4b1c01', email: 'david@hoopo.es' };
  var COMPI = { id: '1c8f4d2b-6e3a-4d9f-8b21-8a7e3f5c2d02', email: 'jose@hoopo.es' };

  function uuid() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function nowIso() { return new Date().toISOString(); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayIso(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function tsIso(offDays, hh, mm) { var d = new Date(); d.setDate(d.getDate() + offDays); d.setHours(hh || 10, mm || 0, 0, 0); return d.toISOString(); }

  /* ---------- Datos de ejemplo ---------- */
  var SERIAL = { furgonetas: true, materiales: true, movimientos: true, repuestos: true };
  function seed() {
    var U = DEMO_USER.id, db = { _seq: {}, _meta: { nombre: 'David Villa', empresa: 'Hoopo', zona: 'Granada (Costa Tropical)', dias_aviso: 30 } };
    /* Gastos */
    var conceptos = [
      { nombre: 'Dieta', modo: 'importe', unidades: [], rapidos: [15, 16, 17], pide_hora: false, pide_foto: true },
      { nombre: 'Comisión', modo: 'unidades', unidades: [{ nombre: 'Fibra', precio: 30 }, { nombre: 'Línea móvil', precio: 10 }], rapidos: [], pide_hora: false, pide_foto: false },
      { nombre: 'Guardia', modo: 'importe', unidades: [], rapidos: [], pide_hora: false, pide_foto: false },
      { nombre: 'Parking', modo: 'importe', unidades: [], rapidos: [], pide_hora: true, pide_foto: true },
      { nombre: 'Zona azul', modo: 'importe', unidades: [], rapidos: [], pide_hora: true, pide_foto: true }
    ].map(function (c, i) { return Object.assign({ id: uuid(), user_id: U, activo: true, orden: i, created_at: tsIso(-90 + i) }, c); });
    var cid = function (n) { return conceptos.filter(function (c) { return c.nombre === n; })[0]; };
    var cobroId = uuid();
    function g(dd, concepto, importe, estado, extra) {
      var c = cid(concepto);
      return Object.assign({ id: uuid(), user_id: U, fecha: dayIso(-dd), hora: null, tipo: concepto.toLowerCase(), importe: importe, fibras: 0, moviles: 0, lugar: '', nota: '', foto: null, estado: estado,
        concepto_id: c.id, concepto_nombre: c.nombre, unidades: null, presentado_el: estado === 'presentado' ? dayIso(-dd + 3) : null, no_duplicado: false, cobro_id: null,
        cliente: '', ot: '', trabajo: '', n_factura: '', created_at: tsIso(-dd, 18), updated_at: tsIso(-dd, 18) }, extra || {});
    }
    var com = function (f, m) { return [{ nombre: 'Fibra', precio: 30, cantidad: f }, { nombre: 'Línea móvil', precio: 10, cantidad: m }]; };
    db.conceptos = conceptos;
    db.gastos = [
      g(0, 'Dieta', 16, 'pendiente', { lugar: 'Salobreña', nota: 'Avería nodo', trabajo: 'Reparación de acometida', n_factura: 'T-2231' }),
      g(1, 'Zona azul', 2.4, 'pendiente', { hora: '10:15', lugar: 'Motril', nota: 'C/ Nueva' }),
      g(2, 'Comisión', 40, 'pendiente', { unidades: com(1, 1), cliente: 'Carmen Gil', ot: 'OT-4830' }),
      g(3, 'Parking', 6.5, 'pendiente', { hora: '09:40', lugar: 'Hospital de Motril' }),
      g(5, 'Comisión', 30, 'pendiente', { unidades: com(1, 0), cliente: 'Bar Paco', ot: 'OT-4811' }),
      g(8, 'Dieta', 15, 'presentado', { lugar: 'Almuñécar', trabajo: 'Guardia fin de semana', n_factura: 'T-2198' }),
      g(10, 'Guardia', 80, 'presentado', { nota: 'Guardia sábado' }),
      g(13, 'Dieta', 17, 'presentado', { lugar: 'Albuñol', n_factura: 'T-2170' }),
      g(34, 'Dieta', 16, 'cobrado', { lugar: 'Motril', cobro_id: cobroId }),
      g(36, 'Comisión', 70, 'cobrado', { unidades: com(2, 1), cliente: 'Luis Martín', cobro_id: cobroId }),
      g(40, 'Parking', 4.2, 'cobrado', { hora: '12:05', lugar: 'Granada', cobro_id: cobroId })
    ];
    db.cobros = [{ id: cobroId, user_id: U, fecha: dayIso(-28), importe: 90.2, marcado: 90.2, entregado_por: 'Antonio (oficina)', nota: 'En mano', created_at: tsIso(-28, 13) }];
    db.horas = [];
    /* Stock */
    db.furgonetas = [{ id: 0, nombre: 'Almacén Principal Motril' }, { id: 1, nombre: 'Furgo David' }, { id: 2, nombre: 'Furgo José' }];
    db._seq.furgonetas = 2;
    db.categorias = [
      ['FibraAcometida', '🧵 Acometidas Fibra Óptica'], ['FibraBobina', '🎡 Bobinas Fibra Óptica'], ['CableadoRed', '🖧 Cableado de Red'], ['LatiguilloFibra', '🟢 Latiguillos Fibra'],
      ['Tornilleria', '🔩 Tornillería'], ['RouterMikrotik', '📡 Router Mikrotik'], ['TelefoniaIP', '☎️ Telefonía IP'], ['WifiAP', '📶 WiFi / AP'], ['SwitchPoe', '🔌 Switch / POE'],
      ['Wimax', '📡 WiMAX'], ['EquiposVarios', '🧰 Equipos Varios'], ['Router', '📦 Router']
    ].map(function (c) { return { key: c[0], label: c[1], solo_almacen: false }; });
    var cat = [
      ['Acometida drop 50 m', 'FibraAcometida', 4, [30, 3, 6]], ['Acometida drop 100 m', 'FibraAcometida', 3, [18, 5, 2]], ['Bobina fibra 12F 1000 m', 'FibraBobina', 1, [3, 0, 0]],
      ['Cable UTP Cat6 (m)', 'CableadoRed', 50, [900, 120, 60]], ['Conector RJ45 Cat6', 'CableadoRed', 30, [400, 25, 70]], ['Latiguillo SC/APC 3 m', 'LatiguilloFibra', 6, [80, 12, 4]],
      ['Latiguillo SC/APC 1 m', 'LatiguilloFibra', 6, [60, 2, 9]], ['Tacos y tornillos (bolsa)', 'Tornilleria', 3, [25, 5, 2]], ['Grapas cable (caja)', 'Tornilleria', 2, [12, 1, 4]],
      ['MikroTik hAP ax²', 'RouterMikrotik', 2, [14, 1, 3]], ['Teléfono IP Grandstream', 'TelefoniaIP', 1, [8, 1, 0]], ['Punto de acceso cAP ax', 'WifiAP', 1, [6, 1, 0]],
      ['Switch PoE 8 puertos', 'SwitchPoe', 1, [5, 0, 1]], ['ONT Huawei HG8145', 'Router', 2, [22, 4, 0]]
    ];
    var mats = [], mid = 0;
    cat.forEach(function (c) { [0, 1, 2].forEach(function (f) { mats.push({ id: ++mid, furgo_id: f, tipo: 'consumible', nombre: c[0], categoria: c[1], cantidad: c[3][f], minimo: c[2], activo: true, borrado_por_email: null, borrado_en: null, created_at: tsIso(-60) }); }); });
    [['Cortadora de precisión', 1], ['Medidor de potencia óptica', 1], ['Fusionadora', 1], ['Escalera 3 tramos', 1]].forEach(function (h, i) {
      [1, 2].forEach(function (f) { if (i === 2 && f === 2) return; mats.push({ id: ++mid, furgo_id: f, tipo: 'herramienta', nombre: h[0], categoria: null, cantidad: h[1], minimo: 0, activo: true, borrado_por_email: null, borrado_en: null, created_at: tsIso(-60) }); });
    });
    mats.push({ id: ++mid, furgo_id: 1, tipo: 'mio', nombre: 'Taladro percutor (propio)', categoria: null, cantidad: 1, minimo: 0, activo: true, borrado_por_email: null, borrado_en: null, created_at: tsIso(-40) });
    mats.push({ id: ++mid, furgo_id: 1, tipo: 'consumible', nombre: 'Latiguillo LC/APC 2 m', categoria: 'LatiguilloFibra', cantidad: 3, minimo: 2, activo: false, borrado_por_email: DEMO_USER.email, borrado_en: tsIso(-2, 17), created_at: tsIso(-30) });
    db.materiales = mats; db._seq.materiales = mid;
    var byName = function (n, f) { return mats.filter(function (m) { return m.nombre === n && m.furgo_id === f; })[0].id; };
    var mv = [], vid = 0;
    function mov(d, h, n, f, tipo, cant, extra) { mv.push(Object.assign({ id: ++vid, material_id: byName(n, f), tipo: tipo, cantidad: cant, fecha: tsIso(-d, h), quien_email: DEMO_USER.email, revertido: false, revertido_por_email: null, ajuste: false, devolucion: false }, extra || {})); }
    mov(0, 9, 'Acometida drop 50 m', 1, 'salida', 1); mov(1, 12, 'Latiguillo SC/APC 1 m', 1, 'salida', 2); mov(1, 16, 'ONT Huawei HG8145', 1, 'salida', 1);
    mov(2, 8, 'Acometida drop 50 m', 1, 'entrada', 2); mov(2, 8, 'Acometida drop 50 m', 0, 'salida', 2); mov(3, 10, 'Conector RJ45 Cat6', 1, 'salida', 6);
    mov(5, 11, 'MikroTik hAP ax²', 0, 'entrada', 6, { quien_email: COMPI.email }); mov(6, 18, 'Latiguillo SC/APC 3 m', 2, 'salida', 3, { quien_email: COMPI.email });
    mov(9, 9, 'Cable UTP Cat6 (m)', 1, 'salida', 40); mov(12, 13, 'Bobina fibra 12F 1000 m', 1, 'salida', 1); mov(20, 10, 'Grapas cable (caja)', 1, 'salida', 1, { revertido: true, revertido_por_email: DEMO_USER.email });
    mov(35, 10, 'Acometida drop 100 m', 1, 'salida', 2); mov(38, 10, 'ONT Huawei HG8145', 0, 'entrada', 10, { quien_email: COMPI.email });
    db.movimientos = mv; db._seq.movimientos = vid;
    db.perfiles = [{ id: DEMO_USER.id, rol: 'responsable', furgo_id: 1, furgos_extra: [], etiqueta: '' }, { id: COMPI.id, rol: 'tecnico', furgo_id: 2, furgos_extra: [], etiqueta: '' }];
    repuestosEjemplo(db);
    /* Horas extra (dentro de Stock) */
    db.horas_ajustes = [{ id: 1, f_dia: 1.6, f_noche: 1.8, f_madrugada: 1.8, updated_at: tsIso(-30), updated_by: DEMO_USER.email }];
    db.horas_intervenciones = [];
    db.horas_descansos = [];
    db._users = [DEMO_USER, COMPI];
    var hi = function (d, ini, fin, aviso, nota, estado, who) {
      var r = { id: uuid(), user_id: (who || DEMO_USER).id, email: (who || DEMO_USER).email, fecha: dayIso(-d), aviso: aviso, inicio: ini, fin: fin, nota: nota, estado: 'pendiente', validado_por: null, validado_el: null, motivo: '', created_at: tsIso(-d, 23) };
      calcHoras(r, db); if (estado !== 'pendiente') { r.estado = estado; r.validado_por = DEMO_USER.email; r.validado_el = tsIso(-d + 1, 9); }
      db.horas_intervenciones.push(r);
    };
    hi(1, '19:30', '22:15', 'OT-4821', 'Caída nodo Salobreña', 'pendiente');
    hi(8, '07:00', '09:30', 'OT-4790', 'Corte fibra troncal', 'validada');
    hi(15, '23:00', '01:30', 'OT-4702', 'Avería CTO Varadero', 'validada');
    hi(4, '21:00', '23:30', 'OT-4805', 'Cliente empresa sin servicio', 'pendiente', COMPI);
    var hd = function (d, min, nota, estado, who) { db.horas_descansos.push({ id: uuid(), user_id: (who || DEMO_USER).id, email: (who || DEMO_USER).email, fecha: dayIso(d), minutos: min, nota: nota, registrado_por: (who || DEMO_USER).email, estado: estado, solicitado_el: tsIso(-3), aprobado_por: estado === 'aprobado' ? DEMO_USER.email : null, aprobado_el: estado === 'aprobado' ? tsIso(-2) : null, created_at: tsIso(-3) }); };
    hd(-5, 120, 'Tarde libre', 'aprobado'); hd(6, 240, 'Mañana del viernes', 'pendiente'); hd(9, 480, 'Día completo', 'pendiente', COMPI);
    return db;
  }
  function calcHoras(r, db) {
    var a = (db.horas_ajustes && db.horas_ajustes[0]) || { f_dia: 1.6, f_noche: 1.8, f_madrugada: 1.8 };
    var hm = function (t) { var p = String(t || '0:0').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
    var s = hm(r.inicio), d = hm(r.fin) - s; if (d <= 0) d += 1440;
    var cd = 0, cn = 0, cm = 0;
    for (var i = 0; i < d; i++) { var m = (s + i) % 1440; if (m < 540) cm++; else if (m < 1260) cd++; else cn++; }
    r.minutos = d; r.min_dia = cd; r.min_noche = cn; r.min_madrugada = cm;
    r.f_dia = +a.f_dia; r.f_noche = +a.f_noche; r.f_madrugada = +a.f_madrugada;
    r.min_bolsa = Math.round(cd * a.f_dia + cn * a.f_noche + cm * a.f_madrugada);
  }

  /* Repuestos (equipos de sobra que lleva cada técnico) */
  function repuestosEjemplo(D) {
    var r = function (id, f, modelo, sn, mac, dd, quien, extra) { return Object.assign({ id: id, furgo_id: f, modelo: modelo, sn: sn, mac: mac, notas: '', estado: 'lo_lleva', cliente: '', creado_email: quien, created_at: tsIso(-dd, 9), cerrado_email: null, cerrado_en: null, updated_at: tsIso(-dd, 9) }, extra || {}); };
    D.repuestos = [
      r(1, 2, 'Router Huawei x6', '2102313YQM10N8000417', 'E0:24:7F:3A:91:C2', 6, COMPI.email, { notas: 'De repuesto por si falla alguno' }),
      r(2, 2, 'Mikrotik hAP ax3', 'HGE09ABC123', '48:A9:8A:12:7C:05', 2, COMPI.email),
      r(3, 1, 'Router Huawei x6', '2102313YQM10N8000932', 'E0:24:7F:3A:B4:10', 1, DEMO_USER.email),
      r(4, 1, 'Router 4G TP-Link', '22371E7000211', '9C:53:22:0F:44:A1', 20, DEMO_USER.email, { estado: 'instalado', cliente: 'Bar Paco · OT-4811', cerrado_email: DEMO_USER.email, cerrado_en: tsIso(-12, 17) })
    ];
    D._seq.repuestos = 4;
  }

  /* ---------- Almacenamiento ---------- */
  var mem = null;
  function load() { try { var t = localStorage.getItem(DB_KEY); if (t) return JSON.parse(t); } catch (e) {} return null; }
  function db() { if (!mem) { mem = load(); if (!mem) { mem = seed(); persist(); } else if (!mem.repuestos) { mem._seq = mem._seq || {}; repuestosEjemplo(mem); persist(); } } return mem; }
  function persist(tables) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(mem)); } catch (e) { console.warn('[Hoopo SAT] No se pudo guardar en el navegador', e); }
    if (tables && tables.length) try { localStorage.setItem('hoopo-sat-db-ping', JSON.stringify({ t: tables, at: Date.now(), r: Math.random() })); } catch (e) {}
    tables && tables.forEach(function (t) { emit(t); });
  }
  window.addEventListener('storage', function (e) {
    if (e.key === DB_KEY) { mem = null; }
    if (e.key === 'hoopo-sat-db-ping' && e.newValue) { mem = null; try { JSON.parse(e.newValue).t.forEach(emit); } catch (_) {} }
  });
  function files() { try { return JSON.parse(localStorage.getItem(FILES_KEY) || '{}'); } catch (e) { return {}; } }
  function saveFiles(f) { try { localStorage.setItem(FILES_KEY, JSON.stringify(f)); return null; } catch (e) { return { message: 'No queda espacio en este navegador para más fotos. Borra alguna o usa fotos más pequeñas.' }; } }

  /* ---------- Sesión ---------- */
  function getSession() {
    var s = null; try { s = JSON.parse(localStorage.getItem(SES_KEY) || 'null'); } catch (e) {}
    if (s === null) { s = { on: true }; try { localStorage.setItem(SES_KEY, JSON.stringify(s)); } catch (e) {} }
    if (!s.on) return null;
    return { access_token: 'local', token_type: 'bearer', user: { id: DEMO_USER.id, email: DEMO_USER.email, user_metadata: clone(db()._meta || {}) } };
  }
  var authCbs = [];
  function setSession(on) { try { localStorage.setItem(SES_KEY, JSON.stringify({ on: on })); } catch (e) {} var s = getSession(); authCbs.forEach(function (cb) { try { cb(on ? 'SIGNED_IN' : 'SIGNED_OUT', s); } catch (e) {} }); }

  /* ---------- Tiempo real (entre marcos/pestañas de esta web) ---------- */
  var listeners = [];
  function emit(table) { listeners.forEach(function (l) { if (!l.table || l.table === table) try { l.cb({ eventType: '*', table: table, new: {}, old: {} }); } catch (e) {} }); }

  /* ---------- Consultas ---------- */
  function splitTop(s) { var out = [], d = 0, cur = ''; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }
  function parseCols(cols) {
    var plain = [], rels = [];
    splitTop(cols || '*').forEach(function (p) {
      var m = p.match(/^([a-z_]+)(!inner)?\((.*)\)$/i);
      if (m) rels.push({ table: m[1], inner: !!m[2], cols: parseCols(m[3]) }); else plain.push(p);
    });
    return { plain: plain, rels: rels };
  }
  var FK = { movimientos: { materiales: 'material_id' } };
  function embed(table, row, rel) {
    var fk = (FK[table] || {})[rel.table] || (rel.table.replace(/s$/, '') + '_id');
    var t = db()[rel.table] || [], target = null;
    for (var i = 0; i < t.length; i++) if (t[i].id === row[fk]) { target = t[i]; break; }
    return target ? project(rel.table, target, rel.cols) : null;
  }
  function project(table, row, pc) {
    var out = {};
    if (pc.plain.indexOf('*') >= 0) out = clone(row); else pc.plain.forEach(function (c) { out[c] = clone(row[c]); });
    pc.rels.forEach(function (r) { out[r.table] = embed(table, row, r); });
    return out;
  }
  function getPath(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function cmp(a, b) { if (a === b) return 0; if (a == null) return 1; if (b == null) return -1; return a < b ? -1 : 1; }
  function eqv(a, b) { if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b); return a === b || String(a) === String(b); }

  function Query(table) { this.t = table; this.op = 'select'; this.f = []; this.o = []; this.cols = '*'; this.lim = null; this.one = null; this.ret = false; this.cnt = null; this.head = false; }
  var P = Query.prototype;
  P.select = function (cols, opts) { if (this.op === 'select') { this.cols = cols || '*'; } else { this.ret = true; this.cols = cols || '*'; } if (opts && opts.count) this.cnt = opts.count; if (opts && opts.head) this.head = true; return this; };
  P.insert = function (rows) { this.op = 'insert'; this.payload = rows; return this; };
  P.upsert = function (rows, opts) { this.op = 'upsert'; this.payload = rows; this.onConflict = (opts && opts.onConflict) || 'id'; return this; };
  P.update = function (obj) { this.op = 'update'; this.payload = obj; return this; };
  P.delete = function () { this.op = 'delete'; return this; };
  ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'is', 'like', 'ilike'].forEach(function (k) { P[k] = function (c, v) { this.f.push([k, c, v]); return this; }; });
  P.in = function (c, v) { this.f.push(['in', c, v]); return this; };
  P.match = function (o) { var s = this; Object.keys(o).forEach(function (k) { s.f.push(['eq', k, o[k]]); }); return this; };
  P.filter = function (c, op, v) { this.f.push([op, c, v]); return this; };
  P.not = function (c, op, v) { this.f.push(['not', c, [op, v]]); return this; };
  P.order = function (c, o) { this.o.push([c, !(o && o.ascending === false)]); return this; };
  P.limit = function (n) { this.lim = n; return this; };
  P.range = function (a, b) { this.from = a; this.lim = b - a + 1; return this; };
  P.single = function () { this.one = 'single'; return this; };
  P.maybeSingle = function () { this.one = 'maybe'; return this; };
  P.abortSignal = function () { return this; };
  P.throwOnError = function () { return this; };
  P.then = function (res, rej) { var r; try { r = this._run(); } catch (e) { r = { data: null, error: { message: e.message || String(e) }, count: null }; } return Promise.resolve(r).then(res, rej); };
  P.catch = function (rej) { return this.then(null, rej); };
  P.finally = function (fn) { return this.then(function (v) { fn(); return v; }, function (e) { fn(); throw e; }); };
  function test(row, f, view) {
    var op = f[0], c = f[1], v = f[2], val = c.indexOf('.') > 0 ? getPath(view, c) : row[c];
    switch (op) {
      case 'eq': return eqv(val, v);
      case 'neq': return !eqv(val, v);
      case 'gt': return val != null && val > v;
      case 'gte': return val != null && val >= v;
      case 'lt': return val != null && val < v;
      case 'lte': return val != null && val <= v;
      case 'is': return v === null ? val == null : val === v;
      case 'in': return (v || []).some(function (x) { return eqv(val, x); });
      case 'like': case 'ilike': var re = new RegExp('^' + String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', op === 'ilike' ? 'i' : ''); return re.test(String(val == null ? '' : val));
      case 'not': return !test(row, [v[0], c, v[1]], view);
    }
    return true;
  }
  P._match = function () {
    var self = this, pc = parseCols(this.cols), all = db()[this.t];
    if (!all) throw new Error('relation "public.' + this.t + '" does not exist');
    var out = [];
    all.forEach(function (row) {
      var view = project(self.t, row, { plain: ['*'], rels: pc.rels });
      for (var i = 0; i < pc.rels.length; i++) if (pc.rels[i].inner && !view[pc.rels[i].table]) return;
      if (self.f.every(function (f) { return test(row, f, view); })) out.push(row);
    });
    return out;
  };
  P._shape = function (rows) {
    var self = this, pc = parseCols(this.cols);
    rows = rows.slice();
    if (this.o.length) rows.sort(function (a, b) { for (var i = 0; i < self.o.length; i++) { var k = self.o[i], r = cmp(a[k[0]], b[k[0]]); if (r) return k[1] ? r : -r; } return 0; });
    if (this.from) rows = rows.slice(this.from);
    if (this.lim != null) rows = rows.slice(0, this.lim);
    return rows.map(function (r) { return project(self.t, r, pc); });
  };
  P._finish = function (rows, count) {
    if (this.one === 'single') { if (rows.length !== 1) return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' }, count: null }; return { data: rows[0], error: null, count: null }; }
    if (this.one === 'maybe') return { data: rows[0] || null, error: null, count: null };
    return { data: rows, error: null, count: count == null ? null : count };
  };
  P._run = function () {
    var D = db(), t = this.t, self = this;
    if (this.op === 'select') {
      var m = this._match();
      if (this.head) return { data: null, error: null, count: m.length };
      return this._finish(this._shape(m), this.cnt ? m.length : null);
    }
    if (!D[t]) throw new Error('relation "public.' + t + '" does not exist');
    var changed = [];
    if (this.op === 'insert' || this.op === 'upsert') {
      var list = Array.isArray(this.payload) ? this.payload : [this.payload];
      list.forEach(function (p) {
        var row = clone(p);
        if (self.op === 'upsert') { var key = self.onConflict, ex = D[t].filter(function (r) { return eqv(r[key], row[key]); })[0]; if (ex) { Object.assign(ex, row); before(t, 'UPDATE', ex, ex); changed.push(ex); return; } }
        defaults(t, row); before(t, 'INSERT', row, null); D[t].push(row); changed.push(row);
      });
    } else if (this.op === 'update') {
      this._match().forEach(function (r) { var old = clone(r); Object.assign(r, clone(self.payload)); before(t, 'UPDATE', r, old); changed.push(r); });
    } else if (this.op === 'delete') {
      var del = this._match(); D[t] = D[t].filter(function (r) { return del.indexOf(r) < 0; }); changed = del;
    }
    persist([t]);
    if (!this.ret) return { data: null, error: null, count: null, status: 201 };
    return this._finish(this._shape(changed), null);
  };
  function defaults(t, row) {
    var D = db();
    if (row.id == null) { if (SERIAL[t]) { D._seq[t] = (D._seq[t] || 0) + 1; row.id = D._seq[t]; } else row.id = uuid(); }
    else if (SERIAL[t] && row.id > (D._seq[t] || 0)) D._seq[t] = row.id;
    if (!('created_at' in row) && t !== 'categorias' && t !== 'furgonetas') row.created_at = nowIso();
    var uidT = { gastos: 1, conceptos: 1, cobros: 1, horas: 1, horas_intervenciones: 1 };
    if (uidT[t] && !row.user_id) row.user_id = DEMO_USER.id;
    if (t === 'gastos') { row.updated_at = nowIso(); ['lugar', 'nota', 'cliente', 'ot', 'trabajo', 'n_factura'].forEach(function (k) { if (row[k] == null) row[k] = ''; }); if (row.estado == null) row.estado = 'pendiente'; if (row.no_duplicado == null) row.no_duplicado = false; }
    if (t === 'conceptos') { if (row.activo == null) row.activo = true; if (!row.unidades) row.unidades = []; if (!row.rapidos) row.rapidos = []; if (row.modo == null) row.modo = 'importe'; }
    if (t === 'cobros') { if (row.marcado == null) row.marcado = 0; if (row.entregado_por == null) row.entregado_por = ''; if (row.nota == null) row.nota = ''; }
    if (t === 'materiales') { if (row.activo == null) row.activo = true; if (row.minimo == null) row.minimo = 0; if (row.cantidad == null) row.cantidad = 0; if (!row.tipo) row.tipo = 'consumible'; }
    if (t === 'horas_intervenciones') { if (!row.email) row.email = DEMO_USER.email; ['aviso', 'nota', 'motivo'].forEach(function (k) { if (row[k] == null) row[k] = ''; }); }
    if (t === 'horas_descansos') { if (row.nota == null) row.nota = ''; if (!row.registrado_por) row.registrado_por = DEMO_USER.email; if (!row.estado) row.estado = 'aprobado'; row.solicitado_el = nowIso(); if (!row.email) { var u = (D._users || []).filter(function (x) { return x.id === row.user_id; })[0]; row.email = u ? u.email : ''; } }
  }
  function esResponsable() { var p = (db().perfiles || []).filter(function (x) { return x.id === DEMO_USER.id; })[0]; return !!p && p.rol === 'responsable'; }
  function before(t, op, row, old) {
    if (t === 'gastos' && op === 'UPDATE') row.updated_at = nowIso();
    if (t === 'horas_intervenciones') {
      if (op === 'UPDATE' && old && row.estado !== old.estado) {
        if (!esResponsable()) throw new Error('Solo el responsable puede validar o rechazar');
        if (row.estado === 'pendiente') { row.validado_por = null; row.validado_el = null; } else { row.validado_por = DEMO_USER.email; row.validado_el = nowIso(); }
      } else if (op === 'UPDATE' && old && old.estado !== 'pendiente' && !esResponsable()) throw new Error('Una intervención validada o rechazada ya no se puede cambiar');
      if (op === 'INSERT') { row.estado = 'pendiente'; row.validado_por = null; row.validado_el = null; if (!esResponsable()) { row.user_id = DEMO_USER.id; row.email = DEMO_USER.email; } }
      if (op === 'INSERT' || row.inicio !== (old && old.inicio) || row.fin !== (old && old.fin)) calcHoras(row, db());
    }
    if (t === 'horas_descansos') {
      if (op === 'INSERT') { if (!esResponsable()) { row.estado = 'pendiente'; row.registrado_por = DEMO_USER.email; } if (row.estado === 'aprobado') { row.aprobado_por = DEMO_USER.email; row.aprobado_el = nowIso(); } }
      else if (old && row.estado !== old.estado) { if (row.estado === 'aprobado') { row.aprobado_por = DEMO_USER.email; row.aprobado_el = nowIso(); } else { row.aprobado_por = null; row.aprobado_el = null; } }
    }
    if (t === 'horas_ajustes' && op === 'UPDATE') { row.updated_at = nowIso(); row.updated_by = DEMO_USER.email; }
  }

  /* ---------- Funciones del stock (las rpc de Supabase) ---------- */
  function mat(id) { return (db().materiales || []).filter(function (m) { return Number(m.id) === Number(id); })[0]; }
  function addMov(m, tipo, cant, extra) { var D = db(); D._seq.movimientos = (D._seq.movimientos || 0) + 1; var r = Object.assign({ id: D._seq.movimientos, material_id: m.id, tipo: tipo, cantidad: cant, fecha: nowIso(), quien_email: DEMO_USER.email, revertido: false, revertido_por_email: null, ajuste: false, devolucion: false }, extra || {}); D.movimientos.push(r); return r; }
  function enAlmacen(m) { return (db().materiales || []).filter(function (x) { return x.furgo_id === 0 && x.activo && x.nombre === m.nombre && x.tipo === m.tipo; })[0]; }
  var RPC = {
    ajustar_material: function (a) {
      var m = mat(a.p_id); if (!m) throw new Error('Material no encontrado');
      var d = Number(a.p_delta) || 0; if (!d) return clone(m);
      if (m.cantidad + d < 0) throw new Error('No hay suficiente stock');
      m.cantidad += d; addMov(m, d > 0 ? 'entrada' : 'salida', Math.abs(d));
      if (m.furgo_id !== 0 && d > 0 && m.tipo === 'consumible') { var alm = enAlmacen(m); if (alm) { alm.cantidad = Math.max(0, alm.cantidad - d); addMov(alm, 'salida', d); } }
      return clone(m);
    },
    devolver_al_almacen: function (a) {
      var m = mat(a.p_id), n = Number(a.p_cantidad) || 0; if (!m) throw new Error('Material no encontrado');
      if (n <= 0 || n > m.cantidad) throw new Error('Cantidad no válida');
      m.cantidad -= n; addMov(m, 'salida', n, { devolucion: true });
      var alm = enAlmacen(m); if (alm) { alm.cantidad += n; addMov(alm, 'entrada', n, { devolucion: true }); }
      return clone(m);
    },
    fijar_cantidad: function (a) {
      var m = mat(a.p_id), n = Math.max(0, Number(a.p_cantidad) || 0); if (!m) throw new Error('Material no encontrado');
      var d = n - m.cantidad; if (d) { m.cantidad = n; addMov(m, d > 0 ? 'entrada' : 'salida', Math.abs(d), { ajuste: true }); }
      return clone(m);
    },
    revertir_movimiento: function (a) {
      var D = db(), mv = D.movimientos.filter(function (x) { return Number(x.id) === Number(a.p_mov_id); })[0];
      if (!mv) throw new Error('Movimiento no encontrado'); if (mv.revertido) return null;
      var m = mat(mv.material_id); if (m) m.cantidad = Math.max(0, m.cantidad + (mv.tipo === 'entrada' ? -mv.cantidad : mv.cantidad));
      mv.revertido = true; mv.revertido_por_email = DEMO_USER.email; return null;
    },
    horas_personas: function () {
      if (!esResponsable()) return [];
      var D = db(); return (D.perfiles || []).map(function (p) { var u = (D._users || []).filter(function (x) { return x.id === p.id; })[0] || {}; return { id: p.id, email: u.email || '', etiqueta: p.etiqueta || '', rol: p.rol }; }).sort(function (a, b) { return a.email < b.email ? -1 : 1; });
    }
  };

  /* ---------- Cliente ---------- */
  function createClient() {
    return {
      from: function (t) { return new Query(t); },
      rpc: function (name, args) {
        return { then: function (res, rej) { var r; try { if (!RPC[name]) throw new Error('function ' + name + ' does not exist'); var data = RPC[name](args || {}); persist(['materiales', 'movimientos']); r = { data: data, error: null }; } catch (e) { r = { data: null, error: { message: e.message } }; } return Promise.resolve(r).then(res, rej); } };
      },
      auth: {
        getSession: function () { return Promise.resolve({ data: { session: getSession() }, error: null }); },
        getUser: function () { var s = getSession(); return Promise.resolve({ data: { user: s && s.user }, error: null }); },
        onAuthStateChange: function (cb) { authCbs.push(cb); setTimeout(function () { var s = getSession(); cb(s ? 'INITIAL_SESSION' : 'SIGNED_OUT', s); }, 0); return { data: { subscription: { unsubscribe: function () { authCbs = authCbs.filter(function (x) { return x !== cb; }); } } } }; },
        signInWithPassword: function () { setSession(true); var s = getSession(); return Promise.resolve({ data: { user: s.user, session: s }, error: null }); },
        signOut: function () { setSession(false); return Promise.resolve({ error: null }); },
        updateUser: function (o) { var D = db(); D._meta = Object.assign({}, D._meta || {}, (o && o.data) || {}); persist(); var s = getSession(); return Promise.resolve({ data: { user: s && s.user }, error: null }); }
      },
      storage: {
        from: function () {
          return {
            upload: function (path, blob) {
              return new Promise(function (ok) {
                var fr = new FileReader();
                fr.onload = function () { var f = files(); f[path] = fr.result; var err = saveFiles(f); ok({ data: err ? null : { path: path }, error: err }); };
                fr.onerror = function () { ok({ data: null, error: { message: 'No se pudo leer la foto' } }); };
                fr.readAsDataURL(blob);
              });
            },
            createSignedUrl: function (path) { var u = files()[path]; return Promise.resolve(u ? { data: { signedUrl: u }, error: null } : { data: null, error: { message: 'Foto no encontrada' } }); },
            getPublicUrl: function (path) { return { data: { publicUrl: files()[path] || '' } }; },
            remove: function (paths) { var f = files(); (paths || []).forEach(function (p) { delete f[p]; }); saveFiles(f); return Promise.resolve({ data: [], error: null }); }
          };
        }
      },
      channel: function () {
        var ch = { on: function (_t, filt, cb) { listeners.push({ table: filt && filt.table, cb: cb }); return ch; }, subscribe: function () { return ch; }, unsubscribe: function () { return Promise.resolve('ok'); } };
        return ch;
      },
      removeChannel: function () { return Promise.resolve('ok'); }
    };
  }

  window.supabase = { createClient: createClient };
  window.HoopoLocal = {
    db: db, reset: function () { mem = seed(); persist(['perfiles', 'gastos', 'conceptos', 'cobros', 'materiales', 'movimientos', 'furgonetas', 'categorias', 'horas_intervenciones', 'horas_descansos']); try { localStorage.removeItem(FILES_KEY); localStorage.removeItem(SES_KEY); } catch (e) {} },
    setRol: function (rol) { var p = (db().perfiles || []).filter(function (x) { return x.id === DEMO_USER.id; })[0]; if (p) { p.rol = rol; persist(['perfiles']); } },
    rol: function () { var p = (db().perfiles || []).filter(function (x) { return x.id === DEMO_USER.id; })[0]; return p ? p.rol : null; },
    /* Carga en este navegador una copia de seguridad de Stock (botón 💾 de la app real).
       No envía nada a ningún sitio: sustituye solo los datos de ejemplo de stock. */
    importarStock: function (b) {
      if (!b || !Array.isArray(b.materiales) || !Array.isArray(b.furgonetas)) throw new Error('El archivo no parece una copia de seguridad de Stock.');
      var D = db();
      D.furgonetas = b.furgonetas.map(function (f) { return Object.assign({}, f); });
      D.categorias = (b.categorias || []).map(function (c) { return Object.assign({}, c); });
      D.materiales = b.materiales.map(function (m) { return Object.assign({}, m); });
      D.movimientos = (b.movimientos || []).map(function (m) { var r = Object.assign({}, m); delete r.materiales; return r; });
      D._seq = D._seq || {};
      ['furgonetas', 'materiales', 'movimientos'].forEach(function (t) { D._seq[t] = D[t].reduce(function (mx, r) { return typeof r.id === 'number' && r.id > mx ? r.id : mx; }, 0); });
      var p = (D.perfiles || []).filter(function (x) { return x.id === DEMO_USER.id; })[0];
      var ids = D.furgonetas.map(function (f) { return f.id; });
      if (p && ids.indexOf(p.furgo_id) < 0) p.furgo_id = ids.filter(function (i) { return i !== 0; })[0] || ids[0] || 0;
      D._meta = Object.assign({}, D._meta || {}, { stock_importado: b.fecha || new Date().toISOString() });
      persist(['perfiles', 'furgonetas', 'categorias', 'materiales', 'movimientos']);
      return { furgonetas: D.furgonetas.length, categorias: D.categorias.length, materiales: D.materiales.length, movimientos: D.movimientos.length };
    },
    user: DEMO_USER
  };
})();
