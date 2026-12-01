// Copia de seguridad
$('exportar').onclick = async () => {
  const nombre = `notas-copia-${new Date().toLocaleDateString('sv')}.txt`;
  const archivo = new File([JSON.stringify(d, null, 1)], nombre, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); $('aviso').textContent = 'Copia exportada.'; return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo); enlace.download = nombre; enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
  $('aviso').textContent = 'Copia descargada.';
};
// Comprueba el archivo y se queda solo con los campos conocidos
function leerCopia(texto) {
  const c = JSON.parse(texto), t = x => String(x ?? '');
  const fechaOk = x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.fecha);
  const arr = x => Array.isArray(x) ? x : [];
  if (!Array.isArray(c.lista) || !c.lista.length) throw new Error('formato');
  const lista = c.lista.map(a => {
    if (!Array.isArray(a.items)) throw new Error('formato');
    return { id: t(a.id) || nuevoId(), nombre: t(a.nombre), objetivo: t(a.objetivo),
      ...(/^[1-6]$/.test(a.curso) && /^[12]$/.test(a.cuatri) ? { curso: t(a.curso), cuatri: t(a.cuatri) } : /^([1-9]|10)$/.test(a.sem) ? { sem: t(a.sem) } : {}),
      cred: t(a.cred ?? '6'), color: esColor(a.color) ? a.color : '',
      items: a.items.map(i => ({ id: t(i.id) || nuevoId(), n: t(i.n), p: t(i.p), v: t(i.v), m: t(i.m) })) };
  });
  const examenes = arr(c.examenes).filter(fechaOk).map(x => ({ id: t(x.id) || nuevoId(), asig: t(x.asig), titulo: t(x.titulo), fecha: x.fecha,
    tipo: x.tipo === 'entrega' ? 'entrega' : 'examen', eval: t(x.eval), hecha: x.hecha === true, noPedir: x.noPedir === true }));
  const sesiones = arr(c.sesiones).filter(x => fechaOk(x) && x.seg > 0 && Number.isFinite(x.seg))
    .map(x => ({ id: t(x.id) || nuevoId(), asig: t(x.asig), fecha: x.fecha, seg: x.seg }));
  return { actual: 0, lista, examenes, sesiones };
}
let pendiente = null;
const leerTexto = archivo => new Promise((bien, mal) => {
  const lector = new FileReader();
  lector.onload = () => bien(lector.result);
  lector.onerror = () => mal(lector.error);
  lector.readAsText(archivo);
});
$('archivo').onchange = async () => {
  const archivo = $('archivo').files[0];
  pendiente = null; $('confirmar').hidden = true;
  if (!archivo) return;
  $('aviso').textContent = 'Leyendo el archivo…';
  let texto;
  try { texto = await leerTexto(archivo); }
  catch (e) { $('aviso').textContent = `No se ha podido leer "${archivo.name}". Comprueba que está descargado en el iPhone.`; return; }
  try { pendiente = leerCopia(texto.replace(/^\uFEFF/, '').trim()); }
  catch (e) { $('aviso').textContent = `"${archivo.name}" no es una copia válida. No se ha cambiado nada.`; return; }
  $('detalle').textContent = `La copia tiene ${pendiente.lista.length} asignaturas y ${pendiente.examenes.length} exámenes. Sustituirá tus datos actuales.`;
  $('confirmar').hidden = false; $('aviso').textContent = '';
};
$('sustituir').onclick = () => {
  if (!pendiente) return;
  d = pendiente; completar(); guardar(); pendiente = null; $('toast').hidden = true; $('estAsig').value = ''; editando = false; elegido = null; abiertas.clear(); $('exAsig').value = ''; pintar();
  $('confirmar').hidden = true; $('archivo').value = ''; $('aviso').textContent = 'Copia importada ✅';
};
$('noSustituir').onclick = () => { pendiente = null; $('confirmar').hidden = true; $('archivo').value = ''; };
