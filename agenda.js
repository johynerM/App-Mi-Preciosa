// Días que faltan; si es anual, busca la próxima vez que toca
function faltan(evento) {
  const [a, m, d] = evento.fecha.split('-').map(Number);
  const ahora = new Date();
  const hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  let cuando = Date.UTC(a, m - 1, d);
  if (evento.anual && cuando < hoy) {
    cuando = Date.UTC(ahora.getFullYear(), m - 1, d);
    if (cuando < hoy) cuando = Date.UTC(ahora.getFullYear() + 1, m - 1, d);
  }
  return (cuando - hoy) / 86400000;
}

async function cargarAgenda() {
  const { data, error } = await db.from('eventos').select('*');
  if (error) return avisar(error.message);
  // Primero lo más cercano; lo que ya pasó queda al final
  const orden = (e) => (faltan(e) < 0 ? 100000 - faltan(e) : faltan(e));
  $('eventos').replaceChildren(...data.sort((x, y) => orden(x) - orden(y)).map((ev) => {
    const dias = faltan(ev);
    const cuando = dias < 0 ? 'ya pasó' : dias === 0 ? '¡es hoy!' : dias === 1 ? 'es mañana' : `faltan ${dias} días`;
    const li = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${ev.titulo}: ${cuando}`;
    li.append(texto, crearBoton('Borrar', 'borrar', async () => {
      if (!confirm('¿Borrar de la agenda para los dos?')) return;
      const { error } = await db.from('eventos').delete().eq('id', ev.id);
      if (error) return avisar(error.message);
      cargarAgenda();
    }));
    return li;
  }));
}

$('nuevo-evento').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.from('eventos').insert({
    titulo: $('evento').value.trim(), fecha: $('evento-fecha').value, anual: $('anual').checked
  });
  if (error) return avisar(error.message);
  e.target.reset();
  notificar('evento');
  cargarAgenda();
});

db.auth.onAuthStateChange((_evento, sesion) => { if (sesion) setTimeout(cargarAgenda); });
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && (await db.auth.getSession()).data.session) cargarAgenda();
});
