import { tomarComprobanteCompartido } from './comprobante-compartido';

const CACHE = 'hb-compartido';
const guardar = async (contenido: BlobPart, tipo: string, recibido: number) => {
  const cache = await caches.open(CACHE);
  await cache.put('/compartido', new Response(new Blob([contenido], { type: tipo }), { headers: { 'X-Recibido': String(recibido) } }));
};

describe('tomarComprobanteCompartido', () => {
  beforeEach(() => caches.delete(CACHE));
  afterAll(() => caches.delete(CACHE));

  it('no entrega nada cuando no se compartió ningún archivo', async () => {
    expect(await tomarComprobanteCompartido()).toBeNull();
    expect(await caches.has(CACHE)).toBeFalse();
  });

  it('entrega el archivo compartido con su tipo y contenido, y no lo conserva', async () => {
    await guardar('contenido de la imagen', 'image/png', Date.now());

    const archivo = await tomarComprobanteCompartido();

    expect(archivo).toBeInstanceOf(File);
    expect(archivo!.type).toBe('image/png');
    expect(await archivo!.text()).toBe('contenido de la imagen');
    expect(await caches.has(CACHE)).toBeFalse();
    expect(await tomarComprobanteCompartido()).toBeNull();
  });

  it('descarta sin entregarlo un archivo compartido hace más de diez minutos', async () => {
    const ahora = Date.now();
    await guardar('viejo', 'image/jpeg', ahora - 10 * 60_000 - 1);

    expect(await tomarComprobanteCompartido(ahora)).toBeNull();
    expect(await caches.has(CACHE)).toBeFalse();
  });

  it('acepta el archivo dentro de los diez minutos', async () => {
    const ahora = Date.now();
    await guardar('reciente', 'image/jpeg', ahora - 9 * 60_000);

    expect(await (await tomarComprobanteCompartido(ahora))!.text()).toBe('reciente');
  });

  it('descarta un archivo sin fecha de recepción', async () => {
    const cache = await caches.open(CACHE);
    await cache.put('/compartido', new Response('sin fecha'));

    expect(await tomarComprobanteCompartido()).toBeNull();
    expect(await caches.has(CACHE)).toBeFalse();
  });
});
