const $ = (id) => document.getElementById(id);
let suenos = JSON.parse(localStorage.getItem('suenos')) || [];

// Contador: compara solo fechas (sin horas) para evitar errores de zona horaria
function pintarContador() {
  const fecha = localStorage.getItem('fecha');
  if (!fecha) return;
  const [a, m, d] = fecha.split('-').map(Number);
  const hoy = new Date();
  const dias = (Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(a, m - 1, d)) / 86400000;
  $('fecha').value = fecha;
  $('dias').textContent = dias;
  $('texto').textContent = 'días juntos';
}

function guardar() {
  localStorage.setItem('suenos', JSON.stringify(suenos));
  pintarSuenos();
}

function crearBoton(texto, clase, accion) {
  const boton = document.createElement('button');
  boton.textContent = texto;
  boton.className = clase;
  boton.addEventListener('click', accion);
  return boton;
}

function pintarSuenos() {
  $('lista').replaceChildren(...suenos.map((s, i) => {
    const li = document.createElement('li');
    li.className = s.cumplido ? 'cumplido' : '';
    const marcar = crearBoton(s.texto, 'marcar', () => { s.cumplido = !s.cumplido; guardar(); });
    marcar.setAttribute('aria-pressed', s.cumplido);
    const borrar = crearBoton('Borrar', 'borrar', () => {
      suenos.splice(i, 1);
      guardar();
    });
    li.append(marcar, borrar);
    return li;
  }));
  $('vacio').hidden = suenos.length > 0;
}

$('fecha').max = new Date().toLocaleDateString('en-CA');
$('fecha').addEventListener('change', (e) => {
  if (!e.target.value) return;
  localStorage.setItem('fecha', e.target.value);
  pintarContador();
});

$('nuevo').addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = $('sueno').value.trim();
  if (!texto) return;
  suenos.push({ texto, cumplido: false });
  e.target.reset();
  guardar();
});

document.addEventListener('visibilitychange', pintarContador);
pintarContador();
pintarSuenos();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
