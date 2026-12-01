// Vista con todas las asignaturas
const abiertas = new Set();
function el(tag, clase = '', texto = '') {
  const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e;
}
// Media ponderada por créditos de las asignaturas con todo evaluado
function media(asigs) {
  let suma = 0, creditos = 0, cerradas = 0;
  for (const a of asigs) {
    const inf = informe(a), c = num(a.cred);
    if (inf.error || !inf.completa || !(c > 0)) continue;
    suma += inf.puntos * c; creditos += c; cerradas++;
  }
  return `${creditos ? 'Media ' + f(suma / creditos) : 'Media —'} (${cerradas}/${asigs.length} cerradas)`;
}
function cabeceraMedia(titulo, asigs, nivel = '') {
  const c = el('div', 'semestre ' + nivel), total = asigs.reduce((s, a) => s + (num(a.cred) > 0 ? num(a.cred) : 0), 0);
  c.append(el('strong', '', `${titulo} · ${f(total)} ECTS`), el('span', '', media(asigs)));
  return c;
}
function tarjetaProximo() {
  const ex = d.examenes.filter(x => x.tipo === 'examen' && !x.hecha && dias(x.fecha) >= 0)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  if (!ex) return null;
  const b = el('button', 'card proximo');
  b.style.setProperty('--c', colorDe(ex));
  const linea = el('strong');
  linea.append(el('span', '', `${ex.titulo || 'Examen'} · ${nombreAsig(ex)}`), el('span', '', cuentaAtras(dias(ex.fecha))));
  b.append(el('small', '', 'Próximo examen'), linea);
  b.onclick = () => { mes = ex.fecha.slice(0, 7); elegido = null; ver('examenes'); };
  return b;
}
// Cuando pasa un examen (o se completa una entrega vinculada), pide la nota
function tarjetaPregunta() {
  for (const ex of d.examenes) {
    const asig = d.lista.find(a => a.id === ex.asig);
    const toca = ex.tipo === 'examen' ? dias(ex.fecha) < 0 : ex.eval && (ex.hecha || dias(ex.fecha) < 0);
    if (!asig || !toca || ex.noPedir) continue;
    const vacias = asig.items.filter(i => !String(i.v).trim());
    const vinculada = asig.items.find(i => i.id === ex.eval);
    if (ex.eval ? !vinculada || String(vinculada.v).trim() : !vacias.length) continue;
    const caja = el('form', 'card pregunta');
    caja.append(el('small', '', '¿Ya tienes la nota?'), el('p', '', `${ex.titulo || 'Examen'} · ${asig.nombre}`));
    const elegir = el('select'); elegir.setAttribute('aria-label', 'Evaluación donde guardar la nota');
    const opciones = ex.eval ? [vinculada] : vacias;
    elegir.append(...opciones.map(i => new Option(`${i.n || 'Sin nombre'} (${i.p || 0} %)`, i.id)));
    const nota = el('input'); nota.inputMode = 'decimal'; nota.placeholder = 'Nota sobre 10'; nota.setAttribute('aria-label', 'Nota obtenida');
    const fila = el('div', 'row'), si = el('button', '', 'Guardar nota'), no = el('button', 'sec', 'No preguntar');
    no.type = 'button';
    no.onclick = () => { ex.noPedir = true; guardar(); pintarTodas(); };
    caja.onsubmit = e => {
      e.preventDefault();
      const v = num(nota.value);
      if (v === null || !(v >= 0 && v <= 10)) { nota.value = ''; nota.placeholder = 'Tiene que ser de 0 a 10'; return; }
      asig.items.find(i => i.id === elegir.value).v = nota.value.trim();
      ex.eval = elegir.value; ex.noPedir = true; document.activeElement.blur(); guardar(); pintar(); pintarTodas();
    };
    fila.append(si, no); caja.append(elegir, nota, fila);
    return caja;
  }
  return null;
}

function pintarTodas() {
  completar();
  const cursos = [...new Set(d.lista.map(a => a.curso))].sort((a, b) => a - b);
  const partes = [tarjetaPregunta(), tarjetaProximo()];
  if (cursos.length > 1) partes.push(cabeceraMedia('Total', d.lista));
  for (const c of cursos) {
    const delCurso = d.lista.filter(a => a.curso === c);
    const cuatris = [...new Set(delCurso.map(a => a.cuatri))].sort();
    const unico = cuatris.length === 1;
    partes.push(cabeceraMedia(unico ? `${c}.º curso · ${cuatris[0]}.º cuatrimestre` : `${c}.º curso`, delCurso, 'curso'));
    for (const q of cuatris) {
      const asigs = delCurso.filter(a => a.cuatri === q), grupo = el('div');
      grupo.append(...asigs.map(tarjeta));
      if (!unico) partes.push(cabeceraMedia(`${q}.º cuatrimestre`, asigs, 'sub'));
      partes.push(grupo);
    }
  }
  $('todas').replaceChildren(...partes.filter(Boolean));
}

function tarjeta(a) {
    const inf = informe(a);
    const valor = inf.error ? '—' : inf.hecho || inf.completa ? f(inf.puntos) : '—';
    const estado = inf.error || (inf.suspendida ? '⚠️ mínimo' : inf.completa ? 'final' : inf.hecho ? `acumulado · ${f(inf.hecho)} % evaluado` : 'sin notas');
    const lineas = a.items.map(i => {
      const v = num(i.v), p = num(i.p) ?? 0;
      const aporta = v !== null && Number.isFinite(v * p) ? ` · aporta ${f(v * p / 100)}` : '';
      return `<div class="linea"><span>${esc(i.n || 'Sin nombre')}<small>${esc(i.p || 0)} %${i.m ? ' · mín. ' + esc(i.m) : ''}${aporta}</small></span><strong>${v === null ? '—' : esc(i.v)}</strong></div>`;
    }).join('');
    const caja = document.createElement('section');
    caja.className = `card asignatura ${inf.nivel || ''}` + (abiertas.has(a) ? ' abierta' : '');
    caja.innerHTML = `<button class="cabecera" aria-expanded="${abiertas.has(a)}"><span><i class="color" style="background:${esColor(a.color) ? a.color : COLORES[0]}"></i>${esc(a.nombre || 'Sin nombre')}</span>
      <span class="valor"><strong>${valor}</strong><small>${estado}</small></span><span class="flecha">›</span></button>
      <div class="desglose"><div><div class="contenido">${lineas}<div class="informe">${inf.html}</div>
      <button class="sec ir">Editar notas</button></div></div></div>`;
    const cab = caja.querySelector('.cabecera');
    let espera, inicio, arrastrada = false;
    cab.onpointerdown = e => {
      arrastrada = false; clearTimeout(espera);
      if (moviendo || !e.isPrimary || e.button !== 0) return;
      inicio = { x: e.clientX, y: e.clientY };
      espera = setTimeout(() => {
        if (!caja.isConnected || $('todas').hidden || $('menu').classList.contains('abierto')) return;
        arrastrada = true;
        const actual = A();
        const mismo = x => x.curso === a.curso && x.cuatri === a.cuatri, delGrupo = d.lista.filter(mismo);
        reordenar(caja, e.pointerId, inicio.y, $('todas'), delGrupo, () => {
          let k = 0;
          d.lista = d.lista.map(x => mismo(x) ? delGrupo[k++] : x);
          d.actual = d.lista.indexOf(actual); pintar(); pintarTodas();
        }, 12, caja.parentElement);
      }, 400);
    };
    cab.onpointermove = e => { if (inicio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 8) clearTimeout(espera); };
    cab.onpointerup = cab.onpointercancel = () => clearTimeout(espera);
    caja.oncontextmenu = e => e.preventDefault();
    cab.onclick = () => {
      if (arrastrada) return void (arrastrada = false);
      const abierta = caja.classList.toggle('abierta');
      abiertas[abierta ? 'add' : 'delete'](a);
      cab.setAttribute('aria-expanded', abierta);
    };
    caja.querySelector('.ir').onclick = () => { d.actual = d.lista.indexOf(a); guardar(); pintar(); ver('calc'); };
    return caja;
}

const titulos = { todas: 'Asignaturas', calc: 'Notas', sim: 'Simulador', examenes: 'Exámenes', estudio: 'Estudio', copia: 'Copia', config: 'Ajustes' };
function ver(vista) {
  vistaActual = vista;
  if (vista === 'estudio') pintarEstudio();
  cerrarPaleta();
  if (vista === 'todas') pintarTodas();
  if (vista === 'examenes') { pintarFormulario(); pintarExamenes(); }
  if (vista === 'copia') { $('aviso').textContent = ''; $('confirmar').hidden = true; $('archivo').value = ''; }
  $('fondoForm').hidden = true;
  for (const v in titulos) $(v).hidden = v !== vista;
  if (vista === 'config') pintarAjustes();
  document.querySelectorAll('.seg').forEach(c => colocar(c, false));
  $('leyenda').hidden = vista !== 'todas';
  $('titulo').textContent = titulos[vista];
  const marcada = vista === 'sim' ? 'calc' : vista === 'copia' ? 'config' : vista;
  for (const b of $('menu').querySelectorAll('button')) {
    if (b.dataset.vista === marcada) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  menu(false);
  colocarAviso();
}

// Simulador: trabaja sobre una copia de la asignatura
let copiaSim;
function simular() {
  copiaSim = JSON.parse(JSON.stringify(A()));
  $('simNombre').textContent = copiaSim.nombre || 'Sin nombre';
  const resultado = () => { $('simRes').innerHTML = informe(copiaSim).html; };
  $('simItems').replaceChildren(...copiaSim.items.map(i => {
    const r = document.createElement('div'); r.className = 'linea';
    const info = document.createElement('span'); info.textContent = i.n || 'Sin nombre';
    const peso = document.createElement('small'); peso.textContent = `${i.p || 0} %` + (i.m ? ` · mín. ${i.m}` : '');
    info.append(peso);
    const nota = campo(i, 'v', 's', 'Nota');
    nota.setAttribute('aria-label', 'Nota simulada');
    nota.oninput = () => { i.v = nota.value; resultado(); };
    r.append(info, nota);
    return r;
  }));
  resultado();
}
$('simular').onclick = () => { simular(); ver('sim'); $('sim').scrollTop = 0; };
$('simReset').onclick = simular;
$('simVolver').onclick = () => ver('calc');
