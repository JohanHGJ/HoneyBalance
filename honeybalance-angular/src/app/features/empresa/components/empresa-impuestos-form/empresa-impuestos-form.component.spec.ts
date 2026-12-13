import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Gasto, ParametrosTributarios, Tercero } from '../../models/empresa.models';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { IMPUESTOS_VACIO, ImpuestosForm } from '../../utils/impuestos';
import { EmpresaImpuestosDetalleComponent } from '../empresa-impuestos-detalle.component';
import { EmpresaImpuestosFormComponent } from './empresa-impuestos-form.component';

@Component({
  standalone: true,
  imports: [EmpresaImpuestosFormComponent, EmpresaImpuestosDetalleComponent],
  template:
    '<app-empresa-impuestos-form [(form)]="form" [fecha]="fecha()" [esGasto]="esGasto()" />' +
    '<app-empresa-impuestos-detalle [m]="registro()" [neto]="registro().monto" />',
})
class AnfitrionComponent {
  form = signal<ImpuestosForm>({ ...IMPUESTOS_VACIO });
  fecha = signal('2026-12-01');
  esGasto = signal(true);
  registro = signal<Gasto>({ id: 'g1', fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 500, categoria: 'Otro', cuentaId: '' });
}

describe('bloque de impuestos', () => {
  const tercero = (id: string, rol: Tercero['rol']) =>
    ({ id, rol, nombre: 'Tercero ' + id, tipoDocumento: '31', numeroDocumento: '800197268', digitoVerificacion: 4 }) as Tercero;
  const parametros: ParametrosTributarios = {
    fecha: '2026-12-01', parametros: { uvt: 52_374 },
    conceptos: [{ clave: 'servicios', nombre: 'Servicios generales', clase: 'servicios', baseUvt: 2, baseMinima: 104_748, tarifaDeclarante: 4, tarifaNoDeclarante: 6 }],
  };
  let store: jasmine.SpyObj<EmpresaStoreService>;
  let fixture: ComponentFixture<AnfitrionComponent>;
  let anfitrion: AnfitrionComponent;
  let elemento: HTMLElement;

  const texto = () => (elemento.textContent ?? '').replace(/\s+/g, ' ');
  const opciones = (id: string) =>
    Array.from(elemento.querySelectorAll<HTMLOptionElement>('#' + id + ' option')).map(o => o.textContent?.trim());

  beforeEach(() => {
    store = jasmine.createSpyObj<EmpresaStoreService>('EmpresaStoreService', ['cargarParametros'], {
      terceros: signal([tercero('c', 'cliente'), tercero('p', 'proveedor'), tercero('a', 'ambos')]),
      parametros: signal<ParametrosTributarios | null>(parametros),
    } as unknown as Partial<EmpresaStoreService>);
    store.cargarParametros.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EmpresaStoreService, useValue: store },
        { provide: EmpresaConfigService, useValue: { formatMonto: (n: number) => '$' + n, moneda: () => ({ monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true }) } },
      ],
    });
    fixture = TestBed.createComponent(AnfitrionComponent);
    anfitrion = fixture.componentInstance;
    elemento = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('cerrado no pide nada al servidor ni muestra campos', () => {
    expect(store.cargarParametros).not.toHaveBeenCalled();
    expect(elemento.querySelector('#eimp-base')).toBeNull();
  });

  it('al abrirlo pide los parámetros de la fecha del registro una sola vez, y otra si cambia la fecha', () => {
    elemento.querySelector<HTMLButtonElement>('.eimp__toggle')!.click();
    fixture.detectChanges();
    expect(anfitrion.form().abierto).toBeTrue();
    expect(store.cargarParametros).toHaveBeenCalledOnceWith('2026-12-01');

    anfitrion.form.update(f => ({ ...f, base: 1000 }));
    fixture.detectChanges();
    expect(store.cargarParametros).toHaveBeenCalledTimes(1);

    anfitrion.fecha.set('2026-06-15');
    fixture.detectChanges();
    expect(store.cargarParametros).toHaveBeenCalledWith('2026-06-15');
  });

  it('ofrece los conceptos de retención que envía el servidor, con sus tarifas y base mínima', () => {
    anfitrion.form.set({ ...IMPUESTOS_VACIO, abierto: true, conceptoRetencion: 'servicios' });
    fixture.detectChanges();

    expect(opciones('eimp-concepto')).toEqual(['No aplica', 'Servicios generales']);
    expect(texto()).toContain('Declarante 4 %, no declarante 6 %');
    expect(texto()).toContain('$104748 (2 UVT)');
    expect(texto()).toContain('no reemplazan a un contador');
    expect(texto()).toContain('depende del municipio');
  });

  it('en un gasto lista proveedores y en un ingreso clientes; los de ambos roles siempre', () => {
    anfitrion.form.set({ ...IMPUESTOS_VACIO, abierto: true });
    fixture.detectChanges();
    expect(opciones('eimp-tercero')).toEqual(['Sin tercero', 'Tercero p · NIT 800197268-4', 'Tercero a · NIT 800197268-4']);

    anfitrion.esGasto.set(false);
    fixture.detectChanges();
    expect(opciones('eimp-tercero')).toEqual(['Sin tercero', 'Tercero c · NIT 800197268-4', 'Tercero a · NIT 800197268-4']);
  });

  it('la tarifa de IVA solo se pide para lo gravado y se limpia al dejar de serlo', () => {
    anfitrion.form.set({ ...IMPUESTOS_VACIO, abierto: true });
    fixture.detectChanges();
    expect(elemento.querySelector('#eimp-tarifa')).toBeNull();

    const elegir = (valor: string) => {
      const clase = elemento.querySelector<HTMLSelectElement>('#eimp-clase')!;
      clase.value = valor;
      clase.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    elegir('gravado');
    expect(anfitrion.form().claseIva).toBe('gravado');
    expect(opciones('eimp-tarifa')).toEqual(['19 %', '5 %', '0 %']);
    expect(anfitrion.form().tarifaIva).toBe(19);

    elegir('exento');
    expect(anfitrion.form().tarifaIva).toBe(0);
  });

  it('el detalle no pinta nada sin impuestos y muestra lo que calculó el servidor cuando los hay', () => {
    expect(texto()).not.toContain('Neto');

    anfitrion.registro.update(g => ({
      ...g, monto: 1_111_840, base: 1_000_000, claseIva: 'gravado', tarifaIva: 19, iva: 190_000, reteFuente: 40_000, reteIva: 28_500, reteIca: 9_660,
    }));
    fixture.detectChanges();

    expect(texto()).toContain('Base $1000000 · IVA 19 % $190000 · Retefuente $40000 · ReteIVA $28500 · ReteICA $9660 · Neto $1111840');
  });
});
