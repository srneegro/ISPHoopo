/* Hoopo SAT · Calendario laboral (contenido estático, sin base de datos).
   Convenio del metal de Granada, zona Motril. Para actualizarlo basta con tocar esta lista:
   añade o quita días con su fecha (AAAA-MM-DD), el tipo y el nombre.
   Tipos: 'andalucia' (festivo autonómico/nacional), 'local' (fiesta local de Motril),
          'convenio' (no laborable del convenio) y 'ajuste' (días de ajuste de jornada de la empresa). */
window.CALENDARIO_LABORAL = {
  anio: 2027,
  vacaciones: 21,
  jornadaHoras: 1760,
  /* Cuando la empresa publique el calendario definitivo: pon definitivo en true y añade los días 'ajuste'. */
  definitivo: false,
  fuente: { texto: 'fabricapyme.com · Calendario laboral metal Granada', url: 'https://fabricapyme.com/produccion/calendario-laboral-metal-granada/', consultado: '10 de diciembre de 2026' },
  dias: [
    { f: '2027-01-01', tipo: 'andalucia', nombre: 'Año Nuevo' },
    { f: '2027-01-06', tipo: 'andalucia', nombre: 'Epifanía del Señor (Reyes)' },
    { f: '2027-03-01', tipo: 'andalucia', nombre: 'Día de Andalucía (se pasa del domingo 28 de febrero)' },
    { f: '2027-03-25', tipo: 'andalucia', nombre: 'Jueves Santo' },
    { f: '2027-03-26', tipo: 'andalucia', nombre: 'Viernes Santo' },
    { f: '2027-05-03', tipo: 'local', nombre: 'Fiesta local de Motril' },
    { f: '2027-05-04', tipo: 'convenio', nombre: 'Día de convenio (se pasa del 3 de mayo, que ya es fiesta local)' },
    { f: '2027-06-24', tipo: 'local', nombre: 'Fiesta local de Motril' },
    { f: '2027-08-16', tipo: 'andalucia', nombre: 'Asunción de la Virgen (se pasa del domingo 15 de agosto)' },
    { f: '2027-10-12', tipo: 'andalucia', nombre: 'Fiesta Nacional de España' },
    { f: '2027-11-01', tipo: 'andalucia', nombre: 'Todos los Santos' },
    { f: '2027-12-06', tipo: 'andalucia', nombre: 'Día de la Constitución' },
    { f: '2027-12-08', tipo: 'andalucia', nombre: 'Inmaculada Concepción' },
    { f: '2027-12-24', tipo: 'convenio', nombre: 'Nochebuena (no laborable de convenio)' },
    { f: '2027-12-31', tipo: 'convenio', nombre: 'Nochevieja (no laborable de convenio)' },
  ],
  notas: [
    'El 1 de mayo (Fiesta del Trabajo) y el 25 de diciembre (Navidad) caen en sábado en 2027.',
    'Fiestas locales de Motril: Resolución de 23 de octubre de 2026 (BOJA de 29 de octubre de 2026).',
  ],
};
