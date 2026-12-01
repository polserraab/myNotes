// Ajustes guardados (tema, color, semana, inicio)
const leer = (k, def = '') => { try { return localStorage.getItem(k) || def; } catch (e) { return def; } };
const poner = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// Colores: utilidades (hex #rrggbb)
const esColor = c => /^#[0-9a-f]{6}$/i.test(c);
function aHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
  let h = 0, sat = 0;
  if (dd) {
    sat = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn);
    h = (mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4) * 60;
  }
  return [h, sat * 100, l * 100];
}
function deHsl(h, sat, l) {
  sat /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
const luz = hex => {
  const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map(i => f(parseInt(hex.slice(i, i + 2), 16)));
  return .2126 * r + .7152 * g + .0722 * b;
};
// Oscurece un color claro hasta que el texto blanco se lea sobre él
function oscurecer(hex) {
  let [h, sat, l] = aHsl(hex), c = hex;
  while (1.05 / (luz(c) + .05) < 3.5 && l > 5) { l -= 2; c = deHsl(h, sat, l); }
  return c;
}
// Variante clara para el modo oscuro
const claroDe = hex => { const [h, sat, l] = aHsl(hex); return deHsl(h, sat, Math.max(l, 72)); };
// Colores antiguos de la app (guardados como número) y su variante para el modo oscuro
const ACENTOS = [['#7a1834', '#ff8fab'], ['#0a63c9', '#6cb2ff'], ['#1f7a3a', '#5fd98a'], ['#b35300', '#ffb454'], ['#6b3fa0', '#c4a1ff'], ['#00727a', '#5fd6de']];
function aplicarAcento() {
  let c = leer('acento', '#7a1834');
  if (/^\d$/.test(c)) c = (ACENTOS[Number(c)] || ACENTOS[0])[0];
  if (!esColor(c)) c = '#7a1834';
  const par = ACENTOS.find(x => x[0] === c.toLowerCase());
  document.documentElement.style.setProperty('--ac', c);
  document.documentElement.style.setProperty('--ac2', par ? par[1] : claroDe(c));
}
aplicarAcento();
// Tema: automático, claro u oscuro
const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
function aplicarTema() {
  const tema = leer('tema', 'auto');
  const oscuro = tema === 'oscuro' || (tema === 'auto' && sistemaOscuro.matches);
  document.documentElement.toggleAttribute('data-oscuro', oscuro);
  document.querySelector('meta[name="theme-color"]').content = oscuro ? '#000000' : '#f2f2f7';
}
aplicarTema();
sistemaOscuro.addEventListener('change', aplicarTema);
