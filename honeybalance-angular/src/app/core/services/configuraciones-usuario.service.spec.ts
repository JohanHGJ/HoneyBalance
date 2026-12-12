import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ConfiguracionesUsuarioService } from './configuraciones-usuario.service';
import { ToastService } from './toast.service';

describe('ConfiguracionesUsuarioService', () => {
  const url = `${environment.apiBase}/ConfiguracionesUsuario/usuario/5`;
  let servidor: HttpTestingController;

  function crear(): ConfiguracionesUsuarioService {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ToastService, useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'info', 'error', 'warning']) },
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    return TestBed.inject(ConfiguracionesUsuarioService);
  }

  function iniciarSesion(): void {
    localStorage.setItem('honeybalance_token', 't');
    localStorage.setItem('honeybalance_token_exp', new Date(Date.now() + 3_600_000).toISOString());
    localStorage.setItem('honeybalance_user', JSON.stringify({ usuarioId: 5 }));
  }

  beforeEach(() => localStorage.clear());

  it('sin sesión no llama a la API', () => {
    const servicio = crear();

    servidor.expectNone(url);
    expect(servicio.loading()).toBeFalse();
  });

  it('con sesión pide la configuración del usuario al crearse', () => {
    iniciarSesion();
    const servicio = crear();

    expect(servidor.expectOne(url).request.method).toBe('GET');
    expect(servicio.loading()).toBeTrue();
  });

  it('un 404 significa que el usuario aún no tiene configuración, no un error', () => {
    iniciarSesion();
    const servicio = crear();

    servidor.expectOne(url).flush({ message: 'sin configuración' }, { status: 404, statusText: 'Not Found' });

    expect(servicio.ultimoError()).toBeNull();
    expect(servicio.backendDisponible()).toBeTrue();
    expect(servicio.loading()).toBeFalse();
  });

  it('un 500 marca el servidor como no disponible y deja el mensaje de error', () => {
    iniciarSesion();
    spyOn(console, 'error');
    const servicio = crear();

    servidor.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });

    expect(servicio.backendDisponible()).toBeFalse();
    expect(servicio.ultimoError()).toBe('No se pudo conectar con el servidor');
  });
});
