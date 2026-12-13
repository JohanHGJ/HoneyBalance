import { ErrorEscaner, EscanerReciboService } from './escaner-recibo.service';
import { LineaOcr } from './interpretar-recibo';

describe('EscanerReciboService', () => {
  let servicio: EscanerReciboService;
  let internos: jasmine.SpyObj<{ leerQr: () => Promise<null>; leerConPrincipal: () => Promise<LineaOcr[]>; crearWorker: () => Promise<unknown> }>;
  const fallo = (archivo: Blob) => servicio.leer(archivo).then(
    () => 'sin error',
    (e: unknown) => (e instanceof ErrorEscaner ? e.fallo : 'error sin clasificar'),
  );
  const foto = (lado = 40) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lado;
    lienzo.height = 40;
    return new Promise<Blob>(listo => lienzo.toBlob(b => listo(b!), 'image/png'));
  };

  beforeEach(() => {
    servicio = new EscanerReciboService();
    internos = servicio as unknown as typeof internos;
    spyOn(internos, 'leerQr').and.resolveTo(null);
    // Salvo que la prueba diga otra cosa, el lector principal no arranca y lee el de respaldo.
    spyOn(internos, 'leerConPrincipal').and.rejectWith(new Error('sin SIMD'));
    Object.defineProperty(navigator, 'deviceMemory', { value: 8, configurable: true });
  });

  describe('con el lector principal', () => {
    const trozo = (text: string, x0: number, x1: number, y0: number) => ({ text, bbox: { x0, x1, y0, y1: y0 + 30 } });
    const linea = (...words: ReturnType<typeof trozo>[]): LineaOcr => ({ text: words.map(w => w.text).join(' '), words });

    it('interpreta sus renglones con las cajas y no arranca el de respaldo', async () => {
      internos.leerConPrincipal.and.resolveTo([
        linea(trozo('¡Envío exitoso!', 300, 700, 100)),
        linea(trozo('Para', 50, 130, 300), trozo('Ana Ruiz', 700, 950, 300)),
        linea(trozo('¿Cuánto?', 50, 220, 400), trozo('$ 20.000,00', 700, 950, 400)),
      ]);
      const respaldo = spyOn(internos, 'crearWorker');

      const leido = await servicio.leer(await foto(1200));

      expect(leido.comercio).toBe('Ana Ruiz');
      expect(leido.total).toBe(20000);
      expect(respaldo).not.toHaveBeenCalled();
    });

    it('una foto sin texto no arranca el de respaldo ni inventa datos', async () => {
      internos.leerConPrincipal.and.resolveTo([]);
      const respaldo = spyOn(internos, 'crearWorker');

      const leido = await servicio.leer(await foto(1200));

      expect(leido.total).toBeUndefined();
      expect(leido.comercio).toBeUndefined();
      expect(respaldo).not.toHaveBeenCalled();
    });

    it('en un teléfono con poca memoria ni lo intenta: lee el de respaldo', async () => {
      Object.defineProperty(navigator, 'deviceMemory', { value: 2, configurable: true });
      const worker = { recognize: () => Promise.resolve({ data: { text: 'TIENDA DON PEPE\nTOTAL $ 3.500', confidence: 90 } }), terminate: () => Promise.resolve() };
      spyOn(internos, 'crearWorker').and.resolveTo(worker);

      const leido = await servicio.leer(await foto());

      expect(internos.leerConPrincipal).not.toHaveBeenCalled();
      expect(leido.total).toBe(3500);
    });

    it('si no arranca en este navegador lee el de respaldo sin avisar', async () => {
      const worker = { recognize: () => Promise.resolve({ data: { text: 'TIENDA DON PEPE\nTOTAL $ 3.500', confidence: 90 } }), terminate: () => Promise.resolve() };
      spyOn(internos, 'crearWorker').and.resolveTo(worker);

      const leido = await servicio.leer(await foto());

      expect(internos.leerConPrincipal).toHaveBeenCalled();
      expect(leido.total).toBe(3500);
    });
  });

  it('avisa que el archivo no es una foto cuando no se puede abrir', async () => {
    expect(await fallo(new Blob(['%PDF-1.4 esto no es una imagen'], { type: 'application/pdf' }))).toBe('imagen');
    expect(await fallo(new Blob([], { type: 'image/heic' }))).toBe('imagen');
  });

  it('avisa que el lector no cargó cuando el motor no arranca', async () => {
    spyOn(internos, 'crearWorker').and.rejectWith(new Error('sin red'));

    expect(await fallo(await foto())).toBe('motor');
  });

  it('si el lector falla con la foto lo avisa y termina el worker', async () => {
    const worker = { recognize: () => Promise.reject(new Error('sin memoria')), terminate: jasmine.createSpy().and.resolveTo() };
    spyOn(internos, 'crearWorker').and.resolveTo(worker);

    expect(await fallo(await foto())).toBe('lectura');
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('un fallo del lector de QR no impide leer el texto', async () => {
    internos.leerQr.and.rejectWith(new Error('sin wasm'));
    const worker = { recognize: () => Promise.resolve({ data: { text: 'TIENDA DON PEPE\nTOTAL $ 3.500', confidence: 90 } }), terminate: jasmine.createSpy().and.resolveTo() };
    spyOn(internos, 'crearWorker').and.resolveTo(worker);

    const leido = await servicio.leer(await foto());

    expect(leido.total).toBe(3500);
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('descarta lo leído con poca confianza en vez de inventar datos', async () => {
    const worker = { recognize: () => Promise.resolve({ data: { text: 'D A N Y\nTOTAL $ 9.999', confidence: 45 } }), terminate: () => Promise.resolve() };
    spyOn(internos, 'crearWorker').and.resolveTo(worker);

    const leido = await servicio.leer(await foto());

    expect(leido.total).toBeUndefined();
    expect(leido.comercio).toBeUndefined();
  });

  it('lee otra vez con otro realce una captura a la que le faltó el nombre y junta las dos lecturas', async () => {
    const lecturas = ['¡Envío exitoso!\n¿Cuánto?\t$ 20.000,00', '¡Envío exitoso!\nPara\tAna Ruiz\n¿Cuánto?\t$ 20.000,00'];
    const recognize = jasmine.createSpy().and.callFake(() => Promise.resolve({ data: { text: lecturas.shift(), confidence: 90 } }));
    spyOn(internos, 'crearWorker').and.resolveTo({ recognize, terminate: () => Promise.resolve() });

    const leido = await servicio.leer(await foto(1200));

    expect(recognize).toHaveBeenCalledTimes(2);
    expect(leido.comercio).toBe('Ana Ruiz');
    expect(leido.total).toBe(20000);
  });

  it('una miniatura se amplía y se lee una sola vez', async () => {
    const recognize = jasmine.createSpy().and.resolveTo({ data: { text: '¡Envío exitoso!\n¿Cuánto?\t$ 20.000,00', confidence: 90 } });
    spyOn(internos, 'crearWorker').and.resolveTo({ recognize, terminate: () => Promise.resolve() });

    await servicio.leer(await foto());

    expect(recognize).toHaveBeenCalledTimes(1);
    expect(recognize.calls.mostRecent().args[0].width).toBe(120);
  });
});
