import { TestBed } from '@angular/core/testing';
import { PrecargaEscanerService } from './precarga-escaner.service';

describe('PrecargaEscanerService', () => {
  let precarga: PrecargaEscanerService;
  let pedir: jasmine.Spy;
  let controlador: jasmine.Spy;
  let enLinea: jasmine.Spy;
  const conexion = { saveData: false };
  const pedidos = () => pedir.calls.allArgs().map(([url]) => url as string);

  beforeEach(() => {
    conexion.saveData = false;
    pedir = spyOn(window, 'fetch').and.callFake(() => Promise.resolve(new Response('x')));
    spyOn(window, 'requestIdleCallback').and.callFake((tarea: IdleRequestCallback) => {
      void tarea({ didTimeout: false, timeRemaining: () => 50 });
      return 0;
    });
    controlador = spyOnProperty(navigator.serviceWorker, 'controller').and.returnValue({} as ServiceWorker);
    enLinea = spyOnProperty(navigator, 'onLine').and.returnValue(true);
    Object.defineProperty(navigator, 'connection', { value: conexion, configurable: true });
    Object.defineProperty(navigator, 'deviceMemory', { value: 8, configurable: true });
    precarga = TestBed.inject(PrecargaEscanerService);
  });

  const terminar = () => new Promise((resolver) => setTimeout(resolver, 10));

  it('pide el lector principal con sus modelos y el lector de QR, y nada del de respaldo', async () => {
    precarga.precargar();
    await terminar();

    expect(pedidos()).toEqual([
      '/ocr/ort-wasm-simd-threaded.wasm', '/ocr/ppocrv5-det.onnx', '/ocr/ppocrv5-latin-rec.onnx', '/ocr/ppocrv5-latin.txt', '/ocr/zxing_reader.wasm',
    ]);
  });

  it('en un navegador sin SIMD pide el lector de respaldo en su variante básica', async () => {
    spyOn(WebAssembly, 'validate').and.returnValue(false);

    precarga.precargar();
    await terminar();

    expect(pedidos()).toEqual(['/ocr/worker.min.js', '/ocr/tesseract-core-lstm.wasm.js', '/ocr/spa.traineddata.gz', '/ocr/zxing_reader.wasm']);
  });

  it('en un teléfono con poca memoria pide el lector de respaldo, con una sola variante de su motor', async () => {
    Object.defineProperty(navigator, 'deviceMemory', { value: 2, configurable: true });

    precarga.precargar();
    await terminar();

    expect(pedidos().length).toBe(4);
    expect(pedidos()[0]).toBe('/ocr/worker.min.js');
    expect(pedidos()[1]).toMatch(/^\/ocr\/tesseract-core(-relaxedsimd|-simd)?-lstm\.wasm\.js$/);
    expect(pedidos().slice(2)).toEqual(['/ocr/spa.traineddata.gz', '/ocr/zxing_reader.wasm']);
  });

  it('no repite la precarga en la misma sesión', async () => {
    precarga.precargar();
    precarga.precargar();
    await terminar();

    expect(pedir).toHaveBeenCalledTimes(5);
  });

  it('respeta el ahorro de datos', async () => {
    conexion.saveData = true;

    precarga.precargar();
    await terminar();

    expect(pedir).not.toHaveBeenCalled();
  });

  it('sin red no pide nada', async () => {
    enLinea.and.returnValue(false);

    precarga.precargar();
    await terminar();

    expect(pedir).not.toHaveBeenCalled();
  });

  it('sin service worker activo espera a que tome el control', async () => {
    controlador.and.returnValue(null);

    precarga.precargar();
    await terminar();
    expect(pedir).not.toHaveBeenCalled();

    controlador.and.returnValue({} as ServiceWorker);
    navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));
    await terminar();
    expect(pedir).toHaveBeenCalledTimes(5);
  });
});
