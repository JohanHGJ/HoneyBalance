import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { TokenService } from '../../../core/services/token.service';
import { StoredUser } from '../../../core/models/auth.models';
import { TransaccionCreateDto, TransaccionResponseDto } from '../../../core/models/api-models';
import { ColaMovimientosService, CreacionPendiente } from './cola-movimientos.service';
import { TransaccionesStoreService } from './transacciones-store.service';

describe('ColaMovimientosService', () => {
  const url = `${environment.apiBase}/transacciones`;
  const alta = { method: 'POST', url: `${url}?ngsw-bypass=true` };
  const ruta = (id: number) => `${url}/${id}?ngsw-bypass=true`;
  const ana: StoredUser = { usuarioId: 7, nombreCompleto: 'Ana Ruiz', email: 'ana@example.com' };
  const luis: StoredUser = { usuarioId: 8, nombreCompleto: 'Luis Mora', email: 'luis@example.com' };
  const cafe: TransaccionCreateDto = { nombre: 'Café', monto: 5000, tipo: 'gasto', fecha: '2026-12-13', categoria: 'Alimentación', usuarioId: 7 };
  const enServidor = (id: number, dto = cafe): TransaccionResponseDto => ({ ...dto, transaccionId: id, fechaCreacion: '2026-12-13T10:00:00Z' });
  const tic = () => new Promise((resolver) => setTimeout(resolver));
  const guardado = () => JSON.parse(localStorage.getItem('honeybalance_7_movimientos_pendientes')!);
  const creaciones = () => cola.operaciones().filter((o): o is CreacionPendiente => o.tipo === 'crear');

  let cola: ColaMovimientosService;
  let servidor: HttpTestingController;
  let tokens: TokenService;
  let usuarioActual: BehaviorSubject<StoredUser | null>;
  let toast: jasmine.SpyObj<ToastService>;
  let enLinea: jasmine.Spy;

  function entrar(usuario: StoredUser | null): void {
    if (usuario) tokens.setToken('acceso', new Date(Date.now() + 3_600_000).toISOString(), usuario);
    else tokens.removeToken();
    usuarioActual.next(usuario);
  }

  beforeEach(() => {
    localStorage.clear();
    enLinea = spyOnProperty(navigator, 'onLine').and.returnValue(false);
    usuarioActual = new BehaviorSubject<StoredUser | null>(null);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'info', 'error', 'warning']);
    spyOn(console, 'error');
    // El store avisa a otras pestañas; aquí despertaría a los servicios de pruebas ya terminadas.
    spyOn(BroadcastChannel.prototype, 'postMessage');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { currentUser$: usuarioActual.asObservable() } },
        { provide: ToastService, useValue: toast },
      ],
    });
    tokens = TestBed.inject(TokenService);
    entrar(ana);
    cola = TestBed.inject(ColaMovimientosService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('sin red guarda el movimiento en el dispositivo y no llama a la API', async () => {
    cola.encolar(cafe);
    await cola.enviar();

    expect(creaciones().map((p) => p.dto)).toEqual([cafe]);
    expect(guardado().length).toBe(1);
  });

  it('la cola es de cada usuario: otro no la ve y el dueño la recupera al volver', () => {
    cola.encolar(cafe);

    entrar(null);
    expect(cola.operaciones()).toEqual([]);
    entrar(luis);
    expect(cola.operaciones()).toEqual([]);
    entrar(null);
    entrar(ana);
    expect(creaciones().map((p) => p.dto)).toEqual([cafe]);
  });

  it('al volver la red envía cada pendiente una sola vez, con su clave, y lo saca de la cola', async () => {
    cola.encolar(cafe);
    const clave = creaciones()[0].idCliente;
    enLinea.and.returnValue(true);

    window.dispatchEvent(new Event('online'));
    const peticion = servidor.expectOne(alta);
    expect(peticion.request.body).toEqual({ ...cafe, claveIdempotencia: clave });
    peticion.flush(enServidor(31));
    await tic();

    expect(cola.operaciones()).toEqual([]);
    expect(localStorage.getItem('honeybalance_7_movimientos_pendientes')).toBe('[]');
    expect(TestBed.inject(TransaccionesStoreService).transacciones().map((t) => t.transaccionId)).toEqual([31]);
  });

  it('si el envío queda sin respuesta lo conserva y lo repite con la misma clave', async () => {
    cola.encolar(cafe);
    enLinea.and.returnValue(true);

    let envio = cola.enviar();
    const primero = servidor.expectOne(alta);
    primero.error(new ProgressEvent('error'));
    await envio;
    expect(cola.operaciones().length).toBe(1);

    envio = cola.enviar();
    const segundo = servidor.expectOne(alta);
    expect(segundo.request.body.claveIdempotencia).toBe(primero.request.body.claveIdempotencia);
    segundo.flush(enServidor(31));
    await envio;

    expect(cola.operaciones()).toEqual([]);
  });

  it('los pendientes guardados con el formato anterior no se pierden y se envían con su id como clave', async () => {
    localStorage.setItem('honeybalance_7_movimientos_pendientes', JSON.stringify([{ idCliente: 'mj2k3l4m-9x8y7z6w5v', dto: cafe, ultimoId: 30 }]));
    entrar(ana);
    expect(cola.operaciones()).toEqual([{ tipo: 'crear', idCliente: 'mj2k3l4m-9x8y7z6w5v', dto: cafe }]);

    enLinea.and.returnValue(true);
    const envio = cola.enviar();
    const peticion = servidor.expectOne(alta);
    expect(peticion.request.body.claveIdempotencia).toBe('mj2k3l4m-9x8y7z6w5v');
    peticion.flush(enServidor(31));
    await envio;

    expect(cola.operaciones()).toEqual([]);
  });

  it('un pendiente se puede descartar: no se envía nada', async () => {
    cola.encolar(cafe);

    cola.descartar(creaciones()[0].idCliente);
    enLinea.and.returnValue(true);
    await cola.enviar();

    expect(cola.operaciones()).toEqual([]);
    expect(localStorage.getItem('honeybalance_7_movimientos_pendientes')).toBe('[]');
  });

  describe('compactación', () => {
    it('editar un pendiente de creación cambia esa creación: sale una sola alta con los valores finales', async () => {
      cola.encolar(cafe);
      cola.editarPendiente(creaciones()[0].idCliente, { nombre: 'Café doble', monto: 9000 });
      expect(cola.operaciones().length).toBe(1);
      expect(guardado()[0].dto.monto).toBe(9000);

      enLinea.and.returnValue(true);
      const envio = cola.enviar();
      const peticion = servidor.expectOne(alta);
      expect(peticion.request.body).toEqual(jasmine.objectContaining({ nombre: 'Café doble', monto: 9000, fecha: cafe.fecha }));
      peticion.flush(enServidor(31, { ...cafe, nombre: 'Café doble', monto: 9000 }));
      await envio;

      expect(cola.operaciones()).toEqual([]);
    });

    it('varias ediciones del mismo movimiento se funden en una', async () => {
      cola.editar(5, { nombre: 'Mercado', monto: 100 });
      cola.editar(6, { nombre: 'Bus' });
      cola.editar(5, { monto: 250, categoria: 'Salud' });

      expect(cola.operaciones()).toEqual([
        { tipo: 'editar', id: 5, dto: { nombre: 'Mercado', monto: 250, categoria: 'Salud' } },
        { tipo: 'editar', id: 6, dto: { nombre: 'Bus' } },
      ]);
    });

    it('editar y luego borrar deja solo el borrado', async () => {
      cola.editar(5, { nombre: 'Mercado', monto: 100 });
      cola.borrar(5, 'Mercado');
      expect(cola.operaciones()).toEqual([{ tipo: 'borrar', id: 5, nombre: 'Mercado' }]);

      enLinea.and.returnValue(true);
      const envio = cola.enviar();
      servidor.expectOne({ method: 'DELETE', url: ruta(5) }).flush(null);
      await envio;

      expect(cola.operaciones()).toEqual([]);
    });

    it('un borrado pendiente se puede deshacer', () => {
      cola.borrar(5, 'Mercado');
      cola.borrar(6, 'Bus');

      cola.deshacerBorrado(5);

      expect(cola.operaciones()).toEqual([{ tipo: 'borrar', id: 6, nombre: 'Bus' }]);
      expect(guardado().length).toBe(1);
    });
  });

  it('aplica las operaciones en el orden en que se hicieron', async () => {
    cola.encolar(cafe);
    cola.editar(5, { nombre: 'Mercado', monto: 250 });
    cola.borrar(6, 'Bus');
    enLinea.and.returnValue(true);

    const envio = cola.enviar();
    servidor.expectNone({ method: 'PUT', url: ruta(5) });
    servidor.expectOne(alta).flush(enServidor(31));
    await tic();
    servidor.expectNone({ method: 'DELETE', url: ruta(6) });
    const edicion = servidor.expectOne({ method: 'PUT', url: ruta(5) });
    expect(edicion.request.body).toEqual({ nombre: 'Mercado', monto: 250 });
    edicion.flush(enServidor(5, { ...cafe, nombre: 'Mercado', monto: 250 }));
    await tic();
    servidor.expectOne({ method: 'DELETE', url: ruta(6) }).flush(null);
    await envio;

    expect(cola.operaciones()).toEqual([]);
    expect(toast.success).toHaveBeenCalledOnceWith('Se enviaron 3 cambios pendientes');
  });

  it('si la alta ya había llegado con valores anteriores, corrige el movimiento que devuelve la API', async () => {
    cola.encolar(cafe);
    cola.editarPendiente(creaciones()[0].idCliente, { monto: 9000 });
    enLinea.and.returnValue(true);

    const envio = cola.enviar();
    servidor.expectOne(alta).flush(enServidor(31));
    await tic();
    const correccion = servidor.expectOne({ method: 'PUT', url: ruta(31) });
    expect(correccion.request.body).toEqual({ nombre: 'Café', monto: 9000, tipo: 'gasto', fecha: '2026-12-13', categoria: 'Alimentación' });
    correccion.flush(enServidor(31, { ...cafe, monto: 9000 }));
    await envio;

    expect(cola.operaciones()).toEqual([]);
    expect(TestBed.inject(TransaccionesStoreService).transacciones().map((t) => t.monto)).toEqual([9000]);
  });

  it('un cambio hecho mientras la operación se estaba enviando no se pierde', async () => {
    cola.editar(5, { nombre: 'Mercado', monto: 100 });
    enLinea.and.returnValue(true);

    const envio = cola.enviar();
    const primera = servidor.expectOne({ method: 'PUT', url: ruta(5) });
    cola.editar(5, { monto: 300 });
    primera.flush(enServidor(5, { ...cafe, nombre: 'Mercado', monto: 100 }));
    await envio;
    await tic();

    const segunda = servidor.expectOne({ method: 'PUT', url: ruta(5) });
    expect(segunda.request.body).toEqual({ nombre: 'Mercado', monto: 300 });
    segunda.flush(enServidor(5, { ...cafe, nombre: 'Mercado', monto: 300 }));
    await tic();

    expect(cola.operaciones()).toEqual([]);
  });

  describe('errores al sincronizar', () => {
    const responder = (metodo: string, ruta: string, estado: number) =>
      servidor.expectOne({ method: metodo, url: ruta }).flush({ message: 'x' }, { status: estado, statusText: 'x' });

    it('si el servidor rechaza una alta (4xx) la descarta y avisa nombrándola', async () => {
      cola.encolar(cafe);
      enLinea.and.returnValue(true);

      const envio = cola.enviar();
      servidor.expectOne(alta).flush({ message: 'Datos inválidos' }, { status: 400, statusText: 'Bad Request' });
      await envio;

      expect(cola.operaciones()).toEqual([]);
      expect(toast.error.calls.mostRecent().args[0]).toContain('«Café»');
    });

    it('editar algo que ya no existe (404) descarta la operación, avisa y sigue con las demás', async () => {
      cola.editar(5, { nombre: 'Mercado' });
      cola.borrar(6, 'Bus');
      enLinea.and.returnValue(true);

      const envio = cola.enviar();
      responder('PUT', ruta(5), 404);
      await tic();
      servidor.expectOne({ method: 'DELETE', url: ruta(6) }).flush(null);
      await envio;

      expect(cola.operaciones()).toEqual([]);
      expect(toast.warning.calls.mostRecent().args[0]).toContain('«Mercado» ya no existe');
    });

    it('borrar algo que ya no existe (404) descarta la operación y avisa', async () => {
      cola.borrar(6, 'Bus');
      enLinea.and.returnValue(true);

      const envio = cola.enviar();
      responder('DELETE', ruta(6), 404);
      await envio;

      expect(cola.operaciones()).toEqual([]);
      expect(toast.info.calls.mostRecent().args[0]).toContain('«Bus»');
    });

    it('una edición que el servidor no valida (4xx) se descarta y se avisa nombrando el movimiento', async () => {
      cola.editar(5, { nombre: 'Mercado', monto: -1 });
      enLinea.and.returnValue(true);

      const envio = cola.enviar();
      responder('PUT', ruta(5), 400);
      await envio;

      expect(cola.operaciones()).toEqual([]);
      expect(toast.error.calls.mostRecent().args[0]).toContain('«Mercado»');
    });

    for (const estado of [401, 403, 408, 429, 500, 503]) {
      it(`un ${estado} conserva la operación y las siguientes para reintentar`, async () => {
        cola.editar(5, { nombre: 'Mercado' });
        cola.borrar(6, 'Bus');
        enLinea.and.returnValue(true);

        const envio = cola.enviar();
        responder('PUT', ruta(5), estado);
        await envio;

        servidor.expectNone({ method: 'DELETE', url: ruta(6) });
        expect(cola.operaciones().map((o) => o.tipo)).toEqual(['editar', 'borrar']);
        expect(toast.error).not.toHaveBeenCalled();
      });
    }

    it('sin red a mitad del envío conserva la operación y las siguientes', async () => {
      cola.borrar(6, 'Bus');
      cola.encolar(cafe);
      enLinea.and.returnValue(true);

      const envio = cola.enviar();
      servidor.expectOne({ method: 'DELETE', url: ruta(6) }).error(new ProgressEvent('error'));
      await envio;

      servidor.expectNone(alta);
      expect(cola.operaciones().map((o) => o.tipo)).toEqual(['borrar', 'crear']);
    });
  });
});
