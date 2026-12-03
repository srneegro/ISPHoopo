/* Hoopo SAT · Mapa de caídas guardado en Supabase («Stock Hoopo», tabla mapa.datos).
   Solo con «Datos reales». El Mapa sigue trabajando con su almacenamiento del navegador,
   pero al abrirlo se cargan los datos de la base y cada cambio se sube a la base.
   Quién puede leer y escribir lo decide la base (acceso.permisos, app «mapa»). */
(function () {
  'use strict';
  var real = false; try { real = localStorage.getItem('hoopo-sat-modo') === 'real'; } catch (e) {}
  window.__HOOPO_MAPA_NUBE__ = real;
  if (!real) return;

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

  /* 1) Lectura al abrir, antes de que arranque el Mapa (petición síncrona con la sesión guardada). */
  var s = sesion();
  if (!s || !s.access_token || !s.user) { estado.error = 'sin sesión'; ponerLocales({}); aviso('Entra con tu usuario en Inicio para ver el Mapa con los datos de la base.'); return; }
  var uid = s.user.id;
  try {
    var x = new XMLHttpRequest();
    x.open('GET', URL_REAL + '/rest/v1/datos?select=claves&user_id=eq.' + uid, false);
    x.setRequestHeader('apikey', KEY_REAL);
    x.setRequestHeader('Authorization', 'Bearer ' + s.access_token);
    x.setRequestHeader('Accept-Profile', 'mapa');
    x.send();
    if (x.status === 200) {
      var filas = JSON.parse(x.responseText || '[]');
      ponerLocales(filas.length ? filas[0].claves : {});
      estado.ok = true;
    } else {
      estado.error = 'HTTP ' + x.status + ' ' + x.responseText;
    }
  } catch (e) { estado.error = e.message; }
  if (!estado.ok) {
    ponerLocales({});
    aviso(/JWT|401/.test(estado.error || '') ? 'Tu sesión ha caducado: vuelve a Inicio y recarga para ver el Mapa.' : 'No se ha podido leer el Mapa de la base. Lo que apuntes ahora no se guardará.');
    return;
  }

  /* 2) Escritura: cada cambio en el Mapa se sube a la base (agrupado, 1 s después). */
  var pend = null;
  function subir() {
    pend = null;
    var t = (sesion() || {}).access_token; if (!t) return;
    fetch(URL_REAL + '/rest/v1/datos?on_conflict=user_id', {
      method: 'POST', keepalive: true,
      headers: { apikey: KEY_REAL, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'Content-Profile': 'mapa', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: uid, claves: clavesLocales() })
    }).then(function (r) { if (!r.ok) return r.text().then(function (b) { throw new Error(r.status + ' ' + b); }); estado.error = null; })
      .catch(function (e) { estado.error = e.message; aviso('No se ha podido guardar el Mapa en la base: ' + e.message); });
  }
  function cambio() { clearTimeout(pend); pend = setTimeout(subir, 1000); }
  var P = Storage.prototype, pSet = P.setItem, pDel = P.removeItem;
  P.setItem = function (k, v) { pSet.call(this, k, v); if (this === ls && String(k).indexOf(PREF) === 0) cambio(); };
  P.removeItem = function (k) { pDel.call(this, k); if (this === ls && String(k).indexOf(PREF) === 0) cambio(); };
  window.addEventListener('pagehide', function () { if (pend) { clearTimeout(pend); subir(); } });
})();
