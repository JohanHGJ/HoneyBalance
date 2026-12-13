// Recibe el comprobante que Android comparte a la app (share_target del manifiesto) y lo deja en una
// caché de una sola entrada para que Mis Gastos lo lea. Todo lo demás lo atiende el service worker de Angular.
self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'POST' || new URL(peticion.url).pathname !== '/compartir') return;
  // El service worker de Angular también escucha fetch: sin esto intentaría responder la misma petición.
  evento.stopImmediatePropagation();
  evento.respondWith(recibirComprobante(peticion));
});

async function recibirComprobante(peticion) {
  try {
    const archivo = (await peticion.formData()).get('comprobante');
    await caches.delete('hb-compartido');
    if (archivo instanceof File && archivo.size > 0) {
      const cache = await caches.open('hb-compartido');
      await cache.put('/compartido', new Response(archivo, { headers: { 'X-Recibido': String(Date.now()) } }));
    }
  } catch (error) {
    console.error('[Compartir] No se pudo recibir el archivo:', error);
  }
  return Response.redirect('/dashboard/transacciones?compartido=1', 303);
}

importScripts('./ngsw-worker.js');
