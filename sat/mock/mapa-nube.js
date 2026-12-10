/* Hoopo SAT · Mapa de caídas guardado en Supabase («Stock Hoopo», tabla mapa.datos).
   El Mapa sigue trabajando con su almacenamiento del navegador,
   pero al abrirlo se cargan los datos de la base y cada cambio se sube a la base.
   Quién puede leer y escribir lo decide la base (acceso.permisos, app «mapa»). */
(function () {
  'use strict';
  /* Limpieza única de lo que dejó el antiguo modo de ejemplo (igual que en supabase-local.js). */
  try { if (localStorage.getItem('hoopo-sat-modo') !== 'real') { var vk = []; for (var j = 0; j < localStorage.length; j++) { var kk = localStorage.key(j); if (kk && (kk.indexOf('mapa-caidas') === 0 || kk === 'hoopo-sat-mapa-sembrado')) vk.push(kk); } vk.forEach(function (k) { localStorage.removeItem(k); }); localStorage.setItem('hoopo-sat-modo', 'real'); } } catch (e) {}
  window.__HOOPO_MAPA_NUBE__ = true;

  var URL_REAL = 'https://bechbjblvkosdmbmhqhs.supabase.co';
  var KEY_REAL = 'sb_publishable_udJhbUxIcPs2jgTrjAhc2w_ijxP-8k_';
  var AUTH_KEY = 'sb-bechbjblvkosdmbmhqhs-auth-token';
  var PREF = 'mapa-caidas';
  var ls = window.localStorage, setOrig = ls.setItem.bind(ls), delOrig = ls.removeItem.bind(ls);
  var estado = { ok: false, error: null };
  window.HoopoMapaNube = estado;

  function sesion() { try { return JSON.parse(ls.getItem(AUTH_KEY) || 'null'); } catch (e) { return null; } }
  function clavesLocales() { var o = {}; for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(PREF) === 0) o[k] = ls.getItem(k); } return o; }
  function ponerLocales(c) {
    Object.keys(clavesLocales()).forEach(function (k) { delOrig(k); });
    Object.keys(c || {}).forEach(function (k) { if (k.indexOf(PREF) === 0 && typeof c[k] === 'string') setOrig(k, c[k]); });
  }
  function aviso(txt) {
    var pon = function () { var d = document.createElement('div'); d.textContent = txt; d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px 14px;border-radius:12px;background:#3a2a00;color:#ffe7a3;font:14px/1.4 Poppins,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)'; document.body.appendChild(d); };
    if (document.body) pon(); else document.addEventListener('DOMContentLoaded', pon);
  }

  /* Control de sincronización (claves fuera del prefijo «mapa-caidas», así no se suben ni las ve el Mapa):
     - SYNC_KEY: de quién son los datos de este navegador, huella de lo último que se guardó bien en la base
       y si hay cambios de este navegador que aún no han llegado a la base.
     - COPIA_KEY: cambios de este navegador que no llegaron a la base, apartados para no perderlos nunca. */
  var SYNC_KEY = 'hoopo-mapa-sync', COPIA_KEY = 'hoopo-mapa-copia-sin-subir';
  function leerJson(k) { try { return JSON.parse(ls.getItem(k) || 'null'); } catch (e) { return null; } }
  function huella(c) { var o = c || {}, t = JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; })), h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return t.length + ':' + h; }
  function vacio(c) { return !c || !Object.keys(c).length; }
  var sync = leerJson(SYNC_KEY) || {};
  function guardarSync() { try { setOrig(SYNC_KEY, JSON.stringify(sync)); } catch (e) {} }
  /* Las copias en conflicto se guardan con su fecha en una clave propia que nunca se borra sola. */
  function apartarConflicto(c) { try { setOrig('hoopo-mapa-conflicto-' + Date.now(), JSON.stringify(c)); delOrig(COPIA_KEY); } catch (e) {} }

  /* 0) Si quedaron cambios sin subir, se apartan antes de tocar nada: así ningún paso de abajo puede borrarlos. */
  if (sync.pendiente && sync.uid) {
    var previa = leerJson(COPIA_KEY); if (previa && previa.claves) apartarConflicto(previa);
    var locales0 = clavesLocales();
    if (!vacio(locales0)) { try { setOrig(COPIA_KEY, JSON.stringify({ uid: sync.uid, base: sync.huella || null, claves: locales0, guardada: new Date().toISOString() })); } catch (e) {} }
    sync.pendiente = false; guardarSync();
  }
  function ofrecerDescarga(copia, txt) {
    var pon = function () {
      var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px 14px;border-radius:12px;background:#3a2a00;color:#ffe7a3;font:14px/1.4 Poppins,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)';
      var p = document.createElement('div'); p.textContent = txt; d.appendChild(p);
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Descargar copia (.json)'; b.style.cssText = 'margin-top:8px;padding:8px 12px;border-radius:999px;border:1px solid #ffe7a3;background:transparent;color:#ffe7a3;font:inherit;cursor:pointer';
      b.onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' })); a.download = 'mapa-copia-sin-subir.json'; a.click(); };
      d.appendChild(b); document.body.appendChild(d);
    };
    if (document.body) pon(); else document.addEventListener('DOMContentLoaded', pon);
  }

  /* 1) Lectura al abrir, antes de que arranque el Mapa (petición síncrona con la sesión guardada). */
  var s = sesion();
  if (!s || !s.access_token || !s.user) { estado.error = 'sin sesión'; ponerLocales({}); aviso('Entra con tu usuario en Inicio para ver el Mapa con los datos de la base.'); return; }
  var uid = s.user.id, servidor = null;
  try {
    var x = new XMLHttpRequest();
    x.open('GET', URL_REAL + '/rest/v1/datos?select=claves&user_id=eq.' + encodeURIComponent(uid), false);
    x.setRequestHeader('apikey', KEY_REAL);
    x.setRequestHeader('Authorization', 'Bearer ' + s.access_token);
    x.setRequestHeader('Accept-Profile', 'mapa');
    x.send();
    if (x.status === 200) {
      var filas = JSON.parse(x.responseText || '[]');
      servidor = (filas.length && filas[0].claves) || {};
      estado.ok = true;
    } else {
      estado.error = 'HTTP ' + x.status + ' ' + x.responseText;
    }
  } catch (e) { estado.error = e.message; }
  if (!estado.ok) {
    /* Sin conexión con la base: si los datos de este navegador son de este mismo usuario se dejan a la vista
       (no se borran); si son de otra persona, se quitan de la pantalla. No se sube nada. */
    if (sync.uid !== uid) ponerLocales({});
    aviso(/JWT|401/.test(estado.error || '') ? 'Tu sesión ha caducado: vuelve a Inicio y recarga para ver el Mapa.' : 'No se ha podido leer el Mapa de la base. Ves la última copia de este móvil; lo que apuntes ahora no se guardará en la base.');
    return;
  }

  /* 2) ¿Había cambios de este navegador sin subir? */
  var copia = leerJson(COPIA_KEY), subirYa = false;
  if (copia && copia.uid === uid && copia.claves) {
    if (copia.base && copia.base === huella(servidor)) {
      /* La base no ha cambiado desde la última vez que se guardó bien: los cambios de este móvil son los más nuevos. Se recuperan y se suben. */
      ponerLocales(copia.claves); subirYa = true;
    } else {
      /* La base ha cambiado desde otro sitio: se muestra la base y la copia de este móvil se conserva para descargarla. No se pisa nada. */
      ponerLocales(servidor);
      apartarConflicto(copia);
      ofrecerDescarga(copia,'Este móvil tenía cambios del Mapa que no llegaron a la base, pero la base ha cambiado desde otro sitio. Ves lo que hay en la base y la copia de este móvil se guarda aparte: no se ha perdido nada.');
    }
  } else {
    if (copia && copia.uid !== uid && copia.claves) apartarConflicto(copia); /* copia de otra persona: se guarda aparte, no se borra */
    ponerLocales(servidor);
  }
  sync = { uid: uid, huella: huella(servidor), pendiente: false }; guardarSync();

  /* 3) Escritura: cada cambio en el Mapa se sube a la base (agrupado, 1 s después). */
  var pend = null, LIMITE_KEEPALIVE = 60000; /* el navegador rechaza peticiones keepalive de más de 64 KB */
  function subir() {
    pend = null;
    var t = (sesion() || {}).access_token; if (!t) return;
    var claves = clavesLocales();
    /* Seguro: nunca se sube un Mapa vacío encima de uno que tenía datos. */
    if (vacio(claves) && sync.huella && sync.huella !== huella({})) { estado.error = 'vacío: no se sube'; return; }
    var body = JSON.stringify({ user_id: uid, claves: claves }), h = huella(claves);
    fetch(URL_REAL + '/rest/v1/datos?on_conflict=user_id', {
      method: 'POST', keepalive: body.length < LIMITE_KEEPALIVE,
      headers: { apikey: KEY_REAL, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'Content-Profile': 'mapa', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: body
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (b) { throw new Error(r.status + ' ' + b); });
      estado.error = null;
      /* Solo se da por guardado si no ha habido otro cambio mientras se subía. */
      sync.huella = h; if (h === huella(clavesLocales())) { sync.pendiente = false; try { delOrig(COPIA_KEY); } catch (e) {} }
      guardarSync();
    }).catch(function (e) { estado.error = e.message; aviso('No se ha podido guardar el Mapa en la base: ' + e.message + '. Los cambios se quedan en este móvil y se subirán la próxima vez.'); });
  }
  function cambio() { if (!sync.pendiente) { sync.pendiente = true; guardarSync(); } clearTimeout(pend); pend = setTimeout(subir, 1000); }
  if (subirYa) { sync.pendiente = true; guardarSync(); setTimeout(subir, 0); }
  var P = Storage.prototype, pSet = P.setItem, pDel = P.removeItem;
  P.setItem = function (k, v) { pSet.call(this, k, v); if (this === ls && String(k).indexOf(PREF) === 0) cambio(); };
  P.removeItem = function (k) { pDel.call(this, k); if (this === ls && String(k).indexOf(PREF) === 0) cambio(); };
  window.addEventListener('pagehide', function () { if (pend) { clearTimeout(pend); subir(); } });
})();
