import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { EmpresaConfigService } from './empresa-config.service';

describe('EmpresaConfigService', () => {
  const ruta = `${environment.apiBase}/Empresa/configuracion`;
  const moneda = { monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true };
  let config: EmpresaConfigService;
  let servidor: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;

  /** El guardado sale en una microtarea para juntar varios cambios seguidos. */
  const esperar = () => new Promise<void>((resolver) => setTimeout(resolver));

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('honeybalance_token', 't');
    localStorage.setItem('honeybalance_token_exp', new Date(Date.now() + 3_600_000).toISOString());
    localStorage.setItem('honeybalance_user', JSON.stringify({ usuarioId: 5 }));
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error']);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ToastService, useValue: toast }],
    });
    config = TestBed.inject(EmpresaConfigService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('un saldo negativo conserva el signo', () => {
    config.aplicar({ negocio: config.negocio(), moneda });

    expect(config.formatSaldo(-6118400).replace(/\s/g, ' ')).toBe('-$ 6.118.400');
    expect(config.formatSaldo(5000000).replace(/\s/g, ' ')).toBe('$ 5.000.000');
  });

  it('una configuración sin perfil tributario no inventa valores que luego pisarían los del servidor', async () => {
    config.aplicar({ negocio: { ...config.negocio(), nombre: 'Mi SAS' }, moneda });

    config.updateNegocio({ ciudad: 'Cali' });
    await esperar();
    const peticion = servidor.expectOne(ruta);
    expect(Object.keys(peticion.request.body.negocio).sort())
      .toEqual(['ciudad', 'correo', 'desc', 'nombre', 'pais', 'rfc', 'tel', 'tipo', 'web']);
    peticion.flush({ negocio: peticion.request.body.negocio, moneda });
  });

  it('envía el perfil tributario sin el dígito de verificación y toma el que calcula el servidor', async () => {
    config.aplicar({ negocio: { ...config.negocio(), rfc: '800197268', tipoDocumento: '31', digitoVerificacion: 4 }, moneda });

    config.updateNegocio({ rfc: '899999068', tipoPersona: 'juridica', responsableIva: true, tarifaIcaPorMil: 9.66, plazoPagoDias: 30 });
    await esperar();
    const peticion = servidor.expectOne(ruta);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body.negocio).toEqual(jasmine.objectContaining({
      rfc: '899999068', tipoPersona: 'juridica', tipoDocumento: '31', responsableIva: true, tarifaIcaPorMil: 9.66, plazoPagoDias: 30,
    }));
    expect('digitoVerificacion' in peticion.request.body.negocio).toBeFalse();
    peticion.flush({ negocio: { ...peticion.request.body.negocio, digitoVerificacion: 1 }, moneda });

    expect(config.negocio().digitoVerificacion).toBe(1);
    expect(config.negocio().responsableIva).toBeTrue();
  });

  it('con una empresa elegida guarda la configuración en esa empresa y la recuerda', async () => {
    config.elegirEmpresa('e2');
    expect(localStorage.getItem('honeybalance_5_empresa_activa')).toBe('"e2"');

    config.updateMoneda({ showCents: true });
    await esperar();
    servidor.expectOne(`${ruta}?empresa=e2`).flush({ negocio: config.negocio(), moneda });

    config.elegirEmpresa(null);
    expect(localStorage.getItem('honeybalance_5_empresa_activa')).toBeNull();
  });

  it('si la API rechaza el perfil muestra el motivo que da el servidor', async () => {
    config.updateNegocio({ plazoPagoDias: 0 });
    await esperar();
    servidor.expectOne(ruta).flush(
      { errors: { 'Negocio.PlazoPagoDias': ['El plazo de pago debe estar entre 1 y 365 días'] } },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(toast.error).toHaveBeenCalledWith('El plazo de pago debe estar entre 1 y 365 días');

    config.updateNegocio({ plazoPagoDias: 30 });
    await esperar();
    servidor.expectOne(ruta).error(new ProgressEvent('error'));

    expect(toast.error).toHaveBeenCalledWith('No se pudo guardar la configuración de la empresa.');
  });
});
