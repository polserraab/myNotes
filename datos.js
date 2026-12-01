const $ = id => document.getElementById(id);
const COLORES = ['#7a1834', '#0a63c9', '#1f7a3a', '#b35300', '#6b3fa0', '#00727a', '#b0185f', '#5c6370'];
// Colores a elegir (todos permiten texto blanco encima); además hay uno libre
const PALETA = ['#c62828', '#e53935', '#d81b60', '#b0185f', '#7a1834', '#8e24aa',
  '#6b3fa0', '#3949ab', '#0d2f6b', '#0a63c9', '#1e88e5', '#00727a',
  '#00897b', '#1f7a3a', '#43a047', '#1b5e20', '#9e7a00', '#b35300',
  '#ef6c00', '#d84315', '#5d4037', '#455a64', '#5c6370'];
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const nueva = n => ({ id: nuevoId(), nombre: 'Asignatura ' + n, objetivo: '5', items: [
  { n: 'Parcial 1', p: '30', v: '' }, { n: 'Parcial 2', p: '30', v: '' }, { n: 'Prácticas', p: '40', v: '' }] });
let d;
try { d = JSON.parse(localStorage.getItem('notas')); } catch (e) {}
if (!d) d = { actual: 0, lista: [nueva(1)] };
const A = () => d.lista[d.actual];
function completar() {
  d.examenes ??= []; d.sesiones ??= [];
  d.lista.forEach((a, n) => {
    a.id ||= nuevoId(); a.cred ??= '6'; a.color = esColor(a.color) ? a.color : COLORES[n % COLORES.length];
    if (a.curso == null) { const m = Number(a.sem) || 1; a.curso = String(Math.ceil(m / 2)); a.cuatri = String((m - 1) % 2 + 1); } // antes: semestre 1-10
    a.cuatri ||= '1'; delete a.sem;
    for (const i of a.items) i.id ||= nuevoId();
  });
  for (const x of d.examenes) { x.id ||= nuevoId(); x.tipo ||= 'examen'; }
}
completar();
const num = s => String(s).trim() === '' ? null : Number(String(s).replace(',', '.'));
const f = x => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const guardar = () => { completar(); try { localStorage.setItem('notas', JSON.stringify(d)); } catch (e) {} };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const arriba = x => f(Math.ceil(x * 100 - 1e-6) / 100);

function calcular() {
  guardar();
  $('asig').options[d.actual].textContent = A().nombre || 'Sin nombre';
  $('res').innerHTML = informe(A()).html;
}

// Resultado de una asignatura: texto, puntos acumulados y estado
function informe(asig) {
  let total = 0, hecho = 0, puntos = 0, mal = false;
  const pend = [], suspendidas = [];
  asig.items.forEach((i, k) => {
    const p = num(i.p) ?? 0, v = num(i.v), m = num(i.m ?? '') ?? 0;
    const nombre = esc(i.n || 'Evaluación ' + (k + 1));
    if (!(p >= 0 && p <= 100) || !(m >= 0 && m <= 10) || (v !== null && !(v >= 0 && v <= 10))) { mal = true; return; }
    total += p;
    if (v !== null) {
      hecho += p; puntos += p * v / 100;
      if (v < m) suspendidas.push(`${nombre} (${f(v)}, mínimo ${f(m)})`);
    } else if (p > 0 || m > 0) pend.push({ nombre, p, m });
  });
  const obj = num(asig.objetivo);
  if (mal || obj === null || !(obj >= 0 && obj <= 10))
    return { error: 'revisa los datos', html: '<span class="aviso">Revisa los datos: pesos de 0 a 100, notas y mínimos de 0 a 10.</span>' };
  if (Math.abs(total - 100) > 0.01)
    return { error: 'pesos ≠ 100 %', html: `<span class="aviso">Los pesos suman ${f(total)} %. Tienen que sumar 100 %.</span>` };

  let html = suspendidas.length ? `<p class="aviso">⚠️ No llegas al mínimo en: ${suspendidas.join(', ')}</p>` : '';
  // Nota final si en cada pendiente se saca x, o su mínimo si es mayor
  const final = x => pend.reduce((s, e) => s + e.p * Math.max(x, e.m) / 100, puntos);
  if (!pend.length) {
    const llega = puntos >= obj - 1e-9;
    const t = !llega ? 'No llegas al objetivo' : suspendidas.length ? 'Llegas de media, pero falta un mínimo' : 'Objetivo conseguido 🎉';
    html += `${t}<b>Media: ${f(puntos)}</b>`;
  } else if (final(10) < obj - 1e-9) {
    html += 'Para tu objetivo en lo que falta<b>No es posible 😕</b>';
  } else {
    let lo = 0, hi = 10;
    if (final(0) >= obj - 1e-9) hi = 0;
    else for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (final(c) >= obj) hi = c; else lo = c; }
    const conMinimo = pend.some(e => e.m > hi + 1e-6);
    if (conMinimo)
      html += 'Necesitas como mínimo' + pend.map(e => `<p>${e.nombre}: <strong>${arriba(Math.max(hi, e.m))}</strong>${e.m > hi + 1e-6 ? ' (nota mínima)' : ''}</p>`).join('');
    else
      html += `Necesitas en lo que falta (${f(total - hecho)} %)<b>${hi <= 0 ? 'Ya lo tienes 🎉' : arriba(hi)}</b>`;
  }
  // Color según la nota más alta que aún necesitas
  let nivel = '';
  if (!pend.length) nivel = puntos >= obj - 1e-9 && !suspendidas.length ? 'verde' : 'rojo';
  else if (final(10) < obj - 1e-9) nivel = 'rojo';
  else if (hecho) {
    let lo = 0, hi = 10;
    for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (final(c) >= obj - 1e-9) hi = c; else lo = c; }
    const peor = Math.max(...pend.map(e => Math.max(hi, e.m)));
    nivel = peor > 7.5 ? 'rojo' : peor > 5.01 || suspendidas.length ? 'naranja' : 'verde';
  }
  return { nivel, html: html + `Puntos acumulados: ${f(puntos)} de 10`, puntos, hecho,
    completa: !pend.length, suspendida: suspendidas.length > 0 };
}

function campo(i, k, clase, etiqueta) {
  const e = document.createElement('input');
  e.className = clase; e.value = i[k] ?? ''; e.placeholder = etiqueta; e.setAttribute('aria-label', etiqueta);
  if (clase === 's') e.inputMode = 'decimal';
  e.oninput = () => { i[k] = e.value; calcular(); };
  return e;
}

let editando = false, moviendo = false;
