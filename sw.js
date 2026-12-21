// Primero internet (así llegan las actualizaciones); sin conexión usa la copia guardada
const CACHE = 'nosotros-v1';
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        const copia = res.clone();
        if (res.ok) e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
