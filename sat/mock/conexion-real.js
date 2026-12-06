/* Hoopo SAT · modo «Datos reales». Stock, horas extra y Gastos guardan de verdad.
   Se activa en Ajustes de la web. Conecta las apps a la base unificada «Stock Hoopo»
   (Stock y horas en el esquema public, Gastos en el esquema gastos) con el usuario de cada uno.
   Si se vuelve a poner GASTOS_ESCRITURA = false, en Gastos cualquier intento de guardar, borrar o subir
   fotos se corta aquí, antes de salir del navegador. */
(function () {
  'use strict';
  var URL_REAL = 'https://bechbjblvkosdmbmhqhs.supabase.co';
  var KEY_REAL = 'sb_publishable_udJhbUxIcPs2jgTrjAhc2w_ijxP-8k_'; // clave pública (la misma que usa la app de Stock)
  var lib = window.supabase;
  if (!lib || !lib.createClient) { console.error('[Hoopo SAT] No se pudo cargar supabase-js'); return; }
  var original = lib.createClient.bind(lib);
  /* Stock y horas extra escriben de verdad (la app de Stock de siempre usa esta misma base).
     Gastos sigue en solo lectura: la app de Gastos original usa otro proyecto y no hay que separar los datos. */
  var esGastosApp = /\/gastos\//.test(location.pathname);
  /* EL DÍA DEL CAMBIO a Gastos nuevo (cuando el equipo deje la app vieja): poner true. */
  var GASTOS_ESCRITURA = true; // activado el 3-dic: el equipo deja la app de Gastos vieja
  var SOLO_LECTURA = esGastosApp && !GASTOS_ESCRITURA;
  var RPC_LECTURA = { horas_personas: 1 };
  var esGastos = esGastosApp;

  function errorLectura(que) { return { data: null, count: null, status: 403, statusText: 'Solo lectura', error: { message: 'Gastos está en solo lectura en la web nueva mientras se use la app de Gastos de siempre: no se ha guardado nada (' + que + ').', code: 'SOLO_LECTURA' } }; }
  /* Objeto encadenable que acepta cualquier .select().eq().single()... y acaba en error de solo lectura. */
  function bloqueado(que) {
    var res = errorLectura(que), p = Promise.resolve(res);
    var h = { get: function (t, k) {
      if (k === 'then') return p.then.bind(p);
      if (k === 'catch') return p.catch.bind(p);
      if (k === 'finally') return p.finally.bind(p);
      return function () { return prox; };
    } };
    var prox = new Proxy(function () {}, h);
    return prox;
  }
  function envolverBuilder(b, tabla) {
    return new Proxy(b, { get: function (t, k) {
      if (SOLO_LECTURA && (k === 'insert' || k === 'update' || k === 'upsert' || k === 'delete')) return function () { return bloqueado(k + ' en ' + tabla); };
      var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    } });
  }
  function envolverStorage(st) {
    return new Proxy(st, { get: function (t, k) {
      var v = t[k];
      if (k !== 'from') return typeof v === 'function' ? v.bind(t) : v;
      return function (bucket) {
        var b = t.from(bucket);
        return new Proxy(b, { get: function (bt, bk) {
          if (SOLO_LECTURA && /^(upload|update|remove|move|copy|uploadToSignedUrl|createSignedUploadUrl)$/.test(bk)) return function () { return Promise.resolve(errorLectura('foto')); };
          var bv = bt[bk]; return typeof bv === 'function' ? bv.bind(bt) : bv;
        } });
      };
    } });
  }
  function envolverAuth(a) {
    return new Proxy(a, { get: function (t, k) {
      if (SOLO_LECTURA && (k === 'updateUser')) return function () { return Promise.resolve(errorLectura('ajustes de usuario')); };
      var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    } });
  }
  function crear(opciones) {
    var c = original(URL_REAL, KEY_REAL, opciones || {});
    return new Proxy(c, { get: function (t, k) {
      if (k === 'from') return function (tabla) { return envolverBuilder(t.from(tabla), tabla); };
      if (k === 'schema') return function (s) { var sc = t.schema(s); return { from: function (tabla) { return envolverBuilder(sc.from(tabla), s + '.' + tabla); }, rpc: function (n, a, o) { return (!SOLO_LECTURA || RPC_LECTURA[n]) ? sc.rpc(n, a, o) : bloqueado('función ' + n); } }; };
      if (k === 'rpc') return function (n, a, o) { return (!SOLO_LECTURA || RPC_LECTURA[n]) ? t.rpc(n, a, o) : bloqueado('función ' + n); };
      if (k === 'storage') return envolverStorage(t.storage);
      if (k === 'auth') return envolverAuth(t.auth);
      var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    } });
  }
  /* Las apps llaman a createClient con la dirección de ejemplo: aquí se cambia por la real.
     Gastos vive en el esquema «gastos» de la base unificada. */
  lib.createClient = function () { return crear(esGastos ? { db: { schema: 'gastos' } } : {}); };

  /* Para la portada: misma interfaz que el simulador (HoopoLocal), rellenada con datos reales. */
  var cache = null, usuario = { id: null, email: '' }, cliente = null, clienteGastos = null;
  function cli() { return cliente || (cliente = crear({})); }
  function cliG() { return clienteGastos || (clienteGastos = crear({ db: { schema: 'gastos' } })); }
  window.HoopoLocal = {
    real: true, soloLectura: SOLO_LECTURA, user: usuario, errores: [],
    db: function () { return cache || { gastos: [], perfiles: [], furgonetas: [], materiales: [], horas_descansos: [], horas_intervenciones: [], _meta: {} }; },
    cargar: async function () {
      var c = cli(), H = window.HoopoLocal; H.errores = [];
      var s = await c.auth.getSession(), ses = s && s.data && s.data.session;
      if (!ses) { cache = null; usuario.id = null; usuario.email = ''; return false; }
      usuario.id = ses.user.id; usuario.email = ses.user.email;
      var meta = ses.user.user_metadata || {};
      function q(p, nombre) { return p.then(function (r) { if (r.error) { H.errores.push(nombre + ': ' + r.error.message); return []; } return r.data || []; }, function (e) { H.errores.push(nombre + ': ' + e.message); return []; }); }
      var r = await Promise.all([
        q(c.from('perfiles').select('*'), 'perfiles'),
        q(c.from('furgonetas').select('*'), 'furgonetas'),
        q(c.from('materiales').select('id,nombre,cantidad,minimo,tipo,activo,furgo_id,borrado_en'), 'materiales'),
        q(c.from('horas_descansos').select('*'), 'horas_descansos'),
        q(c.from('horas_intervenciones').select('*'), 'horas_intervenciones'),
        q(cliG().from('gastos').select('id,user_id,importe,estado,fecha'), 'gastos')
      ]);
      cache = { perfiles: r[0], furgonetas: r[1], materiales: r[2], horas_descansos: r[3], horas_intervenciones: r[4], gastos: r[5], _meta: { nombre: meta.nombre || meta.full_name || String(ses.user.email || '').split('@')[0] } };
      return true;
    },
    entrar: function (email, pass) { return cli().auth.signInWithPassword({ email: email, password: pass }); },
    salir: function () { return cli().auth.signOut(); },
    rol: function () { var p = (window.HoopoLocal.db().perfiles || []).filter(function (x) { return x.id === usuario.id; })[0]; return p ? p.rol : null; },
    setRol: function () {}, reset: function () {}, importarStock: function () { throw new Error('Con datos reales no se cargan copias.'); }
  };
})();
