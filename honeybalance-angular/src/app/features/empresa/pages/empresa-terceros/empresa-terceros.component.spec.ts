import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Tercero } from '../../models/empresa.models';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaTercerosComponent } from './empresa-terceros.component';

describe('EmpresaTercerosComponent', () => {
  const tercero: Tercero = {
    id: 't1', rol: 'proveedor', tipoPersona: 'juridica', tipoDocumento: '31', numeroDocumento: '800197268', digitoVerificacion: 4,
    nombre: 'Proveedor SAS', responsableIva: true, declaranteRenta: true, regimenSimple: false, autorretenedor: false,
    granContribuyente: false, municipio: 'Cali', correo: '', telefono: '', direccion: '', createdAt: '2026-12-01T00:00:00',
  };
  let store: jasmine.SpyObj<EmpresaStoreService>;
  let fixture: ComponentFixture<EmpresaTercerosComponent>;
  let pagina: EmpresaTercerosComponent;

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    store = jasmine.createSpyObj<EmpresaStoreService>('EmpresaStoreService', ['guardarTercero', 'eliminarTercero'], {
      terceros: signal<Tercero[]>([tercero]),
    } as unknown as Partial<EmpresaStoreService>);
    TestBed.configureTestingModule({ providers: [{ provide: EmpresaStoreService, useValue: store }] });
    fixture = TestBed.createComponent(EmpresaTercerosComponent);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lista cada tercero con su documento y dígito de verificación', () => {
    expect(texto()).toContain('Proveedor SAS');
    expect(texto()).toContain('NIT 800197268-4');
  });

  it('guarda sin enviar el dígito de verificación y cierra el formulario', async () => {
    store.guardarTercero.and.resolveTo(null);
    pagina.abrir(tercero);
    pagina.form.nombre = 'Renombrado';
    await pagina.guardar();

    const [datos, id] = store.guardarTercero.calls.mostRecent().args;
    expect(id).toBe('t1');
    expect(datos).toEqual({
      rol: 'proveedor', tipoPersona: 'juridica', tipoDocumento: '31', numeroDocumento: '800197268', nombre: 'Renombrado',
      responsableIva: true, declaranteRenta: true, regimenSimple: false, autorretenedor: false, granContribuyente: false,
      municipio: 'Cali', correo: '', telefono: '', direccion: '',
    });
    expect(pagina.modal()).toBeFalse();
  });

  it('un tercero nuevo deja que el servidor deduzca el tipo de persona', async () => {
    store.guardarTercero.and.resolveTo(null);
    pagina.abrir();
    Object.assign(pagina.form, { nombre: ' Ana ', numeroDocumento: ' 1020304050 ', tipoDocumento: '13' });
    await pagina.guardar();

    const [datos, id] = store.guardarTercero.calls.mostRecent().args;
    expect(id).toBeUndefined();
    expect(datos.tipoPersona).toBeUndefined();
    expect(datos.nombre).toBe('Ana');
    expect(datos.numeroDocumento).toBe('1020304050');
    expect(datos.declaranteRenta).toBeTrue();
  });

  it('si el servidor rechaza el tercero muestra su mensaje y deja el formulario abierto', async () => {
    store.guardarTercero.and.resolveTo('El dígito de verificación no corresponde al NIT');
    pagina.abrir();
    Object.assign(pagina.form, { nombre: 'Ana', numeroDocumento: '80019726' });
    await pagina.guardar();
    fixture.detectChanges();

    expect(pagina.modal()).toBeTrue();
    expect(texto()).toContain('El dígito de verificación no corresponde al NIT');
  });

  it('sin nombre o sin documento no llama al servidor', async () => {
    pagina.abrir();
    await pagina.guardar();

    expect(store.guardarTercero).not.toHaveBeenCalled();
  });

  it('si no se puede eliminar muestra el motivo', async () => {
    store.eliminarTercero.and.resolveTo('Registro no encontrado');
    pagina.porEliminar.set(tercero);
    await pagina.eliminar();
    fixture.detectChanges();

    expect(store.eliminarTercero).toHaveBeenCalledWith('t1');
    expect(texto()).toContain('Registro no encontrado');
  });
});
