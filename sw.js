const CACHE = 'notas-v18';
const FILES = ['./', 'index.html', 'styles.css', 'tema.js', 'datos.js', 'calculadora.js', 'ajustes.js', 'asignaturas.js', 'examenes.js', 'estudio.js', 'copia.js', 'inicio.js', 'manifest.json', 'icon.png'];
self.addEventListener('install', e =>
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
// Primero la red (para ver cambios). Sin conexión, o si la web responde con un error
// (por ejemplo, Netlify pausado), se usa la copia guardada.
async function responder(peticion) {
  const cache = await caches.open(CACHE);
  const guardada = () => cache.match(peticion, { ignoreSearch: true });
  try {
    // 'no-cache': comprueba siempre si hay versión nueva, para no mezclar archivos antiguos y nuevos
    const r = await fetch(peticion.url, { cache: 'no-cache' });
    if (!r.ok) return (await guardada()) || r;
    await cache.put(peticion, r.clone()).catch(() => {});
    return r;
  } catch (e) {
    const copia = await guardada();
    if (copia) return copia;
    throw e;
  }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(responder(e.request));
});
