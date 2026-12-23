const CARPETA = 'galeria';
let fotos = [];
let abierta = null;

// Reduce la foto a 1600 px y la pasa a JPG para que suba rápido y ocupe poco
function reducir(archivo) {
  return new Promise((resolver, rechazar) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.width * k);
      lienzo.height = Math.round(img.height * k);
      lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(img.src);
      lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => rechazar(new Error('No se pudo leer la foto'));
    img.src = URL.createObjectURL(archivo);
  });
}

function pintarGaleria() {
  $('galeria').replaceChildren(...fotos.map((f) => {
    const boton = document.createElement('button');
    const img = document.createElement('img');
    img.src = f.url;
    img.alt = 'Foto de ustedes';
    img.loading = 'lazy';
    boton.append(img);
    boton.addEventListener('click', () => { abierta = f; $('visor-img').src = f.url; $('visor').hidden = false; });
    return boton;
  }));
}

async function cargarFotos() {
  const lista = await db.storage.from('fotos').list(CARPETA, { limit: 200, sortBy: { column: 'name', order: 'desc' } });
  if (lista.error) return avisar(lista.error.message);
  const rutas = lista.data.filter((f) => f.name.endsWith('.jpg')).map((f) => CARPETA + '/' + f.name);
  const firmadas = rutas.length ? await db.storage.from('fotos').createSignedUrls(rutas, 3600) : { data: [] };
  fotos = (firmadas.data || []).filter((f) => f.signedUrl).map((f) => ({ path: f.path, url: f.signedUrl }));
  pintarGaleria();
}

$('subir').addEventListener('change', async (e) => {
  const archivos = [...e.target.files];
  for (const [i, archivo] of archivos.entries()) {
    avisar('Subiendo foto ' + (i + 1) + ' de ' + archivos.length + '…');
    try {
      const foto = await reducir(archivo);
      const { error } = await db.storage.from('fotos')
        .upload(CARPETA + '/' + Date.now() + '-' + i + '.jpg', foto, { contentType: 'image/jpeg' });
      if (error) throw error;
    } catch (err) {
      e.target.value = '';
      return avisar('No se pudo subir: ' + err.message);
    }
  }
  e.target.value = '';
  avisar();
  cargarFotos();
});

const cerrar = () => { $('visor').hidden = true; abierta = null; };
$('v-cerrar').addEventListener('click', cerrar);
$('v-fondo').addEventListener('click', async () => { await ponerFondoFoto(abierta.path); cerrar(); });
$('v-borrar').addEventListener('click', async () => {
  if (!confirm('¿Borrar esta foto para los dos?')) return;
  const { error } = await db.storage.from('fotos').remove([abierta.path]);
  if (error) return avisar(error.message);
  if (perfilActual.fondo_foto === abierta.path) await ponerFondoFoto(null); // era tu fondo
  cerrar();
  cargarFotos();
});

db.auth.onAuthStateChange((_evento, sesion) => { if (sesion) setTimeout(cargarFotos); });
