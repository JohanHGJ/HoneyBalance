/** Clave (por usuario, vía UserStorageService) de los movimientos creados sin conexión que faltan por enviar. */
export const CLAVE_MOVIMIENTOS_PENDIENTES = 'movimientos_pendientes';

/**
 * Vacía las respuestas de la API que el service worker guardó para leer sin conexión (grupos `dataGroups`).
 * Se vacían las entradas en vez de borrar el caché: el service worker conserva abierto el suyo
 * y seguiría sirviendo los datos del usuario anterior desde un caché borrado.
 */
export async function vaciarDatosSinConexion(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const nombres = (await caches.keys()).filter((n) => n.startsWith('ngsw:') && n.includes(':data:'));
    for (const nombre of nombres) {
      const cache = await caches.open(nombre);
      await Promise.all((await cache.keys()).map((peticion) => cache.delete(peticion)));
    }
  } catch (error) {
    console.warn('[SinConexion] No se pudieron vaciar los datos guardados:', error);
  }
}
