import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { TokenService } from './token.service';
import { jwtDePrueba } from './token.service.spec';

describe('AuthService', () => {
  const api = `${environment.apiBase}/auth`;
  const enUnaHora = () => new Date(Date.now() + 3_600_000).toISOString();
  const usuario = { usuarioId: 7, nombreCompleto: 'Ana Ruiz', email: 'ana@example.com' };
  let servicio: AuthService;
  let servidor: HttpTestingController;
  let tokens: TokenService;
  let router: jasmine.SpyObj<Router>;

  function crear(): void {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: ToastService, useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'info', 'error', 'warning']) },
      ],
    });
    servicio = TestBed.inject(AuthService);
    servidor = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
  }

  beforeEach(() => localStorage.clear());

  // login y logout avisan a otro servicio con un import diferido; hay que dejarlo terminar
  // antes de que la prueba destruya el inyector.
  afterEach(async () => {
    await import('./configuraciones-usuario.service');
    await new Promise((resolver) => setTimeout(resolver));
  });

  it('al iniciar sesión guarda los tokens y publica el usuario', async () => {
    crear();
    servicio.login({ email: 'ana@example.com', password: 'Segura#123' }).subscribe();

    servidor.expectOne(`${api}/login`).flush({ token: 'acceso', expiresAt: enUnaHora(), refreshToken: 'refresco', usuario });

    expect(tokens.getToken()).toBe('acceso');
    expect(tokens.getRefreshToken()).toBe('refresco');
    expect(await firstValueFrom(servicio.isAuthenticated$)).toBeTrue();
    expect(await firstValueFrom(servicio.currentUser$)).toEqual(usuario);
  });

  it('un inicio de sesión rechazado no deja sesión', async () => {
    crear();
    let estado = 0;
    servicio.login({ email: 'ana@example.com', password: 'mala' }).subscribe({ error: (e) => (estado = e.status) });

    servidor.expectOne(`${api}/login`).flush({ message: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });

    expect(estado).toBe(401);
    expect(tokens.getToken()).toBeNull();
    expect(await firstValueFrom(servicio.isAuthenticated$)).toBeFalse();
  });

  it('refrescar sin token de refresco responde false sin llamar a la API', async () => {
    crear();

    expect(await firstValueFrom(servicio.refreshAccessToken())).toBeFalse();
    servidor.expectNone(`${api}/refresh`);
  });

  it('refrescar reemplaza ambos tokens y conserva el usuario', async () => {
    crear();
    tokens.setToken('viejo', enUnaHora(), usuario);
    tokens.setRefreshToken('refresco-1');
    const resultado = firstValueFrom(servicio.refreshAccessToken());

    const peticion = servidor.expectOne(`${api}/refresh`);
    peticion.flush({ accessToken: 'nuevo', expiresAt: enUnaHora(), refreshToken: 'refresco-2' });

    expect(peticion.request.body).toEqual({ RefreshToken: 'refresco-1' });
    expect(await resultado).toBeTrue();
    expect(tokens.getToken()).toBe('nuevo');
    expect(tokens.getRefreshToken()).toBe('refresco-2');
    expect(tokens.getUserInfo()).toEqual(usuario);
  });

  it('si el refresco falla cierra la sesión y vuelve al inicio', async () => {
    crear();
    spyOn(console, 'warn');
    tokens.setToken('viejo', enUnaHora(), usuario);
    tokens.setRefreshToken('refresco-1');
    const resultado = firstValueFrom(servicio.refreshAccessToken());

    servidor.expectOne(`${api}/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(await resultado).toBeFalse();
    expect(tokens.getToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('si el refresco falla por falta de red conserva la sesión', async () => {
    crear();
    spyOn(console, 'warn');
    tokens.setToken('viejo', enUnaHora(), usuario);
    tokens.setRefreshToken('refresco-1');
    const resultado = firstValueFrom(servicio.refreshAccessToken());

    servidor.expectOne(`${api}/refresh`).error(new ProgressEvent('error'));

    expect(await resultado).toBeFalse();
    expect(tokens.getToken()).toBe('viejo');
    expect(tokens.getRefreshToken()).toBe('refresco-1');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('si el servidor falla al refrescar (5xx) conserva la sesión', async () => {
    crear();
    spyOn(console, 'warn');
    tokens.setToken('viejo', enUnaHora(), usuario);
    tokens.setRefreshToken('refresco-1');
    const resultado = firstValueFrom(servicio.refreshAccessToken());

    servidor.expectOne(`${api}/refresh`).flush(null, { status: 503, statusText: 'Service Unavailable' });

    expect(await resultado).toBeFalse();
    expect(tokens.getToken()).toBe('viejo');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('al arrancar con el token de acceso vencido y uno de refresco la sesión sigue abierta', async () => {
    localStorage.setItem('honeybalance_token', 'vencido');
    localStorage.setItem('honeybalance_token_exp', new Date(Date.now() - 60_000).toISOString());
    localStorage.setItem('honeybalance_user', JSON.stringify(usuario));
    localStorage.setItem('honeybalance_refresh_token', 'refresco-1');
    crear();
    servicio.refreshAuthState();

    expect(servicio.isAuthenticated()).toBeTrue();
    expect(await firstValueFrom(servicio.isAuthenticated$)).toBeTrue();
    expect(await firstValueFrom(servicio.currentUser$)).toEqual(usuario);
    expect(tokens.getToken()).toBe('vencido');
  });

  it('al cerrar sesión vacía los datos que el service worker guardó para usar sin conexión', async () => {
    const guardados = await caches.open('ngsw:/:1:data:personal:cache');
    await guardados.put('/api/transacciones', new Response('[]'));
    const estaticos = await caches.open('ngsw:/:abc:assets:app:cache');
    await estaticos.put('/main.js', new Response(''));
    crear();
    tokens.setToken('acceso', enUnaHora(), usuario);

    servicio.logout();
    await new Promise((resolver) => setTimeout(resolver, 100));

    expect((await guardados.keys()).length).toBe(0);
    expect((await estaticos.keys()).length).toBe(1);
    await caches.delete('ngsw:/:1:data:personal:cache');
    await caches.delete('ngsw:/:abc:assets:app:cache');
  });

  it('distingue los roles a partir del JWT', () => {
    localStorage.setItem('honeybalance_token', jwtDePrueba({ sub: '1', role: 'Administrador' }));
    localStorage.setItem('honeybalance_token_exp', enUnaHora());
    crear();

    expect(servicio.isAdminOrSuperAdmin()).toBeTrue();
    expect(servicio.isAdministrador()).toBeTrue();
    expect(servicio.isSuperAdmin()).toBeFalse();
  });
});
