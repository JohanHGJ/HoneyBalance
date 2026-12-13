import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Cuenta, Factura, Gasto, Ingreso, ParametrosTributarios, Tercero } from '../models/empresa.models';
import { EmpresaConfigService } from '../services/empresa-config.service';
import { EmpresaStoreService } from '../services/empresa-store.service';
import { EmpresaFacturacionComponent } from './empresa-facturacion/empresa-facturacion.component';
import { EmpresaGastosComponent } from './empresa-gastos/empresa-gastos.component';
import { EmpresaIngresosComponent } from './empresa-ingresos/empresa-ingresos.component';

/** Lo que llegaría al servidor: sin las claves que quedan en undefined. */
const enviado = (llamada: jasmine.Spy): unknown => JSON.parse(JSON.stringify(llamada.calls.mostRecent().args.at(-1)));

describe('formularios de ingresos, gastos y facturas', () => {
  const tercero = { id: 't1', nombre: 'Proveedor SAS', rol: 'ambos', tipoDocumento: '31', numeroDocumento: '800197268', digitoVerificacion: 4 } as Tercero;
  const impuestos = {
    abierto: true, terceroId: 't1', base: 1_000_000, claseIva: 'gravado' as const, tarifaIva: 19,
    conceptoRetencion: 'servicios', aplicaReteIva: true, tarifaReteIcaPorMil: 9.66,
  };
  const campos = {
    terceroId: 't1', base: 1_000_000, claseIva: 'gravado', tarifaIva: 19,
    conceptoRetencion: 'servicios', aplicaReteIva: true, tarifaReteIcaPorMil: 9.66,
  };
  let store: jasmine.SpyObj<EmpresaStoreService>;

  beforeEach(() => {
    store = jasmine.createSpyObj<EmpresaStoreService>(
      'EmpresaStoreService',
      ['addGasto', 'updateGasto', 'addIngreso', 'updateIngreso', 'addFactura', 'updateFactura', 'cargarParametros'],
      {
        cuentas: signal<Cuenta[]>([]), gastos: signal<Gasto[]>([]), ingresos: signal<Ingreso[]>([]), facturas: signal<Factura[]>([]),
        terceros: signal<Tercero[]>([tercero]), parametros: signal<ParametrosTributarios | null>(null),
        gastosCategoriasEsteMes: signal([]), totalFacturado: signal(0),
        facturasPagadas: signal<Factura[]>([]), facturasPendientes: signal<Factura[]>([]), facturasVencidas: signal<Factura[]>([]),
      } as unknown as Partial<EmpresaStoreService>,
    );
    store.cargarParametros.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EmpresaStoreService, useValue: store },
        { provide: EmpresaConfigService, useValue: { formatMonto: (n: number) => String(n), moneda: () => ({ monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true }) } },
      ],
    });
  });

  describe('gastos', () => {
    const base = { fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: '500', categoria: 'Otro' as const, cuentaId: 'c1' };
    let pagina: EmpresaGastosComponent;

    beforeEach(() => {
      pagina = TestBed.createComponent(EmpresaGastosComponent).componentInstance;
      pagina.openModal();
    });

    it('sin abrir el bloque de impuestos guarda lo mismo que antes', () => {
      pagina.form.set({ ...base });
      pagina.save();

      expect(enviado(store.addGasto)).toEqual({ fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 500, categoria: 'Otro', cuentaId: 'c1' });
      expect(pagina.showModal()).toBeFalse();
    });

    it('con base no hace falta el monto: se guarda la base y los campos del bloque', () => {
      pagina.form.set({ ...base, monto: '' });
      pagina.impuestos.set(impuestos);
      pagina.save();

      expect(enviado(store.addGasto)).toEqual({ fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 1_000_000, categoria: 'Otro', cuentaId: 'c1', ...campos });
    });

    it('con tercero y sin nombre de proveedor usa el nombre del tercero', () => {
      pagina.form.set({ ...base, proveedor: '' });
      pagina.impuestos.set({ ...impuestos, base: null });
      pagina.save();

      expect(enviado(store.addGasto)).toEqual({ fecha: '2026-12-01', proveedor: 'Proveedor SAS', concepto: 'C', monto: 500, categoria: 'Otro', cuentaId: 'c1', terceroId: 't1' });
    });

    it('sin monto ni base no guarda', () => {
      pagina.form.set({ ...base, monto: '' });
      pagina.save();

      expect(store.addGasto).not.toHaveBeenCalled();
      expect(pagina.showModal()).toBeTrue();
    });

    it('al editar un gasto con impuestos abre el bloque con sus valores, y al cerrarlo los quita', () => {
      const gasto: Gasto = { id: 'g1', fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 1_111_840, categoria: 'Otro', cuentaId: 'c1', ...campos, claseIva: 'gravado', iva: 190_000 };
      pagina.openEdit(gasto);
      expect(pagina.impuestos()).toEqual(impuestos);

      pagina.impuestos.update(i => ({ ...i, abierto: false }));
      pagina.save();

      const [id, datos] = store.updateGasto.calls.mostRecent().args;
      expect(id).toBe('g1');
      expect('base' in datos && datos.base === undefined && datos.claseIva === undefined && datos.terceroId === undefined).toBeTrue();
      expect(datos.monto).toBe(1_111_840);
    });
  });

  it('un ingreso con base guarda los campos del bloque y, sin cliente escrito, el nombre del tercero', () => {
    const pagina = TestBed.createComponent(EmpresaIngresosComponent).componentInstance;
    pagina.openModal();
    pagina.form.set({ fecha: '2026-12-01', cliente: '', concepto: 'Venta', monto: '', estado: 'cobrado', cuentaId: '' });
    pagina.impuestos.set(impuestos);
    pagina.save();

    expect(enviado(store.addIngreso)).toEqual({ fecha: '2026-12-01', cliente: 'Proveedor SAS', concepto: 'Venta', monto: 1_000_000, estado: 'cobrado', cuentaId: '', ...campos });
  });

  it('la lista de gastos muestra los impuestos que devolvió el servidor y el formulario incluye el bloque', () => {
    (store.gastos as unknown as ReturnType<typeof signal<Gasto[]>>).set([
      { id: 'g1', fecha: '2026-12-01', proveedor: 'P', concepto: 'Compra', monto: 1_190_000, categoria: 'Otro', cuentaId: '', base: 1_000_000, claseIva: 'gravado', tarifaIva: 19, iva: 190_000 },
    ]);
    const fixture = TestBed.createComponent(EmpresaGastosComponent);
    fixture.componentInstance.openModal();
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;

    expect((elemento.textContent ?? '').replace(/\s+/g, ' ')).toContain('Base 1000000 · IVA 19 % 190000 · Neto 1190000');
    expect(elemento.querySelector('app-empresa-impuestos-form')).not.toBeNull();
  });

  it('una factura que supera el plazo legal lo avisa y la página aclara que no es factura electrónica', () => {
    (store.facturas as unknown as ReturnType<typeof signal<Factura[]>>).set([
      { id: 'f1', numero: '#0001', cliente: 'C', concepto: 'S', monto: 10, fecha: '2026-12-01', vencimiento: '2027-01-30', estado: 'pendiente', diasPlazo: 60, excedePlazoLegal: true },
      { id: 'f2', numero: '#0002', cliente: 'C', concepto: 'S', monto: 10, fecha: '2026-12-01', vencimiento: '2026-12-31', estado: 'pendiente', diasPlazo: 30, excedePlazoLegal: false },
      { id: 'f3', numero: '#0003', cliente: 'C', concepto: 'S', monto: 10, fecha: '2026-12-01', vencimiento: '2026-12-31', estado: 'pendiente' },
    ]);
    const fixture = TestBed.createComponent(EmpresaFacturacionComponent);
    fixture.componentInstance.abrirModal();
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelectorAll('.fac-plazo').length).toBe(1);
    expect(elemento.querySelector('.fac-plazo')?.textContent).toContain('Plazo de 60 días');
    expect(elemento.textContent).toContain('no son factura electrónica');
    expect(elemento.querySelector('app-empresa-impuestos-form')).not.toBeNull();
  });

  describe('facturas', () => {
    let pagina: EmpresaFacturacionComponent;

    beforeEach(() => {
      pagina = TestBed.createComponent(EmpresaFacturacionComponent).componentInstance;
      pagina.abrirModal();
      Object.assign(pagina.form, { cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-01' });
    });

    it('el vencimiento es opcional y sin bloque de impuestos se guarda como antes', () => {
      pagina.guardar();
      expect(enviado(store.addFactura)).toEqual({ cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-01', vencimiento: '', estado: 'pendiente' });

      pagina.abrirModal();
      Object.assign(pagina.form, { cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-01', vencimiento: '2026-12-31' });
      pagina.guardar();
      expect(enviado(store.addFactura)).toEqual({ cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-01', vencimiento: '2026-12-31', estado: 'pendiente' });
    });

    it('con base no exige monto y guarda los campos del bloque', () => {
      pagina.form.monto = 0;
      expect(pagina.formularioValido()).toBeFalsy();

      pagina.impuestos.set(impuestos);
      expect(pagina.formularioValido()).toBeTruthy();
      pagina.guardar();

      expect(enviado(store.addFactura)).toEqual({ cliente: 'Cliente', concepto: 'Servicio', monto: 1_000_000, fecha: '2026-12-01', vencimiento: '', estado: 'pendiente', ...campos });
    });
  });
});
