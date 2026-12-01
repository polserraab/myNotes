// Selector de color: rejilla de tonos + color libre (sirve para asignaturas y para la app)
function paletaDe(actual, alElegir) {
  const caja = el('div', 'paleta');
  const celdas = PALETA.map(c => {
    const b = el('button', 'tono'); b.type = 'button'; b.dataset.c = c; b.style.background = c;
    b.setAttribute('aria-label', 'Color ' + c); b.onclick = () => alElegir(c, true);
    return b;
  });
  const libre = el('label', 'tono arcoiris'), entrada = document.createElement('input');
  libre.setAttribute('aria-label', 'Color personalizado');
  entrada.type = 'color'; entrada.value = esColor(actual) ? actual : '#7a1834';
  entrada.oninput = () => alElegir(oscurecer(entrada.value), false);
  entrada.onchange = () => alElegir(oscurecer(entrada.value), true);
  libre.append(entrada);
  caja.append(...celdas, libre);
  caja.marcar = c => {
    let enPaleta = false;
    for (const b of celdas) { const on = b.dataset.c === c.toLowerCase(); b.setAttribute('aria-pressed', on); enPaleta ||= on; }
    libre.setAttribute('aria-pressed', !enPaleta);
    libre.style.background = enPaleta ? '' : c;
  };
  caja.marcar(actual);
  return caja;
}
function cerrarPaleta() { $('paleta').classList.remove('abierto'); $('paleta').querySelector('.hoja').style.transform = ''; }
$('colorAsig').onclick = () => {
  const a = A();
  $('paletaTitulo').textContent = a.nombre || 'Asignatura';
  const p = paletaDe(a.color, (c, cerrar) => {
    a.color = c; guardar(); $('colorAsig').style.background = c; p.marcar(c);
    if (cerrar) cerrarPaleta();
  });
  $('paletaGrid').replaceChildren(p);
  $('paleta').classList.add('abierto');
};
$('paleta').onclick = e => { if (e.target === $('paleta')) cerrarPaleta(); };
// Cerrar la hoja arrastrándola hacia abajo
{
  const hoja = $('paleta').querySelector('.hoja'); let g = null;
  hoja.addEventListener('pointerdown', e => { if (e.isPrimary) g = { y: e.clientY, dy: 0, mov: false }; });
  hoja.addEventListener('pointermove', e => {
    if (!g) return;
    const dy = e.clientY - g.y;
    if (!g.mov) { if (dy < 8) return; g.mov = true; hoja.classList.add('arrastrando'); try { hoja.setPointerCapture(e.pointerId); } catch (x) {} }
    g.dy = Math.max(0, dy); hoja.style.transform = `translateY(${g.dy}px)`;
  });
  const fin = () => {
    if (!g) return;
    const { mov, dy } = g; g = null;
    hoja.classList.remove('arrastrando');
    if (!mov) return;
    if (dy > 90) cerrarPaleta(); else hoja.style.transform = '';
  };
  hoja.addEventListener('pointerup', fin); hoja.addEventListener('pointercancel', fin);
}
// Ajustes
const cristal = c => c.querySelector('.cristal');
// Coloca el cristal bajo la opción marcada (con animación elástica o sin ella)
function colocar(caja, animar) {
  const b = caja.querySelector('[aria-checked="true"]'), h = cristal(caja);
  if (!b || !b.offsetWidth) return;
  const x = b.offsetLeft, cambio = h.dataset.x !== undefined && h.dataset.x !== String(x);
  h.dataset.x = x;
  if (!animar) h.style.transition = 'none';
  h.style.width = b.offsetWidth + 'px'; h.style.transform = `translateX(${x}px)`;
  if (!animar) { h.offsetWidth; h.style.transition = ''; }
  else if (cambio) { h.classList.remove('mueve'); h.offsetWidth; h.classList.add('mueve'); }
}
function marcarSeg(caja, valor) {
  for (const b of caja.querySelectorAll('button')) b.setAttribute('aria-checked', b.dataset.v === valor);
  colocar(caja, true);
}
// Selector con cristal líquido: toque, o arrastrar el cristal con el dedo
function iniciarSeg(caja, alElegir) {
  const h = document.createElement('i'); h.className = 'cristal'; caja.prepend(h);
  const botones = [...caja.querySelectorAll('button')];
  for (const b of botones) b.onclick = () => { if (!b.disabled) alElegir(b.dataset.v); };
  let g = null, suprimir = false;
  caja.addEventListener('pointerdown', e => {
    if (e.target.closest('button')?.disabled || e.button > 0) return;
    g = { x: e.clientX, mov: false }; h.classList.add('tocado');
  });
  caja.addEventListener('pointermove', e => {
    if (!g) return;
    if (!g.mov) { if (Math.abs(e.clientX - g.x) < 6) return; g.mov = true; h.classList.add('arrastra'); try { caja.setPointerCapture(e.pointerId); } catch (x) {} }
    const r = caja.getBoundingClientRect(), w = h.offsetWidth;
    h.style.transform = `translateX(${Math.max(0, Math.min(r.width - w, e.clientX - r.left - w / 2))}px)`;
  });
  const soltar = e => {
    if (!g) return;
    const arrastro = g.mov; g = null;
    h.classList.remove('tocado', 'arrastra');
    if (!arrastro) return;
    suprimir = true; setTimeout(() => { suprimir = false; }, 60);
    if (e.type === 'pointerup') {
      const cx = e.clientX - caja.getBoundingClientRect().left;
      const centro = b => Math.abs(b.offsetLeft + b.offsetWidth / 2 - cx);
      alElegir(botones.filter(b => !b.disabled).reduce((m, b) => centro(b) < centro(m) ? b : m).dataset.v);
    }
    colocar(caja, true);
  };
  caja.addEventListener('pointerup', soltar); caja.addEventListener('pointercancel', soltar);
  caja.addEventListener('pointerleave', () => { if (g && !g.mov) { g = null; h.classList.remove('tocado'); } });
  caja.addEventListener('click', e => { if (suprimir) { e.stopPropagation(); e.preventDefault(); } }, true);
}
const POMO_DEF = [['pFoco', '25'], ['pCorto', '5'], ['pLargo', '15']];
function pintarAjustes() {
  marcarSeg($('segTema'), leer('tema', 'auto'));
  marcarSeg($('segSemana'), leer('semana', 'lun'));
  $('selInicio').value = leer('inicio', 'auto');
  for (const [id, def] of POMO_DEF) $(id).value = leer(id, def);
  const actual = () => { const c = leer('acento', '#7a1834'); return /^\d$/.test(c) ? (ACENTOS[Number(c)] || ACENTOS[0])[0] : esColor(c) ? c : '#7a1834'; };
  if (!$('acentos').firstChild) {
    const pa = paletaDe(actual(), (c) => { poner('acento', c); aplicarAcento(); pa.marcar(c); });
    $('acentos').append(pa);
  }
  $('acentos').firstChild.marcar(actual());
  $('confirmarBorrado').hidden = true;
}
for (const [id] of POMO_DEF) $(id).onchange = e => poner(id, e.target.value);
iniciarSeg($('segTema'), v => {
  document.documentElement.classList.add('cambiando');
  poner('tema', v); aplicarTema(); pintarAjustes();
  setTimeout(() => document.documentElement.classList.remove('cambiando'), 500);
});
iniciarSeg($('segSemana'), v => { poner('semana', v); pintarAjustes(); });
iniciarSeg($('segCuatri'), v => { A().cuatri = v; marcarSeg($('segCuatri'), v); guardar(); });
addEventListener('resize', () => document.querySelectorAll('.seg').forEach(c => colocar(c, false)));
$('selInicio').onchange = e => poner('inicio', e.target.value);
document.querySelector('[data-ir]').onclick = e => ver(e.currentTarget.dataset.ir);
$('borrarTodo').onclick = () => { $('confirmarBorrado').hidden = false; };
$('noBorrar').onclick = () => { $('confirmarBorrado').hidden = true; };
$('siBorrar').onclick = () => {
  d = { actual: 0, lista: [nueva(1)] }; completar(); guardar();
  $('toast').hidden = true; $('estAsig').value = $('exAsig').value = ''; editando = false; elegido = null; abiertas.clear();
  pintar(); ver('calc');
};
// Bloquea el arrastre de la pantalla (iOS), salvo en la lista cuando no cabe
document.addEventListener('touchmove', e => {
  if (moviendo) return e.preventDefault();
  const l = [$('items'), $('res'), $('listaExamenes'), $('sesiones'), ...document.querySelectorAll('.vista:not(#examenes):not(#estudio)')].find(c => c.contains(e.target));
  if (!(l && l.scrollHeight > l.clientHeight)) e.preventDefault();
}, { passive: false });
