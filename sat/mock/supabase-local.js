/* Hoopo SAT · conexión con la base de datos real («Stock Hoopo»).
   Todas las páginas cargan este archivo en lugar de supabase-js: aquí se carga supabase-js
   y mock/conexion-real.js, que conecta con la base unificada. Los cambios se guardan de verdad.
   (Antes había un modo «datos de ejemplo» que vivía en el navegador; se quitó el 10-dic-2026.) */
(function () {
  /* Limpieza única de lo que dejó el antiguo modo de ejemplo en este navegador. Solo si el navegador
     estaba en modo ejemplo: si ya estaba en «real», no se toca nada (el Mapa puede tener cambios sin subir). */
  try {
    var ls = window.localStorage;
    if (ls.getItem('hoopo-sat-modo') !== 'real') {
      var borrar = [];
      for (var i = 0; i < ls.length; i++) {
        var k = ls.key(i);
        if (k && (k.indexOf('hoopo-sat-db-') === 0 || k.indexOf('hoopo-sat-files-') === 0 || k.indexOf('hoopo-sat-session-') === 0 ||
            k === 'hoopo-sat-mapa-sembrado' || k.indexOf('mapa-caidas') === 0)) borrar.push(k);
      }
      borrar.forEach(function (k) { ls.removeItem(k); });
      ls.setItem('hoopo-sat-modo', 'real');
    }
  } catch (e) {}
  window.__HOOPO_REAL__ = true;
  var base = (document.currentScript && document.currentScript.src || '').replace(/supabase-local\.js.*$/, '');
  document.write('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"><\/script>' +
    '<script src="' + base + 'conexion-real.js?v=20261210-4"><\/script>');
})();
