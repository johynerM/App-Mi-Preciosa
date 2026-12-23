const db = supabase.createClient(
  'https://xyczebwnbdkvgtkwunas.supabase.co',
  'sb_publishable_CddX6vYOl7TWLWAox8oFxg_-fDgQXx4'
);
const $ = (id) => document.getElementById(id);
const avisar = (texto = '') => { $('aviso').textContent = texto; };

// Ejecuta un cambio en la base de datos, avisa si falla y vuelve a cargar
async function cambiar(consulta) {
  const { error } = await consulta;
  await cargar();
  if (error) avisar('No se pudo guardar. Revisa tu internet.');
  return !error;
}

let contado = false;
// La primera vez sube número por número hasta el total (unos 4,5 segundos)
function animarContador(total) {
  if (contado || matchMedia('(prefers-reduced-motion: reduce)').matches) { $('dias').textContent = total; return; }
  contado = true;
  const inicio = performance.now();
  (function paso(ahora) {
    const t = Math.min((ahora - inicio) / 4500, 1);
    $('dias').textContent = Math.round(total * (1 - Math.pow(1 - t, 1.6)));
    if (t < 1) requestAnimationFrame(paso);
  })(inicio);
}

function pintarContador(fecha) {
  if (!fecha) return;
  const [a, m, d] = fecha.split('-').map(Number);
  const hoy = new Date();
  $('fecha').value = fecha;
  animarContador((Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(a, m - 1, d)) / 86400000);
  $('texto').textContent = 'días juntos';
}

function crearBoton(texto, clase, accion) {
  const boton = document.createElement('button');
  boton.textContent = texto;
  boton.className = clase;
  boton.addEventListener('click', accion);
  return boton;
}

function pintarSuenos(suenos) {
  $('lista').replaceChildren(...suenos.map((s) => {
    const li = document.createElement('li');
    li.className = s.cumplido ? 'cumplido' : '';
    li.append(
      crearBoton(s.texto, 'marcar', () =>
        cambiar(db.from('suenos').update({ cumplido: !s.cumplido }).eq('id', s.id))),
      crearBoton('Borrar', 'borrar', () => {
        if (confirm('¿Borrar este sueño para los dos?')) cambiar(db.from('suenos').delete().eq('id', s.id));
      })
    );
    return li;
  }));
  $('vacio').hidden = suenos.length > 0;
}

async function cargar() {
  const [suenos, ajustes] = await Promise.all([
    db.from('suenos').select('*').order('id'),
    db.from('ajustes').select('fecha').maybeSingle()
  ]);
  if (suenos.error || ajustes.error) return avisar((suenos.error || ajustes.error).message);
  avisar();
  pintarSuenos(suenos.data);
  pintarContador(ajustes.data?.fecha);
}

async function iniciar() {
  const { data } = await db.auth.getSession();
  $('login').hidden = !!data.session;
  $('login').style.display = data.session ? '' : 'flex';
  $('app').hidden = !data.session;
  if (data.session) await cargar();
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({ email: $('correo').value, password: $('clave').value });
  if (error) return avisar('Correo o contraseña incorrectos.');
  avisar();
  iniciar();
});

$('fecha').max = new Date().toLocaleDateString('en-CA');
$('fecha').addEventListener('change', (e) => {
  if (e.target.value) cambiar(db.from('ajustes').upsert({ id: 1, fecha: e.target.value }));
});

$('nuevo').addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = $('sueno').value.trim();
  if (!texto) return;
  e.target.reset();
  cambiar(db.from('suenos').insert({ texto })).then((ok) => ok && notificar('sueno'));
});

// Al volver a la app, trae lo que haya cambiado la otra persona
document.addEventListener('visibilitychange', () => { if (!document.hidden) iniciar(); });
iniciar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

$('salir').addEventListener('click', async () => {
  await db.auth.signOut({ scope: 'local' });
  location.reload();
});
