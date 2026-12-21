// Primero internet; sin conexión usa la copia. Nunca guarda datos de Supabase.
const CACHE = 'nosotros-v1';
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const propio = url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net';
  if (e.request.method !== 'GET' || !propio) return;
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

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('push', (e) => {
  const cuerpo = e.data ? e.data.text() : 'Hay algo nuevo';
  e.waitUntil(self.registration.showNotification('Nosotros', { body: cuerpo, icon: 'icon-192.png' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow('./'));
});
