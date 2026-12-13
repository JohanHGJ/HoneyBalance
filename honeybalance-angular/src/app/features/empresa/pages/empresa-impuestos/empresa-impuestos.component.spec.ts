import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Obligacion, ParametrosTributarios, ResumenImpuestos } from '../../models/empresa.models';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaImpuestosComponent } from './empresa-impuestos.component';

describe('EmpresaImpuestosComponent', () => {
  const resumen: ResumenImpuestos = {
    desde: '2026-12-01', hasta: '2026-12-31', ivaGenerado: 240_000, ivaDescontable: 190_000, saldoIva: 50_000,
    retencionesPracticadas: { reteFuente: 25_000, reteIva: 28_500, reteIca: 10_000, total: 63_500 },
    retencionesAFavor: { reteFuente: 80_000, reteIva: 36_000, reteIca: 20_000, total: 136_000 },
  };
  const obligaciones: Obligacion[] = [
    { clave: 'iva', nombre: 'Declaración de IVA', periodicidad: 'cuatrimestral', aplica: true, motivo: 'La empresa es responsable de IVA' },
    { clave: 'anticipo_simple', nombre: 'Anticipo del régimen simple', periodicidad: 'bimestral', aplica: false, motivo: 'La empresa no pertenece al régimen simple' },
  ];
  let store: jasmine.SpyObj<EmpresaStoreService>;
  let impuestos: ReturnType<typeof signal<ResumenImpuestos | null>>;
  let fixture: ComponentFixture<EmpresaImpuestosComponent>;

  const texto = () => ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');

  async function crear(): Promise<void> {
    fixture = TestBed.createComponent(EmpresaImpuestosComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    impuestos = signal<ResumenImpuestos | null>(null);
    store = jasmine.createSpyObj<EmpresaStoreService>('EmpresaStoreService', ['cargarImpuestos', 'cargarObligaciones', 'cargarParametros'], {
      impuestos,
      obligaciones: signal(obligaciones),
      parametros: signal<ParametrosTributarios | null>({ fecha: '2026-12-12', parametros: { uvt: 52_374 }, conceptos: [] }),
    } as unknown as Partial<EmpresaStoreService>);
    store.cargarImpuestos.and.callFake(async () => { impuestos.set(resumen); return null; });
    store.cargarObligaciones.and.resolveTo();
    store.cargarParametros.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        { provide: EmpresaStoreService, useValue: store },
        { provide: EmpresaConfigService, useValue: { formatMonto: (n: number) => `$${n}`, formatSaldo: (n: number) => `$${n}` } },
      ],
    });
  });

  it('al entrar pide el periodo que decide el servidor y muestra sus valores', async () => {
    await crear();

    expect(store.cargarImpuestos).toHaveBeenCalledOnceWith(undefined, undefined);
    expect(store.cargarObligaciones).toHaveBeenCalled();
    expect(fixture.componentInstance.desde).toBe('2026-12-01');
    expect(fixture.componentInstance.hasta).toBe('2026-12-31');
    expect(texto()).toContain('$240000');
    expect(texto()).toContain('$190000');
    expect(texto()).toContain('$50000');
    expect(texto()).toContain('$63500');
    expect(texto()).toContain('$136000');
    expect(texto()).toContain('$52374');
  });

  it('lista las obligaciones con su periodicidad, si aplican y el motivo', async () => {
    await crear();

    expect(texto()).toContain('Declaración de IVA');
    expect(texto()).toContain('cuatrimestral');
    expect(texto()).toContain('La empresa no pertenece al régimen simple');
    expect(texto()).toContain('No aplica');
  });

  it('consulta el periodo elegido y muestra el motivo si el servidor lo rechaza', async () => {
    await crear();
    store.cargarImpuestos.and.resolveTo('La fecha inicial no puede ser posterior a la final');
    fixture.componentInstance.desde = '2026-12-31';
    fixture.componentInstance.hasta = '2026-12-01';

    await fixture.componentInstance.consultar();
    fixture.detectChanges();

    expect(store.cargarImpuestos).toHaveBeenCalledWith('2026-12-31', '2026-12-01');
    expect(texto()).toContain('La fecha inicial no puede ser posterior a la final');
  });

  it('muestra los avisos legales', async () => {
    await crear();

    expect(texto()).toContain('no reemplazan a un contador');
    expect(texto()).toContain('depende del municipio');
  });
});
