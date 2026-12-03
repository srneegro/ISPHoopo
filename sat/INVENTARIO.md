# Hoopo SAT · versión de prueba: inventario de funciones

La web de `sat/` lleva **copias de las tres apps** (Gastos, Stock con horas extra y Mapa de caídas) con el diseño Hoopo SAT. El código de cada app es el mismo que el de producción. Solo cambian tres cosas:

1. Supabase se sustituye por `mock/supabase-local.js`, que guarda los datos en el navegador (`localStorage`) y reproduce las tablas, los triggers y las funciones RPC que usan las apps.
2. Se añade la hoja de estilos `hoopo-tema.css`.
3. Se quitan el service worker y el manifest, para que la prueba no se instale como si fuera la app real.

Los repositorios originales y sus bases de datos no se tocan.

Leyenda: ✅ funciona igual, porque es el mismo código («Probado» marca lo que he comprobado paso a paso) · 🟡 funciona, con diferencias · ❌ no se puede replicar sin servidor

## Gastos (gastos-tecnicos.github.io)

| Función | Estado | Nota |
|---|---|---|
| Resumen «Te deben», por entregar y entregado | ✅ | |
| Añadir, editar y borrar gastos (dieta, comisión, guardia, parking, zona azul) | ✅ | Probado: parking 3,50 € suma al total |
| Comisiones por unidades (fibra, línea móvil) y comisiones por WhatsApp | ✅ | |
| Aviso de duplicados | ✅ | |
| Estados: por entregar, entregado, cobrado. «Marcar como entregados» | ✅ | |
| Cobro en mano con reparto automático entre gastos | ✅ | Probado: 20 € marca 17 € y baja el total |
| Filtro «Qué cuenta en el total» por concepto y mes | ✅ | |
| Avisos (sin foto, meses sin entregar, días esperando) | ✅ | |
| PDF del mes | ✅ | Probado (`gastos-AAAA-MM.pdf`) |
| Informe mensual con la plantilla de Hoopo | ✅ | Probado |
| Exportar CSV y copia de seguridad (.zip) | ✅ | Probados |
| Conceptos y tarifas editables, importes rápidos | ✅ | |
| Horas extra dentro de Gastos | ✅ | Sin datos de ejemplo, igual que una cuenta nueva |
| Ajustes: nombre, empresa, zona, días de aviso | ✅ | |
| Foto del ticket | 🟡 | Se guarda en el navegador. Hay espacio para pocas fotos, no cientos |
| Cola sin conexión («Enviar ahora») | 🟡 | Nunca hace falta, porque no hay servidor al que enviar |
| Entrar y salir | 🟡 | Cualquier correo y contraseña entran. No hay cuentas |
| Reclamación con texto y PDF | 🟡 | El código está, pero la app original tampoco tiene botón que la abra |

## Stock (stocksat/stocksat)

| Función | Estado | Nota |
|---|---|---|
| Almacén principal y furgonetas, cambio de furgoneta | ✅ | |
| Pestañas consumibles, herramientas y «mío» | ✅ | |
| Botones + y −, con descuento automático del almacén | ✅ | Probado: +2 en la furgo resta 2 del almacén |
| Devolver al almacén | ✅ | Probado |
| Lista «Reponer» (cantidad por debajo del mínimo) | ✅ | 9 de ejemplo en Furgo David |
| Añadir y editar material, familias, borrar familia | ✅ | |
| Papelera y restaurar | ✅ | Probado |
| Entradas y salidas, revertir movimiento | ✅ | Probado |
| Movimientos del mes en Excel | ✅ | Probado (.xlsx) |
| Copia de seguridad completa (.json) | ✅ | Probado |
| PDF de «Reponer» | 🟡 | Abre la ventana de imprimir, igual que la original. En la vista previa de Claude no se abre, en GitHub Pages sí |
| Roles técnico y responsable, furgonetas de solo lectura | 🟡 | Se cambia a mano en Ajustes de la web. En la real depende de quién entra |

## Horas extra (dentro de Stock)

| Función | Estado | Nota |
|---|---|---|
| Intervenciones con tramos día, noche y madrugada, y factores | ✅ | Probado: 22:00–23:30 da 90 min ×1,8 = 2 h 42 a la bolsa |
| Validar y rechazar con motivo (responsable) | ✅ | Probado validar |
| Bolsa de descanso por persona y del equipo | ✅ | |
| Pedir descanso y aprobarlo | ✅ | Probado |
| Calendario del equipo | ✅ | |
| Ajustes de factores | ✅ | |
| PDF de horas | ✅ | Probado |
| Varias personas (José y David) | 🟡 | José está en los datos de ejemplo, pero no puede entrar él. Todo lo hace un solo usuario |

## Mapa de caídas (mapa-caidas.github.io)

| Función | Estado | Nota |
|---|---|---|
| Incidencia con título, OT, técnico, fecha y notas | ✅ | Viene una de ejemplo: «Caída zona Nueva» |
| Pegar el aviso y analizar texto | ✅ | Probado: 2 clientes pegados quedan como 2 puntos |
| Buscar direcciones (CartoCiudad y Nominatim) | ✅ | Son servicios públicos. Funcionan en GitHub Pages, pero no en la vista previa de Claude |
| Pinchar y mover puntos, colocar uno a uno | ✅ | |
| Zonas, radio, centro de las caídas y análisis | ✅ | |
| Incidencias guardadas (historial) | ✅ | |
| Exportar CSV, KML, GeoJSON, JSON, HTML y PNG | ✅ | Probados |
| Exportar PDF | 🟡 | Ventana de imprimir, igual que la original |
| Resumen en texto para WhatsApp | ✅ | |
| Fondo del mapa (IGN) | ✅ | En la vista previa de Claude no se ven las teselas |

## Portada nueva (solo en la web Hoopo SAT)

- Colores de hoopo.es (verde casi negro y turquesa), letra Poppins y el logo de Hoopo en blanco con sus proporciones. Las tres apps llevan el mismo tema.
- Inicio: la abubilla con cascos, «Servicio Técnico Hoopo» y el calendario de horas extra de todo el equipo, con los descansos pedidos y aprobados y las guardias. Se puede pasar de mes y tocar un día para ver qué hay.
- Pestañas que abren cada app completa.
- **Cargar tu copia de Stock**: en Ajustes puedes cargar el .json que descarga el botón 💾 del Stock real. Así salen tus furgonetas, familias, materiales y movimientos. Los datos se quedan solo en ese navegador.
- Ajustes de la prueba: ver como técnico o responsable, y volver a los datos de ejemplo.

## Mejoras en prueba (un commit cada una, para quitarlas por separado)

1. Sin logo ni título repetidos dentro de cada app.
2. Iconos de línea en vez de emojis en Stock (`stock/iconos.js`).
3. Avisos bajo el calendario: por reponer, gastos sin entregar, sin servicio.
4. Aviso de hoy y mañana: quién libra y quién está de guardia.
5. Modo claro opcional en Ajustes.

## Lo que no se puede replicar sin servidor

- **Login real y cuentas por persona.** Aquí entra cualquiera y siempre como David.
- **Datos compartidos entre técnicos y responsable.** Cada navegador tiene su copia. Lo que apuntas en el móvil no se ve en el ordenador.
- **Tiempo real entre dispositivos.** Solo se sincroniza entre pestañas del mismo navegador.
- **Fotos de tickets en la nube.** Se guardan en el navegador, con poco espacio.
- **Aprobaciones entre personas distintas** (validar horas, aprobar descansos). Se simulan cambiando el rol.
- **Seguridad por filas (RLS) de Supabase.** Aquí no hay nada que proteger porque no hay datos reales.

Para todo esto hace falta la base de datos unificada, que es el siguiente paso.
