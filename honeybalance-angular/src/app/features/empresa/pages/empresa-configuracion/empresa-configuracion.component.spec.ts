import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmpresaResumen } from '../../models/empresa.models';
import { EmpresaConfigService, MonedaConfig, NegocioConfig } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfiguracionComponent } from './empresa-configuracion.component';

describe('EmpresaConfiguracionComponent', () => {
  const base: NegocioConfig = { nombre: 'Mi SAS', tipo: 'SAS', rfc: '800197268', pais: 'Colombia', ciudad: '', tel: '', web: '', correo: '', desc: '' };
  const empresas: EmpresaResumen[] = [
    { id: 'e1', nombre: 'Primera', predeterminada: true },
    { id: 'e2', nombre: 'Segunda', predeterminada: false },
  ];
  let negocio: ReturnType<typeof signal<NegocioConfig>>;
  let config: jasmine.SpyObj<EmpresaConfigService>;
  let store: jasmine.SpyObj<EmpresaStoreService>;
  let fixture: ComponentFixture<EmpresaConfiguracionComponent>;
  let pagina: EmpresaConfiguracionComponent;

  const texto = () => ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');

  beforeEach(() => {
    negocio = signal<NegocioConfig>({ ...base });
    config = jasmine.createSpyObj<EmpresaConfigService>('EmpresaConfigService', ['updateNegocio', 'updateMoneda'], {
      negocio,
      moneda: signal<MonedaConfig>({ monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true }),
    } as unknown as Partial<EmpresaConfigService>);
    store = jasmine.createSpyObj<EmpresaStoreService>(
      'EmpresaStoreService',
      ['cargarEmpresas', 'crearEmpresa', 'predeterminarEmpresa', 'eliminarEmpresa', 'cambiarEmpresa'],
      { empresas: signal(empresas), empresaId: signal<string | null>('e1') } as unknown as Partial<EmpresaStoreService>,
    );
    store.cargarEmpresas.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [{ provide: EmpresaConfigService, useValue: config }, { provide: EmpresaStoreService, useValue: store }],
    });
    fixture = TestBed.createComponent(EmpresaConfiguracionComponent);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('cuando llega la configuración de otra empresa el formulario muestra la nueva', () => {
    expect(pagina.negocio.nombre).toBe('Mi SAS');

    negocio.set({ ...base, nombre: 'Segunda', responsableIva: true, digitoVerificacion: 4 });
    fixture.detectChanges();

    expect(pagina.negocio.nombre).toBe('Segunda');
    expect(pagina.negocio.responsableIva).toBeTrue();
  });

  it('el perfil tributario muestra el dígito de verificación del servidor y guarda los campos nuevos', () => {
    negocio.set({ ...base, tipoDocumento: '31', digitoVerificacion: 4 });
    pagina.abrirTab('tributario');
    fixture.detectChanges();
    expect(texto()).toContain('800197268-4');
    expect(texto()).toContain('no reemplaza');

    Object.assign(pagina.negocio, { tipoPersona: 'juridica', responsableIva: true, municipio: 'Bogotá', tarifaIcaPorMil: 9.66, plazoPagoDias: 30 });
    pagina.guardarNegocio();

    expect(config.updateNegocio).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      nombre: 'Mi SAS', tipoPersona: 'juridica', tipoDocumento: '31', responsableIva: true, municipio: 'Bogotá', tarifaIcaPorMil: 9.66, plazoPagoDias: 30,
    }));
  });

  it('la pestaña de empresas las pide al servidor y marca la abierta y la predeterminada', () => {
    pagina.abrirTab('empresas');
    fixture.detectChanges();

    expect(store.cargarEmpresas).toHaveBeenCalled();
    expect(texto()).toContain('Primera');
    expect(texto()).toContain('Predeterminada');
    expect(pagina.abierta(empresas[0])).toBeTrue();
    expect(pagina.abierta(empresas[1])).toBeFalse();
  });

  it('abrir otra empresa cambia la empresa activa', () => {
    pagina.abrirEmpresa(empresas[1]);

    expect(store.cambiarEmpresa).toHaveBeenCalledOnceWith('e2');
  });

  it('crear una empresa limpia el nombre; si el servidor la rechaza muestra el motivo', async () => {
    pagina.abrirTab('empresas');
    store.crearEmpresa.and.resolveTo(null);
    pagina.nuevaEmpresa = '  Tercera ';
    await pagina.crearEmpresa();
    expect(store.crearEmpresa).toHaveBeenCalledWith('Tercera');
    expect(pagina.nuevaEmpresa).toBe('');

    store.crearEmpresa.and.resolveTo('Límite de 5 empresas alcanzado');
    pagina.nuevaEmpresa = 'Sexta';
    await pagina.crearEmpresa();
    fixture.detectChanges();

    expect(texto()).toContain('Límite de 5 empresas alcanzado');
    expect(pagina.nuevaEmpresa).toBe('Sexta');
  });

  it('eliminar pide confirmación antes de llamar al servidor', async () => {
    store.eliminarEmpresa.and.resolveTo('Elija otra empresa como predeterminada antes de eliminar esta');
    pagina.abrirTab('empresas');

    pagina.pedirEliminar(empresas[1]);
    expect(store.eliminarEmpresa).not.toHaveBeenCalled();

    await pagina.eliminarEmpresa();
    fixture.detectChanges();
    expect(store.eliminarEmpresa).toHaveBeenCalledOnceWith('e2');
    expect(texto()).toContain('Elija otra empresa como predeterminada antes de eliminar esta');
  });

  it('predeterminar usa la respuesta del servidor para avisar de un fallo', async () => {
    store.predeterminarEmpresa.and.resolveTo('Registro no encontrado');
    pagina.abrirTab('empresas');

    await pagina.predeterminar(empresas[1]);
    fixture.detectChanges();

    expect(store.predeterminarEmpresa).toHaveBeenCalledOnceWith('e2');
    expect(texto()).toContain('Registro no encontrado');
  });
});
