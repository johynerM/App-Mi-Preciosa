let perfilActual = { fondo: 'cielo', color: 'celeste', apodo: '', fondo_foto: null };

// Textos compartidos (título, frase, pie): viven en la base de datos, no en el código
function pintarTextos(a) {
  $('nombres').textContent = a.titulo;
  $('frase').textContent = a.frase;
  $('pie').textContent = '💛 💚 ' + a.pie + ' 💛 💚';
  $('t-titulo').value = a.titulo;
  $('t-frase').value = a.frase;
  $('t-pie').value = a.pie;
}

async function pintarFondoFoto(ruta) {
  document.body.classList.remove('con-foto');
  document.body.style.removeProperty('--foto');
  if (!ruta) return;
  const { data } = await db.storage.from('fotos').createSignedUrl(ruta, 3600);
  if (!data) return;
  // Solo se usa si la foto realmente carga (si fue borrada, no se aplica)
  const prueba = new Image();
  prueba.onload = () => {
    document.body.style.setProperty('--foto', 'url("' + data.signedUrl + '")');
    document.body.classList.add('con-foto');
  };
  prueba.src = data.signedUrl;
}

function aplicarEstilo(p) {
  perfilActual = p;
  document.body.dataset.fondo = p.fondo;
  document.body.dataset.color = p.color;
  $('saludo').textContent = p.apodo ? 'Hola, ' + p.apodo + ' 💙' : '';
  $('fondo').value = p.fondo;
  $('color').value = p.color;
  $('apodo').value = p.apodo;
  localStorage.setItem('estilo', JSON.stringify({ fondo: p.fondo, color: p.color, apodo: p.apodo }));
}

async function guardarPerfil(cambios) {
  const { data } = await db.auth.getSession();
  const perfil = { ...perfilActual, ...cambios, user_id: data.session.user.id };
  const { error } = await db.from('perfiles').upsert(perfil);
  if (error) return avisar(error.message);
  aplicarEstilo(perfil);
  await pintarFondoFoto(perfil.fondo_foto);
}

function ponerFondoFoto(ruta) { return guardarPerfil({ fondo_foto: ruta }); }

async function cargarEstilo() {
  const { data, error } = await db.from('perfiles').select('*').maybeSingle();
  if (error) return avisar(error.message);
  aplicarEstilo(data || perfilActual);
  pintarFondoFoto(perfilActual.fondo_foto);
}

$('form-estilo').addEventListener('submit', (e) => {
  e.preventDefault();
  guardarPerfil({ fondo: $('fondo').value, color: $('color').value, apodo: $('apodo').value.trim() });
});
$('quitar-foto').addEventListener('click', () => guardarPerfil({ fondo_foto: null }));

$('form-textos').addEventListener('submit', async (e) => {
  e.preventDefault();
  const textos = { titulo: $('t-titulo').value.trim(), frase: $('t-frase').value.trim(), pie: $('t-pie').value.trim() };
  const { error } = await db.from('ajustes').update(textos).eq('id', 1);
  if (error) return avisar(error.message);
  pintarTextos(textos);
});

try { aplicarEstilo({ ...perfilActual, ...JSON.parse(localStorage.getItem('estilo')) }); } catch (e) { /* primera vez */ }
db.auth.onAuthStateChange((_evento, sesion) => { if (sesion) setTimeout(cargarEstilo); });
