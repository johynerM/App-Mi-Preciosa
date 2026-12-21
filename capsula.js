async function cargarCapsulas() {
  const [capsulas, mensajes] = await Promise.all([
    db.from('capsulas').select('*').order('abre'),
    db.from('mensajes').select('*') // la base de datos solo entrega los que ya se pueden abrir
  ]);
  const error = capsulas.error || mensajes.error;
  if (error) return avisar(error.message);

  $('capsulas').replaceChildren(...capsulas.data.map((c) => {
    const li = document.createElement('li');
    const m = mensajes.data.find((x) => x.capsula_id === c.id);
    const fecha = c.abre.split('-').reverse().join('/');
    li.textContent = m ? `💌 ${c.titulo}\n${m.texto}` : `🔒 ${c.titulo} (se abre el ${fecha})`;
    return li;
  }));
}

$('nueva-capsula').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button');
  boton.disabled = true;
  const nueva = await db.from('capsulas')
    .insert({ titulo: $('titulo').value.trim(), abre: $('abre').value })
    .select('id').single();
  let error = nueva.error;
  if (!error) {
    ({ error } = await db.from('mensajes').insert({ capsula_id: nueva.data.id, texto: $('mensaje').value }));
    if (error) await db.from('capsulas').delete().eq('id', nueva.data.id);
  }
  boton.disabled = false;
  if (error) return avisar(error.message);
  e.target.reset();
  notificar('capsula');
  cargarCapsulas();
});

// Carga al iniciar sesión y al volver a la app
db.auth.onAuthStateChange((_evento, sesion) => { if (sesion) setTimeout(cargarCapsulas); });
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && (await db.auth.getSession()).data.session) cargarCapsulas();
});
