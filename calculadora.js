// Eliminar con opción de deshacer
let avisoTimer;
// En Exámenes flota justo encima de los botones, sin taparlos
function colocarAviso() {
  const boton = vistaActual === 'examenes' ? $('nuevoExamen').getBoundingClientRect() : null;
  $('toast').style.bottom = boton?.height ? `${innerHeight - boton.top + 10}px` : '';
}
function cerrarAviso() {
  $('toast').classList.add('saliendo');
  avisoTimer = setTimeout(() => { $('toast').hidden = true; }, 200);
}
function conDeshacer(texto, deshacer) {
  clearTimeout(avisoTimer);
  const aviso = $('toast');
  aviso.querySelector('span').textContent = texto;
  aviso.classList.remove('saliendo');
  aviso.hidden = true; aviso.offsetWidth; aviso.hidden = false; // repite la animación de entrada
  colocarAviso();
  aviso.querySelector('button').onclick = () => { clearTimeout(avisoTimer); cerrarAviso(); deshacer(); guardar(); refrescar(); colocarAviso(); };
  avisoTimer = setTimeout(cerrarAviso, 6000);
}
function quitar(datos, cosa, texto) {
  const n = datos.indexOf(cosa);
  if (n < 0) return;
  datos.splice(n, 1); guardar(); refrescar();
  conDeshacer(texto, () => datos.splice(Math.min(n, datos.length), 0, cosa));
}
let vistaActual = 'calc';
function refrescar() {
  d.actual = Math.max(0, Math.min(d.actual, d.lista.length - 1));
  pintar();
  if (vistaActual === 'todas') pintarTodas();
  if (vistaActual === 'examenes') pintarExamenes();
  if (vistaActual === 'estudio') pintarEstudio();
}

// Arrastre vertical de una fila ya levantada
function reordenar(caja, puntero, y0, lista, datos, repintar, hueco, contenedor = lista) {
  const filas = [...contenedor.children], de = filas.indexOf(caja);
  const pos = filas.map(e => ({ top: e.offsetTop, alto: e.offsetHeight }));
  const paso = pos[de].alto + hueco, scroll0 = lista.scrollTop;
  const maxScroll = lista.scrollHeight - lista.clientHeight;
  let y = y0, a = de, cuadro;
  moviendo = true;
  caja.setPointerCapture(puntero);
  caja.classList.add('levantada');
  document.activeElement.blur();
  navigator.vibrate?.(15);

  function mover() {
    // Desplaza la lista sola al acercarse a un borde
    const borde = lista.getBoundingClientRect();
    if (y < borde.top + 30) lista.scrollTop = Math.max(0, lista.scrollTop - 5);
    if (y > borde.bottom - 30) lista.scrollTop = Math.min(maxScroll, lista.scrollTop + 5);
    const min = pos[0].top - pos[de].top;
    const ultimo = pos[pos.length - 1];
    const max = ultimo.top + ultimo.alto - pos[de].top - pos[de].alto;
    const dy = Math.max(min, Math.min(max, y - y0 + lista.scrollTop - scroll0));
    const arriba = pos[de].top + dy, abajo = arriba + pos[de].alto;
    a = de;
    pos.forEach((p, n) => {
      const centro = p.top + p.alto / 2;
      if (n > de && abajo > centro) a = n;
      if (n < de && arriba < centro && n < a) a = n;
    });
    filas.forEach((e, n) => {
      if (n === de) return;
      const s = n > de && n <= a ? -paso : n < de && n >= a ? paso : 0;
      e.style.transform = s ? `translateY(${s}px)` : '';
    });
    caja.style.transform = `translateY(${dy}px)`;
    cuadro = requestAnimationFrame(mover);
  }
  mover();

  const seguir = e => { if (e.pointerId === puntero) y = e.clientY; };
  const fin = e => {
    if (e.pointerId !== puntero) return;
    cancelAnimationFrame(cuadro);
    removeEventListener('pointermove', seguir);
    removeEventListener('pointerup', fin);
    removeEventListener('pointercancel', fin);
    if (e.type === 'pointercancel') {
      a = de;
      filas.forEach(f => { if (f !== caja) f.style.transform = ''; });
    }
    const destino = a > de ? pos[a].top + pos[a].alto - pos[de].alto : pos[a].top;
    caja.classList.add('soltando');
    caja.style.transform = `translateY(${destino - pos[de].top}px)`;
    setTimeout(() => {
      datos.splice(a, 0, datos.splice(de, 1)[0]);
      const s = lista.scrollTop;
      moviendo = false;
      repintar();
      lista.scrollTop = s;
    }, 240);
  };
  addEventListener('pointermove', seguir);
  addEventListener('pointerup', fin);
  addEventListener('pointercancel', fin);
}

function fila(i) {
  const asignatura = A();
  const el = (tag, clase, texto = '') => {
    const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e;
  };
  const caja = el('div', 'fila'), fondo = el('div', 'fondo', 'Eliminar'), r = el('div', 'row');
  const x = el('button', 'quitar', editando ? '🗑' : '✕');
  x.setAttribute('aria-label', editando ? 'Eliminar evaluación' : 'Vaciar nota');
  if (editando) {
    x.onclick = () => eliminar();
    r.append(campo(i, 'n', 'n', 'Nombre'), campo(i, 'p', 's', '%'), campo(i, 'm', 's', 'Mín'), x);
  } else {
    const info = el('div', 'info', i.n || 'Sin nombre');
    info.append(el('small', '', `${i.p || 0} %` + (i.m ? ` · mín. ${i.m}` : '')));
    x.onclick = () => { i.v = ''; pintar(); };
    r.append(info, campo(i, 'v', 's', 'Nota'), x);
  }
  caja.append(fondo, r);

  let borrando = false;
  function eliminar() {
    if (borrando) return;
    borrando = true;
    fondo.style.visibility = 'visible';
    caja.style.height = caja.offsetHeight + 'px';
    caja.style.pointerEvents = 'none';
    r.style.transform = 'translateX(-105%)';
    setTimeout(() => Object.assign(caja.style, { height: '0px', marginBottom: '0px', opacity: '0' }), 220);
    setTimeout(() => {
      quitar(asignatura.items, i, `"${i.n || 'Evaluación'}" eliminada`);
    }, 490);
  }

  // Deslizar de derecha a izquierda para eliminar
  let inicio = null, dx = 0, deslizando = false, ignorarClic = false;
  let espera;
  caja.onpointerdown = e => {
    ignorarClic = false;
    clearTimeout(espera);
    if (moviendo || borrando || !e.isPrimary || e.button !== 0) return;
    inicio = { x: e.clientX, y: e.clientY }; dx = 0;
    // Mantener pulsado (fuera de casillas y botones) levanta la fila
    if (e.target.closest('input, button')) return;
    espera = setTimeout(() => {
      if (!inicio || deslizando || !caja.isConnected) return;
      const y = inicio.y;
      inicio = null; ignorarClic = true;
      reordenar(caja, e.pointerId, y, $('items'), asignatura.items, pintar, 8);
    }, 400);
  };
  caja.oncontextmenu = e => { if (!e.target.closest('input')) e.preventDefault(); };
  caja.onpointermove = e => {
    if (!inicio) return;
    const mx = e.clientX - inicio.x, my = e.clientY - inicio.y;
    if (Math.hypot(mx, my) > 8) clearTimeout(espera);
    if (!deslizando) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) return void (inicio = null);
      if (mx > -10 || Math.abs(mx) < Math.abs(my)) return;
      deslizando = true;
      caja.setPointerCapture(e.pointerId);
      caja.classList.add('arrastrando');
      fondo.style.visibility = 'visible';
      document.activeElement.blur();
    }
    dx = Math.min(0, mx);
    r.style.transform = `translateX(${dx}px)`;
  };
  const soltar = e => {
    clearTimeout(espera);
    inicio = null;
    if (!deslizando) return;
    deslizando = false; ignorarClic = true;
    caja.classList.remove('arrastrando');
    if (e.type === 'pointerup' && -dx > caja.offsetWidth * 0.4) return eliminar();
    r.style.transform = '';
    setTimeout(() => { if (!deslizando && !borrando) fondo.style.visibility = ''; }, 260);
  };
  caja.onpointerup = caja.onpointercancel = soltar;
  caja.addEventListener('click', e => {
    if (ignorarClic) { e.preventDefault(); e.stopPropagation(); ignorarClic = false; }
  }, true);
  return caja;
}

function pintar() {
  $('asig').replaceChildren(...d.lista.map((a, n) => new Option(a.nombre, n)));
  $('asig').value = d.actual;
  $('nombre').value = A().nombre;
  $('obj').value = A().objetivo;
  completar();
  $('cred').value = A().cred;
  $('curso').value = A().curso; marcarSeg($('segCuatri'), A().cuatri);
  $('colorAsig').style.background = A().color;
  $('editar').textContent = editando ? 'Listo' : 'Editar';
  $('ayuda').textContent = editando ? 'Nombre · peso % · nota mínima (opcional)' : 'Desliza a la izquierda para eliminar · mantén pulsado el nombre para mover';
  $('items').replaceChildren(...A().items.map(fila));
  calcular();
}

$('asig').onchange = e => { d.actual = Number(e.target.value); pintar(); };
$('mas').onclick = () => { const { curso, cuatri } = A(); d.lista.push({ ...nueva(d.lista.length + 1), curso, cuatri, color: COLORES[d.lista.length % COLORES.length] }); d.actual = d.lista.length - 1; pintar(); };
$('borrar').onclick = () => {
  const asig = A(), n = d.actual;
  let relleno = null;
  d.lista.splice(n, 1);
  if (!d.lista.length) { relleno = nueva(1); d.lista.push(relleno); }
  d.actual = 0; guardar(); pintar();
  conDeshacer(`"${asig.nombre || 'Asignatura'}" eliminada`, () => {
    // Quita la asignatura de relleno solo si no se ha tocado
    if (relleno && d.lista.includes(relleno) && relleno.items.every(i => !i.v)) d.lista.splice(d.lista.indexOf(relleno), 1);
    d.lista.splice(Math.min(n, d.lista.length), 0, asig);
    d.actual = d.lista.indexOf(asig);
  });
};
$('item').onclick = () => {
  A().items.push({ id: nuevoId(), n: '', p: '', v: '' }); editando = true; pintar();
  $('items').scrollTop = $('items').scrollHeight;
};
$('editar').onclick = () => { editando = !editando; pintar(); };
$('nombre').oninput = e => { A().nombre = e.target.value; calcular(); };
$('obj').oninput = e => { A().objetivo = e.target.value; calcular(); };
$('curso').onchange = e => { A().curso = e.target.value; guardar(); };
$('cred').oninput = e => { A().cred = e.target.value; guardar(); };
