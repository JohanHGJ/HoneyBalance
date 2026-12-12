import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { TokenService } from '../services/token.service';
import { AuthInterceptor } from './auth.interceptor';

describe('AuthInterceptor', () => {
  const api = environment.apiBase;
  let http: HttpClient;
  let servidor: HttpTestingController;
  let tokens: TokenService;
  let auth: jasmine.SpyObj<AuthService>;
  let toast: jasmine.SpyObj<ToastService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    localStorage.clear();
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['refreshAccessToken']);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['warning']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpClient);
    servidor = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
    tokens.setToken('viejo', new Date(Date.now() + 3_600_000).toISOString(), { usuarioId: 1 });
  });

  afterEach(() => servidor.verify());

  it('agrega el token solo a las peticiones de la API', () => {
    http.get(`${api}/Transacciones`).subscribe();
    http.get('https://otro-servicio.example/datos').subscribe();

    expect(servidor.expectOne(`${api}/Transacciones`).request.headers.get('Authorization')).toBe('Bearer viejo');
    expect(servidor.expectOne('https://otro-servicio.example/datos').request.headers.has('Authorization')).toBeFalse();
  });

  it('tras un 401 refresca la sesión y repite la petición con el token nuevo', () => {
    auth.refreshAccessToken.and.callFake(() => {
      tokens.setToken('nuevo', new Date(Date.now() + 3_600_000).toISOString(), { usuarioId: 1 });
      return of(true);
    });
    let respuesta: unknown;
    http.get(`${api}/Transacciones`).subscribe((r) => (respuesta = r));

    servidor.expectOne(`${api}/Transacciones`).flush(null, { status: 401, statusText: 'Unauthorized' });
    const repetida = servidor.expectOne(`${api}/Transacciones`);
    repetida.flush([{ transaccionId: 1 }]);

    expect(repetida.request.headers.get('Authorization')).toBe('Bearer nuevo');
    expect(respuesta).toEqual([{ transaccionId: 1 }]);
    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1);
  });

  it('si la sesión no se puede refrescar la petición falla y no se repite', () => {
    auth.refreshAccessToken.and.returnValue(of(false));
    let fallo = false;
    http.get(`${api}/Transacciones`).subscribe({ error: () => (fallo = true) });

    servidor.expectOne(`${api}/Transacciones`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(fallo).toBeTrue();
  });

  it('un 401 del inicio de sesión no intenta refrescar', () => {
    let estado = 0;
    http.post(`${api}/auth/login`, {}).subscribe({ error: (e) => (estado = e.status) });

    servidor.expectOne(`${api}/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(estado).toBe(401);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('un 403 borra la sesión y vuelve al inicio', () => {
    spyOn(console, 'warn');
    http.get(`${api}/Admin/usuarios`).subscribe({ error: () => undefined });

    servidor.expectOne(`${api}/Admin/usuarios`).flush(null, { status: 403, statusText: 'Forbidden' });

    expect(tokens.getToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('un 429 avisa al usuario y conserva la sesión', () => {
    http.get(`${api}/Transacciones`).subscribe({ error: () => undefined });

    servidor.expectOne(`${api}/Transacciones`).flush(null, { status: 429, statusText: 'Too Many Requests' });

    expect(toast.warning).toHaveBeenCalled();
    expect(tokens.getToken()).toBe('viejo');
  });
});
