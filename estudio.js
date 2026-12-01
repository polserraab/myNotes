// 11. Temporizador de estudio (se guarda la hora de inicio: sigue contando con la app cerrada)
const segundos = () => !d.crono ? 0 : d.crono.acumulado + (d.crono.inicio ? Math.max(0, (Date.now() - d.crono.inicio) / 1000) : 0);
const dos = n => String(Math.floor(n)).padStart(2, '0');
const duracion = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${dos(s % 3600 / 60)} min` : `${Math.floor(s / 60)} min`;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return (s >= 3600 ? `${Math.floor(s / 3600)}:` : '') + `${dos(s % 3600 / 60)}:${dos(s % 60)}`; };
const POMO = () => ({ foco: Number(leer('pFoco', '25')) * 60, corto: Number(leer('pCorto', '5')) * 60, largo: Number(leer('pLargo', '15')) * 60 });
const modoActual = () => d.crono?.modo || leer('modoEstudio', 'libre');
// Tiempo de estudio real: en Pomodoro solo cuentan las fases de foco
const estudiado = () => d.crono?.modo === 'pomo' ? d.crono.hecho + (d.crono.fase === 'foco' ? Math.min(segundos(), d.crono.dur) : 0) : segundos();
// Pasa a la fase siguiente si la actual ha terminado (o si se salta). Devuelve si hubo cambio.
function avanzar(saltar = false) {
  const c = d.crono, P = POMO();
  let t = segundos(), cambio = false;
  while (saltar || t >= c.dur) {
    const usado = saltar ? Math.min(t, c.dur) : c.dur;
    if (c.fase === 'foco') { c.hecho += usado; c.ciclo++; c.fase = 'desc'; c.dur = c.ciclo % 4 === 0 ? P.largo : P.corto; }
    else { c.fase = 'foco'; c.dur = P.foco; }
    t = saltar ? 0 : t - usado; saltar = false; cambio = true;
  }
  if (cambio) { c.acumulado = c.inicio ? 0 : t; if (c.inicio) c.inicio = Date.now() - t * 1000; }
  return cambio;
}
function pintarReloj() {
  const c = d.crono;
  if (modoActual() !== 'pomo') {
    const s = segundos();
    $('reloj').textContent = (s >= 3600 ? `${Math.floor(s / 3600)}:` : '') + `${dos(s % 3600 / 60)}:${dos(s % 60)}`;
    return;
  }
  const dur = c ? c.dur : POMO().foco, t = c ? segundos() : 0;
  $('reloj').textContent = mmss(dur - t);
  $('progreso').firstChild.style.width = Math.min(100, t / dur * 100) + '%';
  $('fase').textContent = !c || c.fase === 'foco' ? `Foco${c ? ' · pomodoro ' + (c.ciclo + 1) : ''}` : c.ciclo % 4 === 0 ? 'Descanso largo' : 'Descanso';
}
function pintarEstudio() {
  completar();
  if (d.crono?.modo === 'pomo' && avanzar()) guardar();
  const elegida = d.crono?.asig || $('estAsig').value || A().id;
  $('estAsig').replaceChildren(...d.lista.map(a => new Option(a.nombre || 'Sin nombre', a.id)));
  $('estAsig').value = elegida;
  if (!$('estAsig').value) $('estAsig').value = A().id;
  $('estAsig').disabled = !!d.crono;
  $('empezar').textContent = !d.crono ? 'Empezar' : d.crono.inicio ? 'Pausar' : 'Seguir';
  $('terminar').hidden = $('descartar').hidden = !d.crono;
  const pomo = modoActual() === 'pomo';
  marcarSeg($('segModo'), pomo ? 'pomo' : 'libre');
  for (const b of $('segModo').querySelectorAll('button')) b.disabled = !!d.crono;
  $('fase').hidden = $('progreso').hidden = !pomo; $('saltar').hidden = !(d.crono && pomo);
  $('progreso').classList.toggle('descanso', d.crono?.fase === 'desc');
  pintarReloj();
  const hoy = iso(new Date()), semana = new Date();
  semana.setDate(semana.getDate() - (semana.getDay() + (lunes() ? 6 : 0)) % 7);
  const desde = iso(semana), suma = lista => lista.reduce((t, x) => t + x.seg, 0);
  const resumen = el('div', 'card');
  resumen.append(el('strong', '', `Hoy: ${duracion(suma(d.sesiones.filter(x => x.fecha === hoy)))} · Semana: ${duracion(suma(d.sesiones.filter(x => x.fecha >= desde)))}`));
  for (const a of d.lista) {
    const suyas = d.sesiones.filter(x => x.asig === a.id);
    if (!suyas.length) continue;
    const linea = el('div', 'linea'), nombre = el('span'), punto = el('i', 'color');
    punto.style.background = a.color; nombre.append(punto, a.nombre || 'Sin nombre');
    linea.append(nombre, el('strong', '', duracion(suma(suyas))));
    resumen.append(linea);
  }
  const historial = el('div', 'card');
  historial.append(el('small', '', 'Últimas sesiones'));
  for (const x of d.sesiones.slice(-20).reverse()) {
    const linea = el('div', 'linea'), [a, m, dia] = x.fecha.split('-');
    const b = el('button', 'quitar', '✕'); b.setAttribute('aria-label', 'Eliminar sesión');
    b.onclick = () => quitar(d.sesiones, x, 'Sesión eliminada');
    linea.append(el('span', '', `${dia}/${m} · ${nombreAsig(x)}`), el('strong', '', duracion(x.seg)), b);
    historial.append(linea);
  }
  $('sesiones').replaceChildren(resumen, ...(d.sesiones.length ? [historial] : []));
}
$('empezar').onclick = () => {
  if (!d.crono) {
    const modo = leer('modoEstudio', 'libre');
    d.crono = { asig: $('estAsig').value, inicio: Date.now(), acumulado: 0, modo,
      ...(modo === 'pomo' ? { fase: 'foco', dur: POMO().foco, ciclo: 0, hecho: 0 } : {}) };
  }
  else if (d.crono.inicio) { d.crono.acumulado = segundos(); d.crono.inicio = null; }
  else d.crono.inicio = Date.now();
  guardar(); pintarEstudio();
};
$('terminar').onclick = () => {
  if (d.crono.modo === 'pomo') avanzar();
  const seg = Math.round(estudiado());
  if (seg < 60) {
    const corta = d.crono; delete d.crono; guardar(); pintarEstudio();
    return conDeshacer('Menos de 1 minuto: no se guarda', () => { d.crono = corta; });
  }
  d.sesiones.push({ id: nuevoId(), asig: d.crono.asig, fecha: iso(new Date()), seg });
  delete d.crono; guardar(); pintarEstudio();
};
$('descartar').onclick = () => {
  const anterior = d.crono; delete d.crono; guardar(); pintarEstudio();
  conDeshacer('Tiempo descartado', () => { d.crono = anterior; });
};
$('saltar').onclick = () => { avanzar(true); guardar(); pintarEstudio(); };
iniciarSeg($('segModo'), v => { poner('modoEstudio', v); pintarEstudio(); });
setInterval(() => {
  if (d.crono?.modo === 'pomo' && d.crono.inicio && avanzar()) {
    guardar(); navigator.vibrate?.(200);
    if (vistaActual === 'estudio') pintarEstudio();
  } else if (vistaActual === 'estudio' && d.crono?.inicio) pintarReloj();
}, 500);
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !['todas', 'examenes', 'estudio'].includes(vistaActual)) return;
  if (document.querySelector('.pregunta input')?.value) return; // no borrar una nota a medio escribir
  refrescar();
});
