// El service worker (public/sw.js) deja aquí el archivo que Android comparte a la app.
const CACHE = 'hb-compartido';
const CLAVE = '/compartido';
const VIGENCIA_MS = 10 * 60_000;

/**
 * Saca el comprobante compartido desde otra app y lo borra del dispositivo en el mismo paso.
 * Uno recibido hace más de diez minutos se descarta: abrirlo después sorprendería al usuario.
 */
export async function tomarComprobanteCompartido(ahora = Date.now()): Promise<File | null> {
  if (!('caches' in globalThis)) return null;
  const respuesta = await caches.match(CLAVE, { cacheName: CACHE });
  if (!respuesta) return null;
  const contenido = await respuesta.blob();
  await caches.delete(CACHE);
  const recibido = Number(respuesta.headers.get('X-Recibido'));
  if (!recibido || ahora - recibido > VIGENCIA_MS) return null;
  return new File([contenido], 'comprobante', { type: contenido.type });
}
