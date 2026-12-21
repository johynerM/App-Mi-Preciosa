const VAPID_PUBLICA = 'BM9BKAZucIqCPI5ZvMiBfaSAD6DzQDD77_PfHK_-g6VMOLmrrM_Sk6J6nEAh3AFYIhIbhnS4shIvE1BezM5tcMg';

$('avisos').addEventListener('click', async () => {
  try {
    if (await Notification.requestPermission() !== 'granted') return avisar('No diste permiso para las notificaciones.');
    const registro = await navigator.serviceWorker.ready;
    const sub = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLICA });
    const { data } = await db.auth.getSession();
    const { error } = await db.from('suscripciones')
      .upsert({ endpoint: sub.endpoint, datos: sub.toJSON(), email: data.session.user.email });
    if (error) return avisar(error.message);
    $('avisos').textContent = 'Notificaciones activadas';
  } catch (e) {
    avisar('No se pudieron activar: ' + e.message);
  }
});

// Le avisa a la otra persona; el texto lo decide el servidor
async function notificar(tipo) {
  const { error } = await db.functions.invoke('notificar', { body: { tipo } });
  if (error) avisar('Se guardó, pero no se pudo enviar la notificación.');
}
