import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { ReportesService } from './reportes.service';
import { ToastService } from './toast.service';

describe('ReportesService', () => {
  const api = `${environment.apiBase}/Reportes`;
  let servicio: ReportesService;
  let servidor: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;
  let enlace: HTMLAnchorElement;

  beforeEach(() => {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error']);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ToastService, useValue: toast }],
    });
    servicio = TestBed.inject(ReportesService);
    servidor = TestBed.inject(HttpTestingController);
    enlace = document.createElement('a');
    spyOn(enlace, 'click');
    spyOn(document, 'createElement').and.returnValue(enlace);
  });

  afterEach(() => servidor.verify());

  it('descarga el archivo con el nombre que envía la API', async () => {
    const descarga = servicio.descargar('transacciones', 'xlsx', { desde: '2026-12-01', hasta: '2026-12-31', id: undefined });
    expect(servicio.generando()).toBeTrue();

    const peticion = servidor.expectOne((p) => p.url === `${api}/transacciones`);
    expect(peticion.request.params.toString()).toBe('formato=xlsx&desde=2026-12-01&hasta=2026-12-31');
    peticion.flush(new Blob(['x']), {
      headers: { 'Content-Disposition': "attachment; filename=HoneyBalance-transacciones-2026-12.xlsx; filename*=UTF-8''HoneyBalance-transacciones-2026-12.xlsx" },
    });
    await descarga;

    expect(enlace.download).toBe('HoneyBalance-transacciones-2026-12.xlsx');
    expect(enlace.click).toHaveBeenCalled();
    expect(servicio.generando()).toBeFalse();
  });

  it('envía los datos de la calculadora y avisa si la API falla', async () => {
    const descarga = servicio.descargarEntorno('emp-credito', 'pdf', { inp: { capital: 1000 } });

    const peticion = servidor.expectOne((p) => p.url === `${api}/entorno/emp-credito`);
    expect(peticion.request.body).toEqual({ inp: { capital: 1000 } });
    peticion.flush(new Blob(['{}']), { status: 500, statusText: 'Server Error' });
    await descarga;

    expect(toast.error).toHaveBeenCalled();
    expect(enlace.click).not.toHaveBeenCalled();
    expect(servicio.generando()).toBeFalse();
  });
});
