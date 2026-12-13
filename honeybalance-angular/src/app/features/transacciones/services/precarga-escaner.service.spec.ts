import { TestBed } from '@angular/core/testing';
import { motorDeEsteNavegador, PrecargaEscanerService } from './precarga-escaner.service';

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
    precarga = TestBed.inject(PrecargaEscanerService);
  });

  const terminar = () => new Promise((resolver) => setTimeout(resolver, 10));

  it('pide el lector, una sola variante del motor, el idioma y el lector de QR', async () => {
    precarga.precargar();
    await terminar();

    expect(pedidos()).toEqual(['/ocr/worker.min.js', `/ocr/${motorDeEsteNavegador()}`, '/ocr/spa.traineddata.gz', '/ocr/zxing_reader.wasm']);
  });

  it('no repite la precarga en la misma sesión', async () => {
    precarga.precargar();
    precarga.precargar();
    await terminar();

    expect(pedir).toHaveBeenCalledTimes(4);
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
    expect(pedir).toHaveBeenCalledTimes(4);
  });
});
