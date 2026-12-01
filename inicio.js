// Menú lateral: botón o deslizando
function menu(abrir) {
  for (const e of [$('menu'), $('velo')]) { e.classList.remove('arrastrando'); e.classList.toggle('abierto', abrir); }
  $('menu').style.transform = $('velo').style.opacity = '';
  if (abrir) document.activeElement.blur();
}
$('abrir').onclick = () => menu(true);
$('velo').onclick = () => menu(false);
for (const b of $('menu').querySelectorAll('button')) b.onclick = () => ver(b.dataset.vista);

let gesto = null;
document.addEventListener('touchstart', e => {
  const abierto = $('menu').classList.contains('abierto');
  gesto = e.touches.length === 1 && !moviendo && (abierto || !e.target.closest('.deslizable.abierta, input, select, .seg, #calendario, #fondoForm, #paleta'))
    ? { x: e.touches[0].clientX, y: e.touches[0].clientY, abierto, dx: 0, activo: false } : null;
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!gesto || moviendo) return;
  const dx = e.touches[0].clientX - gesto.x, dy = e.touches[0].clientY - gesto.y;
  if (!gesto.activo) {
    if (Math.hypot(dx, dy) < 12) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.5 || (gesto.abierto ? dx > 0 : dx < 0)) return void (gesto = null);
    gesto.activo = true;
    $('menu').classList.add('arrastrando'); $('velo').classList.add('arrastrando');
  }
  e.preventDefault();
  gesto.dx = dx;
  const ancho = $('menu').offsetWidth;
  const x = Math.max(-ancho, Math.min(0, (gesto.abierto ? 0 : -ancho) + dx));
  $('menu').style.transform = `translateX(${x}px)`;
  $('velo').style.opacity = .4 * (1 + x / ancho);
}, { passive: false });
const finGesto = () => {
  if (gesto?.activo) menu(Math.abs(gesto.dx) > 80 ? !gesto.abierto : gesto.abierto);
  gesto = null;
};
document.addEventListener('touchend', finGesto);
document.addEventListener('touchcancel', finGesto);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
pintar();
// Con alguna nota guardada se empieza por la lista; si no, por la calculadora
const inicio = leer('inicio', 'auto');
if (inicio !== 'auto' && titulos[inicio]) ver(inicio);
else if (d.lista.some(a => a.items.some(i => String(i.v ?? '').trim() !== ''))) ver('todas');
