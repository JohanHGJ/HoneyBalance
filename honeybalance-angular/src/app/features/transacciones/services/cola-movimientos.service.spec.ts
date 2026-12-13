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
import { ColaMovimientosService } from './cola-movimientos.service';
import { TransaccionesStoreService } from './transacciones-store.service';

describe('ColaMovimientosService', () => {
  const url = `${environment.apiBase}/transacciones`;
  const alta = { method: 'POST', url: `${url}?ngsw-bypass=true` };
  const ana: StoredUser = { usuarioId: 7, nombreCompleto: 'Ana Ruiz', email: 'ana@example.com' };
  const luis: StoredUser = { usuarioId: 8, nombreCompleto: 'Luis Mora', email: 'luis@example.com' };
  const cafe: TransaccionCreateDto = { nombre: 'Café', monto: 5000, tipo: 'gasto', fecha: '2026-12-13', categoria: 'Alimentación', usuarioId: 7 };
  const enServidor = (id: number, dto = cafe): TransaccionResponseDto => ({ ...dto, transaccionId: id, fechaCreacion: '2026-12-13T10:00:00Z' });
  const tic = () => new Promise((resolver) => setTimeout(resolver));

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

    expect(cola.pendientes().map((p) => p.dto)).toEqual([cafe]);
    expect(JSON.parse(localStorage.getItem('honeybalance_7_movimientos_pendientes')!).length).toBe(1);
  });

  it('la cola es de cada usuario: otro no la ve y el dueño la recupera al volver', () => {
    cola.encolar(cafe);

    entrar(null);
    expect(cola.pendientes()).toEqual([]);
    entrar(luis);
    expect(cola.pendientes()).toEqual([]);
    entrar(null);
    entrar(ana);
    expect(cola.pendientes().map((p) => p.dto)).toEqual([cafe]);
  });

  it('al volver la red envía cada pendiente una sola vez y lo saca de la cola', async () => {
    cola.encolar(cafe);
    enLinea.and.returnValue(true);

    window.dispatchEvent(new Event('online'));
    servidor.expectOne({ method: 'GET', url }).flush([]);
    await tic();
    const peticion = servidor.expectOne(alta);
    expect(peticion.request.body).toEqual(cafe);
    peticion.flush(enServidor(31));
    await tic();

    expect(cola.pendientes()).toEqual([]);
    expect(localStorage.getItem('honeybalance_7_movimientos_pendientes')).toBe('[]');
    expect(TestBed.inject(TransaccionesStoreService).transacciones().map((t) => t.transaccionId)).toEqual([31]);
  });

  it('si el servidor rechaza el movimiento (4xx) lo descarta y avisa', async () => {
    cola.encolar(cafe);
    enLinea.and.returnValue(true);

    const envio = cola.enviar();
    servidor.expectOne({ method: 'GET', url }).flush([]);
    await tic();
    servidor.expectOne(alta).flush({ message: 'Datos inválidos' }, { status: 400, statusText: 'Bad Request' });
    await envio;

    expect(cola.pendientes()).toEqual([]);
    expect(toast.error).toHaveBeenCalled();
  });

  it('si el envío queda sin respuesta lo conserva y no lo repite cuando ya llegó al servidor', async () => {
    cola.encolar(cafe);
    enLinea.and.returnValue(true);

    let envio = cola.enviar();
    servidor.expectOne({ method: 'GET', url }).flush([enServidor(30)]);
    await tic();
    servidor.expectOne(alta).error(new ProgressEvent('error'));
    await envio;
    expect(cola.pendientes().length).toBe(1);

    envio = cola.enviar();
    servidor.expectOne({ method: 'GET', url }).flush([enServidor(31), enServidor(30)]);
    await envio;

    servidor.expectNone(alta);
    expect(cola.pendientes()).toEqual([]);
  });

  it('si el envío queda sin respuesta y no llegó, lo reintenta aunque exista otro igual más antiguo', async () => {
    cola.encolar(cafe);
    enLinea.and.returnValue(true);

    let envio = cola.enviar();
    servidor.expectOne({ method: 'GET', url }).flush([enServidor(30)]);
    await tic();
    servidor.expectOne(alta).error(new ProgressEvent('error'));
    await envio;

    envio = cola.enviar();
    servidor.expectOne({ method: 'GET', url }).flush([enServidor(30)]);
    await tic();
    servidor.expectOne(alta).flush(enServidor(31));
    await envio;

    expect(cola.pendientes()).toEqual([]);
  });

  it('un pendiente se puede descartar', () => {
    cola.encolar(cafe);

    cola.descartar(cola.pendientes()[0].idCliente);

    expect(cola.pendientes()).toEqual([]);
    expect(localStorage.getItem('honeybalance_7_movimientos_pendientes')).toBe('[]');
  });
});
