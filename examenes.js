// Exámenes con cuenta atrás
function dias(fecha) {
  const [a, m, dia] = fecha.split('-').map(Number), hoy = new Date();
  return Math.round((Date.UTC(a, m - 1, dia) - Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 864e5);
}
function pintarEvaluaciones() {
  const asig = d.lista.find(a => a.id === $('exAsig').value);
  $('exEval').replaceChildren(new Option('Sin vincular a una nota', ''),
    ...(asig?.items || []).map(i => new Option(`Nota de: ${i.n || 'Sin nombre'}`, i.id)));
}
function pintarFormulario() {
  const elegida = $('exAsig').value || A().id;
  $('exAsig').replaceChildren(...d.lista.map(a => new Option(a.nombre || 'Sin nombre', a.id)));
  $('exAsig').value = elegida;
  if (!$('exAsig').value) $('exAsig').value = A().id;
  pintarEvaluaciones();
}
$('exAsig').onchange = pintarEvaluaciones;
const iso = f => f.toLocaleDateString('sv');
let mes = iso(new Date()).slice(0, 7), elegido = null;
const urgencia = n => n < 0 ? '' : n <= 3 ? 'rojo' : n <= 7 ? 'naranja' : 'verde';
const nombreAsig = ex => d.lista.find(a => a.id === ex.asig)?.nombre || 'Sin asignatura';
const colorDe = ex => d.lista.find(a => a.id === ex.asig)?.color || '#5c6370';
const cuentaAtras = n => n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `${n} días`;

const lunes = () => leer('semana', 'lun') !== 'dom';
const sumarMes = n => { const [a, m] = mes.split('-').map(Number); return iso(new Date(a, m - 1 + n, 1)).slice(0, 7); };
const textoMes = t => { const [a, m] = t.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); };
function rejillaDe(mesTxt, marcado) {
  const [a, m] = mesTxt.split('-').map(Number);
  const rejilla = el('div', 'rejilla');
  for (const x of lunes() ? 'LMXJVSD' : 'DLMXJVS') rejilla.append(el('small', '', x));
  const huecos = (new Date(a, m - 1, 1).getDay() + (lunes() ? 6 : 0)) % 7;
  for (let k = 0; k < huecos; k++) rejilla.append(el('div'));
  for (let n = 1; n <= new Date(a, m, 0).getDate(); n++) {
    const fecha = `${mesTxt}-${String(n).padStart(2, '0')}`;
    const delDia = d.examenes.filter(x => x.fecha === fecha);
    const b = el('button', '', String(n));
    if (fecha === iso(new Date())) b.classList.add('hoy');
    if (fecha === marcado) b.classList.add('elegido');
    if (delDia.length) {
      const principal = delDia.find(x => x.tipo === 'examen') || delDia[0];
      b.classList.add('con');
      if (principal.tipo === 'entrega') b.classList.add('entrega');
      if (delDia.every(x => x.hecha)) b.style.opacity = '.45';
      b.style.setProperty('--c', colorDe(principal));
      b.append(el('span', '', delDia.length > 1 ? `${delDia.length} cosas` : nombreAsig(principal).slice(0, 6)));
    }
    b.setAttribute('aria-label', `Día ${n}` + delDia.map(x => `, ${x.tipo} ${x.titulo || ''} de ${nombreAsig(x)}`).join(''));
    b.onclick = () => { elegido = elegido === fecha ? null : fecha; pintarExamenes(); };
    rejilla.append(b);
  }
  return rejilla;
}
function pintarCalendario() {
  const cabecera = el('div', 'mes');
  const antes = el('button', '', '‹'), despues = el('button', '', '›'), titulo = el('strong', '', textoMes(mes));
  titulo.id = 'tituloMes';
  antes.setAttribute('aria-label', 'Mes anterior'); despues.setAttribute('aria-label', 'Mes siguiente');
  antes.onclick = () => cambiarMes(-1); despues.onclick = () => cambiarMes(1);
  cabecera.append(antes, titulo, despues);
  const visor = el('div', 'visor');
  visor.append(rejillaDe(mes, elegido));
  $('calendario').replaceChildren(cabecera, visor);
}

// Archivo .ics (eventos de día completo con aviso la víspera) para Apple Calendar
function aCalendario(examenes) {
  const limpio = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
  const dia = f => f.replaceAll('-', '');
  const sello = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const eventos = examenes.flatMap(x => {
    const fin = new Date(x.fecha + 'T12:00:00'); fin.setDate(fin.getDate() + 1);
    const titulo = limpio(`${x.tipo === 'entrega' ? 'Entrega: ' : ''}${x.titulo || (x.tipo === 'entrega' ? 'Práctica' : 'Examen')} - ${nombreAsig(x)}`);
    return ['BEGIN:VEVENT', `UID:${x.id}@notas`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${dia(x.fecha)}`,
      `DTEND;VALUE=DATE:${dia(iso(fin))}`, `SUMMARY:${titulo}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${titulo}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT'];
  });
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Notas//ES', ...eventos, 'END:VCALENDAR', ''].join('\r\n');
  const enlace = document.createElement('a');
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    // En iOS, abrir el calendario como datos en la misma ventana
    enlace.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    enlace.target = '_self';
  } else {
    enlace.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    enlace.download = 'calendario.ics';
  }
  document.body.append(enlace); enlace.click(); enlace.remove();
}
$('verTodos').onclick = () => { elegido = null; pintarExamenes(); };
const proximos = () => d.examenes.filter(x => dias(x.fecha) >= 0 && !x.hecha);
$('todosCal').onclick = () => aCalendario(proximos());

// Deslizar de derecha a izquierda descubre el botón "Eliminar" (solo una fila abierta a la vez)
const ABIERTO = 96;
let cerrarFila = null;
function deslizable(tarjeta, alEliminar) {
  const caja = el('div', 'deslizable'), boton = el('button', 'borrar', 'Eliminar');
  boton.type = 'button';
  caja.append(boton, tarjeta);
  let x = 0, g = null, ignorar = false, abierta = false;
  const mover = nuevo => {
    x = nuevo;
    tarjeta.style.transform = x ? `translateX(${x}px)` : '';
    boton.style.width = `${Math.max(0, -x - 8)}px`;
    boton.style.visibility = x ? 'visible' : '';
  };
  const poner = si => {
    if (si && cerrarFila && cerrarFila !== cerrar) cerrarFila();
    abierta = si; caja.classList.toggle('abierta', si); mover(si ? -ABIERTO : 0);
    if (si) cerrarFila = cerrar; else if (cerrarFila === cerrar) cerrarFila = null;
  };
  const cerrar = () => poner(false);
  caja.onpointerdown = e => {
    ignorar = false;
    if (cerrarFila && cerrarFila !== cerrar) cerrarFila();
    if (e.isPrimary && e.button === 0) g = { x: e.clientX, y: e.clientY, base: x, activo: false };
  };
  caja.onpointermove = e => {
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.activo) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return void (g = null);
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) || (!abierta && dx > 0)) return;
      g.activo = true; caja.classList.add('arrastrando');
      try { caja.setPointerCapture(e.pointerId); } catch (err) {}
    }
    let nuevo = Math.min(0, g.base + dx);
    if (nuevo < -ABIERTO) nuevo = -ABIERTO + (nuevo + ABIERTO) * .3; // resistencia al pasarse
    mover(nuevo);
  };
  caja.onpointerup = caja.onpointercancel = e => {
    const activo = g?.activo; g = null;
    if (!activo) return;
    ignorar = true; caja.classList.remove('arrastrando');
    poner(e.type === 'pointerup' ? x < -ABIERTO / 2 : abierta);
  };
  // Tras deslizar no se pulsa nada; con la fila abierta, tocar la tarjeta la cierra
  caja.addEventListener('click', e => {
    if (ignorar || (abierta && !boton.contains(e.target))) {
      e.preventDefault(); e.stopPropagation();
      if (!ignorar) cerrar();
      ignorar = false;
    }
  }, true);
  boton.onclick = () => {
    caja.style.height = `${caja.offsetHeight}px`; caja.offsetHeight;
    caja.style.pointerEvents = 'none';
    Object.assign(caja.style, { height: '0px', marginBottom: '0px', opacity: '0' });
    setTimeout(alEliminar, 260);
  };
  boton.onfocus = () => { if (!abierta && boton.matches(':focus-visible')) poner(true); };
  return caja;
}
function pintarExamenes() {
  cerrarFila = null;
  completar();
  pintarCalendario();
  // Atrasadas y próximas primero (por fecha); hechas y pasadas al final
  const cerrado = x => x.hecha || (x.tipo === 'examen' && dias(x.fecha) < 0);
  const orden = [...d.examenes].sort((x, y) =>
    cerrado(x) - cerrado(y) || (cerrado(x) ? y.fecha.localeCompare(x.fecha) : x.fecha.localeCompare(y.fecha)));
  $('verTodos').hidden = !elegido;
  $('todosCal').hidden = !!elegido || !proximos().length;
  const visibles = orden.filter(x => !elegido || x.fecha === elegido);
  $('listaExamenes').replaceChildren(...visibles.map(ex => {
    const n = dias(ex.fecha), entrega = ex.tipo === 'entrega';
    const urg = cerrado(ex) ? '' : n < 0 ? 'rojo' : urgencia(n);
    const caja = el('div', `card examen ${urg}` + (cerrado(ex) ? ' pasado' : ''));
    caja.style.setProperty('--c', colorDe(ex));
    const info = el('div'), titulo = el('span', '', ex.titulo || (entrega ? 'Práctica' : 'Examen'));
    if (entrega) info.append(el('span', 'etiqueta', 'Entrega'));
    const [a, m, dia] = ex.fecha.split('-');
    info.append(titulo, el('small', '', `${nombreAsig(ex)} · ${dia}/${m}/${a}`));
    const cuenta = el('strong', '', ex.hecha ? 'Hecha' : n < 0 ? (entrega ? 'Atrasada' : 'Pasado') : cuentaAtras(n));
    cuenta.style.color = 'var(--e, inherit)';
    if (n >= 0 && !ex.hecha) {
      const cal = el('button', 'cal', 'Añadir a Apple Calendar');
      cal.onclick = () => aCalendario([ex]);
      info.append(cal);
    }
    if (entrega) {
      const hecha = el('button', 'hecha', ex.hecha ? '✅' : '⚪️');
      hecha.setAttribute('aria-label', 'Marcar como hecha'); hecha.setAttribute('aria-pressed', !!ex.hecha);
      hecha.onclick = () => { ex.hecha = !ex.hecha; guardar(); pintarExamenes(); };
      caja.append(hecha);
    }
    const x = el('button', 'quitar', '✕'); x.setAttribute('aria-label', 'Eliminar examen');
    const eliminar = () => quitar(d.examenes, ex, `"${ex.titulo || (entrega ? 'Entrega' : 'Examen')}" ${entrega ? 'eliminada' : 'eliminado'}`);
    x.onclick = eliminar;
    caja.append(info, cuenta, x);
    return deslizable(caja, eliminar);
  }));
  if (!visibles.length) $('listaExamenes').append(el('p', '', elegido ? 'Nada este día.' : 'Todavía no hay exámenes ni entregas.'));
}
$('formExamen').onsubmit = e => {
  e.preventDefault();
  if (!$('exFecha').value) return;
  const fecha = $('exFecha').value;
  mes = fecha.slice(0, 7); elegido = null;
  d.examenes.push({ id: nuevoId(), tipo: $('exTipo').value, eval: $('exEval').value, asig: $('exAsig').value, titulo: $('exTitulo').value.trim(), fecha: $('exFecha').value });
  $('exTitulo').value = $('exFecha').value = '';
  document.activeElement.blur();
  guardar(); pintarExamenes();
  $('fondoForm').hidden = true;
};
$('nuevoExamen').onclick = () => {
  pintarFormulario(); $('exTipo').value = 'examen'; $('exTitulo').value = ''; $('exFecha').value = elegido || ''; $('fondoForm').hidden = false;
};
$('cancelarExamen').onclick = () => { document.activeElement.blur(); $('fondoForm').hidden = true; };
$('fondoForm').onclick = e => { if (e.target === $('fondoForm')) $('cancelarExamen').onclick(); };

// Cambio de mes: la rejilla nueva entra pegada a la vieja (sin hueco), con flechas o deslizando
let animando = false, dedo = null;
const duracion0 = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 200;
const visor = () => $('calendario').querySelector('.visor');
// Coloca el mes vecino (n = 1 siguiente, -1 anterior) fuera de vista, al lado del actual
function prepararVecino(n) {
  const v = visor(), vieja = v.querySelector('.rejilla'), W = v.offsetWidth;
  v.style.height = vieja.offsetHeight + 'px';
  const nueva = rejillaDe(sumarMes(n), null);
  nueva.style.cssText = `position:absolute;top:0;left:0;width:100%;transform:translateX(${n * W}px)`;
  v.append(nueva);
  return { v, vieja, nueva, W, h0: vieja.offsetHeight, h1: nueva.offsetHeight };
}
const mover = (g, x) => { g.vieja.style.transform = `translateX(${x}px)`; g.nueva.style.transform = `translateX(${x + g.n * g.W}px)`; };
function terminar(n) { mes = sumarMes(n); elegido = null; animando = false; pintarExamenes(); }
// desde: desplazamiento actual en px (0 si viene de una flecha)
function completarCambio(g, desde) {
  const dur = Math.round(duracion0() * (1 - Math.abs(desde) / g.W) * 0.9 + 40 * (duracion0() > 0));
  const curva = `transform ${dur}ms cubic-bezier(.25,.8,.25,1)`;
  g.v.offsetWidth; // fija la posición de partida antes de animar
  g.vieja.style.transition = g.nueva.style.transition = curva;
  g.v.style.transition = `height ${dur}ms ease`;
  mover(g, -g.n * g.W); g.v.style.height = g.h1 + 'px';
  $('tituloMes').textContent = textoMes(sumarMes(g.n));
  setTimeout(() => terminar(g.n), dur + 20);
}
function cancelarCambio(g, desde) {
  const dur = Math.round(duracion0() * Math.abs(desde) / g.W * 0.9 + 40 * (duracion0() > 0));
  g.v.offsetWidth;
  g.vieja.style.transition = g.nueva.style.transition = `transform ${dur}ms cubic-bezier(.25,.8,.25,1)`;
  g.v.style.transition = `height ${dur}ms ease`;
  mover(g, 0); g.v.style.height = g.h0 + 'px';
  setTimeout(() => { g.nueva.remove(); g.v.style.height = g.v.style.transition = ''; g.vieja.style.transform = g.vieja.style.transition = ''; animando = false; }, dur + 20);
}
function cambiarMes(n) {
  if (animando) return;
  animando = true;
  const g = { ...prepararVecino(n), n };
  completarCambio(g, 0);
}
$('calendario').addEventListener('touchstart', e => {
  dedo = e.touches.length === 1 && !animando ? { x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, activo: false, g: null, t: Date.now() } : null;
}, { passive: true });
$('calendario').addEventListener('touchmove', e => {
  if (!dedo) return;
  const dx = e.touches[0].clientX - dedo.x, dy = e.touches[0].clientY - dedo.y;
  if (!dedo.activo) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
    dedo.activo = true; animando = true;
  }
  e.preventDefault();
  dedo.dx = dx;
  const n = dx < 0 ? 1 : -1;
  if (dedo.g?.n !== n) { dedo.g?.nueva.remove(); dedo.g = { ...prepararVecino(n), n }; }
  const g = dedo.g, p = Math.min(1, Math.abs(dx) / g.W);
  mover(g, dx);
  g.v.style.height = (g.h0 + (g.h1 - g.h0) * p) + 'px';
}, { passive: false });
function soltarCalendario(e) {
  const o = dedo; dedo = null;
  if (!o?.activo) return;
  const g = o.g, rapido = Math.abs(o.dx) / (Date.now() - o.t) > 0.5;
  if (e.type !== 'touchcancel' && (Math.abs(o.dx) > g.W * 0.25 || (Math.abs(o.dx) > 30 && rapido))) completarCambio(g, o.dx);
  else cancelarCambio(g, o.dx);
}
$('calendario').addEventListener('touchend', soltarCalendario);
$('calendario').addEventListener('touchcancel', soltarCalendario);
