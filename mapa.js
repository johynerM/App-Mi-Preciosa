const mapa = L.map('mapa', { zoomControl: false }).setView([4.6, -74.1], 5); // Colombia
L.control.zoom({ position: 'bottomright' }).addTo(mapa);
if (L.maplibreGL && window.maplibregl) {
  L.maplibreGL({
    style: 'https://tiles.openfreemap.org/styles/liberty',
    attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; OpenMapTiles Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);
} else {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(mapa);
}

const corazon = (emoji) => L.divIcon({
  className: 'marca', html: '<span>' + emoji + '</span>', iconSize: [36, 36], iconAnchor: [18, 32], popupAnchor: [0, -30]
});
const marcadores = L.layerGroup().addTo(mapa);
let punto = null; // marcador del lugar que se está creando

// El mapa nace oculto: hay que recalcular su tamaño cuando aparece
new ResizeObserver(() => mapa.invalidateSize()).observe($('mapa'));

function contenido(lugar) {
  const caja = document.createElement('div');
  const titulo = document.createElement('strong');
  titulo.textContent = lugar.nombre;
  const nota = document.createElement('p');
  nota.textContent = lugar.nota;
  const borrar = document.createElement('button');
  borrar.textContent = 'Borrar';
  borrar.addEventListener('click', async () => {
    if (!confirm('¿Borrar este lugar para los dos?')) return;
    const { error } = await db.from('lugares').delete().eq('id', lugar.id);
    if (error) return avisar(error.message);
    cargarLugares();
  });
  caja.append(titulo, nota, borrar);
  return caja;
}

async function cargarLugares() {
  const { data, error } = await db.from('lugares').select('*');
  if (error) return avisar(error.message);
  marcadores.clearLayers();
  data.forEach((l) => L.marker([l.lat, l.lng], { icon: corazon('💙') }).bindPopup(contenido(l)).addTo(marcadores));
}

function quitarPunto() {
  if (punto) punto.remove();
  punto = null;
  $('nuevo-lugar').hidden = true;
}

mapa.on('click', (e) => {
  quitarPunto();
  punto = L.marker(e.latlng, { icon: corazon('📍') }).addTo(mapa);
  $('nuevo-lugar').hidden = false;
});

$('nuevo-lugar').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!punto) return;
  const { lat, lng } = punto.getLatLng().wrap();
  const { error } = await db.from('lugares')
    .insert({ nombre: $('nombre').value.trim(), nota: $('nota').value.trim(), lat, lng });
  if (error) return avisar(error.message);
  e.target.reset();
  quitarPunto();
  notificar('lugar');
  cargarLugares();
});

db.auth.onAuthStateChange((_evento, sesion) => { if (sesion) setTimeout(cargarLugares); });
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && (await db.auth.getSession()).data.session) cargarLugares();
});
