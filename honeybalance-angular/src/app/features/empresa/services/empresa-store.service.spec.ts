import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { Cuenta } from '../models/empresa.models';
import { EmpresaConfigService } from './empresa-config.service';
import { EmpresaStoreService } from './empresa-store.service';

describe('EmpresaStoreService', () => {
  const api = `${environment.apiBase}/Empresa`;
  const cuenta: Cuenta = { id: 'c1', nombre: 'Caja', banco: '', saldo: 1000, tipo: 'efectivo', createdAt: '2026-01-01T00:00:00' };
  const vacio = { cuentas: [], ingresos: [], gastos: [], facturas: [] };
  let store: EmpresaStoreService;
  let servidor: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;

  /** Deja pasar las promesas de la cola de peticiones. */
  const esperar = () => new Promise<void>((resolver) => setTimeout(resolver));

  async function cargarCon(datos: object): Promise<void> {
    store.cargar();
    await esperar();
    servidor.expectOne(api).flush(datos);
    await esperar();
  }

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('honeybalance_token', 't');
    localStorage.setItem('honeybalance_token_exp', new Date(Date.now() + 3_600_000).toISOString());
    localStorage.setItem('honeybalance_user', JSON.stringify({ usuarioId: 5 }));
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error', 'warning']);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ToastService, useValue: toast }],
    });
    store = TestBed.inject(EmpresaStoreService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('carga lo que devuelve el servidor y completa cuentaId cuando viene omitido', async () => {
    await cargarCon({
      ...vacio,
      cuentas: [cuenta],
      gastos: [{ id: 'g1', fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 50, categoria: 'Otro' }],
      configuracion: { negocio: { nombre: 'Mi Negocio' }, moneda: { monedaSel: 'USD', localeSel: 'en-US', showCents: true, showSymbol: true } },
    });

    expect(store.totalDisponible()).toBe(1000);
    expect(store.gastos()[0].cuentaId).toBe('');
    expect(TestBed.inject(EmpresaConfigService).nombreEmpresa()).toBe('Mi Negocio');
  });

  it('un ingreso cobrado suma al saldo de inmediato y se envía a la API', async () => {
    await cargarCon({ ...vacio, cuentas: [cuenta] });

    store.addIngreso({ fecha: '2026-12-01', cliente: 'Cliente', concepto: 'Venta', monto: 500, estado: 'cobrado', cuentaId: 'c1' });
    expect(store.cuentas()[0].saldo).toBe(1500);

    await esperar();
    const peticion = servidor.expectOne(`${api}/ingresos`);
    expect(peticion.request.body).toEqual(jasmine.objectContaining({ id: store.ingresos()[0].id, monto: 500, cuentaId: 'c1' }));
    peticion.flush({ ingreso: store.ingresos()[0], cuentas: [{ ...cuenta, saldo: 1500 }] });
    await esperar();

    expect(store.cuentas()[0].saldo).toBe(1500);
  });

  it('un ingreso pendiente no mueve el saldo y un gasto lo resta', async () => {
    await cargarCon({ ...vacio, cuentas: [cuenta] });

    store.addIngreso({ fecha: '2026-12-01', cliente: '', concepto: '', monto: 500, estado: 'pendiente', cuentaId: 'c1' });
    store.addGasto({ fecha: '2026-12-01', proveedor: '', concepto: '', monto: 200, categoria: 'Renta', cuentaId: 'c1' });

    expect(store.cuentas()[0].saldo).toBe(800);

    await esperar();
    const ingreso = servidor.expectOne(`${api}/ingresos`);
    expect(ingreso.request.body.cliente).toBeNull();
    ingreso.flush({ cuentas: [cuenta] });
    await esperar();
    servidor.expectOne(`${api}/gastos`).flush({ cuentas: [{ ...cuenta, saldo: 800 }] });
    await esperar();
  });

  it('si la API rechaza el cambio avisa y vuelve a lo guardado en el servidor', async () => {
    await cargarCon({ ...vacio, cuentas: [cuenta] });

    store.addGasto({ fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 200, categoria: 'Renta', cuentaId: 'c1' });
    expect(store.cuentas()[0].saldo).toBe(800);

    await esperar();
    servidor.expectOne(`${api}/gastos`).flush({ mensaje: 'La cuenta seleccionada no existe' }, { status: 400, statusText: 'Bad Request' });
    await esperar();
    servidor.expectOne(api).flush({ ...vacio, cuentas: [cuenta] });
    await esperar();

    expect(toast.error).toHaveBeenCalledWith('La cuenta seleccionada no existe');
    expect(store.gastos()).toEqual([]);
    expect(store.cuentas()[0].saldo).toBe(1000);
  });

  it('sube una sola vez los datos que el navegador tenía antes de la API', async () => {
    localStorage.setItem('honeybalance_5_empresa_cuentas', JSON.stringify([{ ...cuenta, id: '11111111-1111-4111-8111-111111111111' }]));
    localStorage.setItem('honeybalance_5_empresa_gastos', JSON.stringify([
      { id: 'x', fecha: '2026-11-01', proveedor: 'P', concepto: 'C', monto: 30, categoria: 'Otro', cuentaId: '' },
      { id: 'y', fecha: '', proveedor: 'Sin fecha', concepto: 'C', monto: 30, categoria: 'Otro', cuentaId: '' },
    ]));

    store.cargar();
    await esperar();
    servidor.expectOne(api).flush(vacio);
    await esperar();
    const importar = servidor.expectOne(`${api}/importar`);
    expect(importar.request.body.cuentas.length).toBe(1);
    expect(importar.request.body.gastos).toEqual([jasmine.objectContaining({ id: null, fecha: '2026-11-01', cuentaId: null })]);
    importar.flush({ ...vacio, cuentas: [cuenta] });
    await esperar();

    expect(store.cuentas()).toEqual([cuenta]);
    expect(localStorage.getItem('honeybalance_5_empresa_respaldo_local')).not.toBeNull();
  });

  it('la factura nueva toma el número siguiente al mayor', async () => {
    await cargarCon({
      ...vacio,
      facturas: [{ id: 'f7', numero: '#0007', cliente: '', concepto: '', monto: 10, fecha: '2026-12-01', vencimiento: '2026-12-31', estado: 'pendiente' }],
    });

    store.addFactura({ cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-02', vencimiento: '2026-12-31', estado: 'pendiente' });

    expect(store.facturas()[0].numero).toBe('#0008');
    await esperar();
    servidor.expectOne(`${api}/facturas`).flush({ ...store.facturas()[0], numero: '#0008' });
    await esperar();
  });
});
