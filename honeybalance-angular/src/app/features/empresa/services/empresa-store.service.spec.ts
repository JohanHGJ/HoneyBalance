import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { Cuenta, Tercero, TerceroGuardar } from '../models/empresa.models';
import { EmpresaConfigService } from './empresa-config.service';
import { EmpresaStoreService } from './empresa-store.service';

describe('EmpresaStoreService', () => {
  const api = `${environment.apiBase}/Empresa`;
  const cuenta: Cuenta = { id: 'c1', nombre: 'Caja', banco: '', saldo: 1000, tipo: 'efectivo', createdAt: '2026-01-01T00:00:00' };
  const vacio = { cuentas: [], ingresos: [], gastos: [], facturas: [] };
  const gasto = { fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 500, categoria: 'Otro' as const, cuentaId: 'c1' };
  const tercero: Tercero = {
    id: 't1', rol: 'proveedor', tipoPersona: 'juridica', tipoDocumento: '31', numeroDocumento: '800197268', digitoVerificacion: 4,
    nombre: 'Proveedor SAS', responsableIva: true, declaranteRenta: true, regimenSimple: false, autorretenedor: false,
    granContribuyente: false, municipio: '', correo: '', telefono: '', direccion: '', createdAt: '2026-12-01T00:00:00',
  };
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

  describe('varias empresas', () => {
    const rechazo = (mensaje: string) => [{ mensaje }, { status: 400, statusText: 'Bad Request' }] as const;

    async function abrirEmpresa(id: string): Promise<void> {
      store.cambiarEmpresa(id);
      await esperar();
      servidor.expectOne(`${api}?empresa=${id}`).flush({ ...vacio, empresaId: id });
      await esperar();
    }

    it('guarda la empresa y los terceros de la carga, y no se rompe si la API no los envía', async () => {
      await cargarCon({ ...vacio, empresaId: 'e1', terceros: [tercero] });
      expect(store.empresaId()).toBe('e1');
      expect(store.terceros()).toEqual([tercero]);

      await cargarCon(vacio);
      expect(store.empresaId()).toBeNull();
      expect(store.terceros()).toEqual([]);
    });

    it('al cambiar de empresa descarta lo que mostraba, no sube datos viejos del navegador y pide todo con ?empresa=', async () => {
      localStorage.setItem('honeybalance_empresa_config', JSON.stringify({ negocio: { nombre: 'Anterior a la API' } }));
      await cargarCon({ ...vacio, empresaId: 'e1', cuentas: [cuenta], terceros: [tercero] });

      store.cambiarEmpresa('e2');
      expect(store.cuentas()).toEqual([]);
      expect(store.terceros()).toEqual([]);
      await esperar();
      servidor.expectOne(`${api}?empresa=e2`).flush({ ...vacio, empresaId: 'e2' });
      await esperar();

      expect(store.empresaId()).toBe('e2');
      expect(localStorage.getItem('honeybalance_5_empresa_activa')).toBe('"e2"');

      store.addCuenta({ nombre: 'Caja B', banco: '', saldo: 0, tipo: 'efectivo' });
      await esperar();
      servidor.expectOne(`${api}/cuentas?empresa=e2`).flush({ ...cuenta, id: store.cuentas()[0].id });
      await esperar();

      const obligaciones = store.cargarObligaciones();
      servidor.expectOne(`${api}/obligaciones?empresa=e2`).flush([]);
      await obligaciones;
    });

    it('un cambio que seguía en cola al cambiar de empresa se guarda en la empresa donde se hizo y su respuesta no se mezcla', async () => {
      await cargarCon({ ...vacio, empresaId: 'e1', cuentas: [cuenta] });

      store.addGasto(gasto);
      store.cambiarEmpresa('e2');
      await esperar();
      servidor.expectOne(`${api}/gastos`).flush({ gasto: { id: 'g1', ...gasto }, cuentas: [{ ...cuenta, saldo: 500 }] });
      await esperar();
      expect(store.cuentas()).toEqual([]);

      servidor.expectOne(`${api}?empresa=e2`).flush({ ...vacio, empresaId: 'e2' });
      await esperar();
      expect(store.cuentas()).toEqual([]);
      expect(store.gastos()).toEqual([]);
    });

    it('recuerda la empresa elegida al volver a entrar', async () => {
      localStorage.setItem('honeybalance_5_empresa_activa', '"e2"');

      store.cargar();
      await esperar();
      servidor.expectOne(`${api}?empresa=e2`).flush({ ...vacio, empresaId: 'e2' });
      await esperar();

      expect(store.empresaId()).toBe('e2');
    });

    it('si la empresa elegida ya no existe vuelve a la predeterminada sin avisar de un error', async () => {
      localStorage.setItem('honeybalance_5_empresa_activa', '"borrada"');

      store.cargar();
      await esperar();
      servidor.expectOne(`${api}?empresa=borrada`).flush({ mensaje: 'Empresa no encontrada' }, { status: 404, statusText: 'Not Found' });
      await esperar();
      servidor.expectOne(api).flush({ ...vacio, empresaId: 'e1' });
      await esperar();

      expect(store.empresaId()).toBe('e1');
      expect(localStorage.getItem('honeybalance_5_empresa_activa')).toBeNull();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it('lista y crea empresas; el rechazo del servidor llega como mensaje', async () => {
      const primera = { id: 'e1', nombre: 'Primera', predeterminada: true };
      const lista = store.cargarEmpresas();
      servidor.expectOne(`${api}/empresas`).flush([primera]);
      await lista;
      expect(store.empresas()).toEqual([primera]);

      const creada = store.crearEmpresa('Segunda');
      const peticion = servidor.expectOne(`${api}/empresas`);
      expect(peticion.request.method).toBe('POST');
      expect(peticion.request.body).toEqual({ nombre: 'Segunda' });
      peticion.flush({ id: 'e2', nombre: 'Segunda', predeterminada: false });
      expect(await creada).toBeNull();
      expect(store.empresas().map(e => e.id)).toEqual(['e1', 'e2']);

      const sexta = store.crearEmpresa('Sexta');
      servidor.expectOne(`${api}/empresas`).flush(...rechazo('Límite de 5 empresas alcanzado'));
      expect(await sexta).toBe('Límite de 5 empresas alcanzado');
      expect(store.empresas().length).toBe(2);
    });

    it('al cambiar la predeterminada sigue trabajando sobre la empresa que estaba abierta', async () => {
      await cargarCon({ ...vacio, empresaId: 'e1' });

      const cambio = store.predeterminarEmpresa('e2');
      const peticion = servidor.expectOne(`${api}/empresas/e2/predeterminada`);
      expect(peticion.request.method).toBe('PUT');
      peticion.flush([{ id: 'e2', nombre: 'Segunda', predeterminada: true }, { id: 'e1', nombre: 'Primera', predeterminada: false }]);
      expect(await cambio).toBeNull();
      expect(store.empresas()[0]).toEqual({ id: 'e2', nombre: 'Segunda', predeterminada: true });
      expect(store.empresaId()).toBe('e1');

      store.addCuenta({ nombre: 'Caja', banco: '', saldo: 0, tipo: 'efectivo' });
      await esperar();
      servidor.expectOne(`${api}/cuentas?empresa=e1`).flush({ ...cuenta, id: store.cuentas()[0].id });
      await esperar();
    });

    it('eliminar la empresa abierta vuelve a la predeterminada; si el servidor no deja, devuelve su mensaje', async () => {
      await abrirEmpresa('e2');

      const negado = store.eliminarEmpresa('e1');
      servidor.expectOne(`${api}/empresas/e1`).flush(...rechazo('Elija otra empresa como predeterminada antes de eliminar esta'));
      expect(await negado).toBe('Elija otra empresa como predeterminada antes de eliminar esta');
      expect(store.empresaId()).toBe('e2');

      const borrado = store.eliminarEmpresa('e2');
      const peticion = servidor.expectOne(`${api}/empresas/e2`);
      expect(peticion.request.method).toBe('DELETE');
      peticion.flush(null, { status: 204, statusText: 'No Content' });
      expect(await borrado).toBeNull();
      await esperar();
      servidor.expectOne(api).flush({ ...vacio, empresaId: 'e1' });
      await esperar();

      expect(store.empresaId()).toBe('e1');
    });
  });

  describe('terceros', () => {
    const datos: TerceroGuardar = {
      rol: 'proveedor', tipoDocumento: '31', numeroDocumento: '800197268', nombre: 'Proveedor SAS',
      responsableIva: true, declaranteRenta: true, regimenSimple: false, autorretenedor: false, granContribuyente: false,
      municipio: '', correo: '', telefono: '', direccion: '',
    };

    it('un tercero queda como lo devuelve el servidor, con el dígito de verificación que calculó', async () => {
      await cargarCon(vacio);

      const creado = store.guardarTercero(datos);
      const alta = servidor.expectOne(`${api}/terceros`);
      expect(alta.request.method).toBe('POST');
      expect(alta.request.body).toEqual(jasmine.objectContaining({ tipoDocumento: '31', numeroDocumento: '800197268', municipio: null }));
      alta.flush(tercero);
      expect(await creado).toBeNull();
      expect(store.terceros()).toEqual([tercero]);

      const editado = store.guardarTercero({ ...datos, nombre: 'Renombrado' }, 't1');
      const cambio = servidor.expectOne(`${api}/terceros/t1`);
      expect(cambio.request.method).toBe('PUT');
      cambio.flush({ ...tercero, nombre: 'Renombrado' });
      expect(await editado).toBeNull();
      expect(store.terceros()).toEqual([{ ...tercero, nombre: 'Renombrado' }]);
    });

    it('si la API rechaza un tercero devuelve su mensaje y la lista no cambia', async () => {
      await cargarCon({ ...vacio, terceros: [tercero] });

      const regla = store.guardarTercero({ ...datos, numeroDocumento: '899999068' });
      servidor.expectOne(`${api}/terceros`).flush({ mensaje: 'Ya existe un tercero con ese documento' }, { status: 400, statusText: 'Bad Request' });
      expect(await regla).toBe('Ya existe un tercero con ese documento');

      const validacion = store.guardarTercero({ ...datos, nombre: '' });
      servidor.expectOne(`${api}/terceros`).flush({ errors: { Nombre: ['El nombre del tercero es obligatorio'] } }, { status: 400, statusText: 'Bad Request' });
      expect(await validacion).toBe('El nombre del tercero es obligatorio');

      const sinRed = store.guardarTercero(datos);
      servidor.expectOne(`${api}/terceros`).error(new ProgressEvent('error'));
      expect(await sinRed).toBe('No se pudo guardar el cambio.');

      expect(store.terceros()).toEqual([tercero]);
    });

    it('eliminar un tercero lo quita de la lista y de los registros que lo usaban', async () => {
      await cargarCon({ ...vacio, terceros: [tercero], gastos: [{ id: 'g1', ...gasto, terceroId: 't1' }] });

      const borrado = store.eliminarTercero('t1');
      const peticion = servidor.expectOne(`${api}/terceros/t1`);
      expect(peticion.request.method).toBe('DELETE');
      peticion.flush(null, { status: 204, statusText: 'No Content' });
      expect(await borrado).toBeNull();

      expect(store.terceros()).toEqual([]);
      expect(store.gastos()[0].terceroId).toBeUndefined();
      expect(store.gastos()[0].proveedor).toBe('P');
    });
  });

  describe('impuestos', () => {
    const conImpuestos = {
      ...gasto, monto: 1_000_000, terceroId: 't1', base: 1_000_000, claseIva: 'gravado' as const, tarifaIva: 19,
      conceptoRetencion: 'servicios', aplicaReteIva: true, tarifaReteIcaPorMil: 9.66,
    };
    const calculado = { iva: 190_000, reteFuente: 40_000, reteIva: 28_500, reteIca: 9_660, monto: 1_111_840 };

    it('un registro sin impuestos se envía como antes aunque el servidor lo haya devuelto con base y valores en cero', async () => {
      const guardado = { id: 'g1', ...gasto, base: 500, claseIva: 'no_aplica', tarifaIva: 0, iva: 0, aplicaReteIva: false, reteFuente: 0, reteIva: 0, reteIca: 0 };
      await cargarCon({ ...vacio, cuentas: [cuenta], gastos: [guardado] });

      store.updateGasto('g1', { monto: 600 });
      await esperar();
      const peticion = servidor.expectOne(`${api}/gastos/g1`);
      expect(peticion.request.body).toEqual({ id: 'g1', ...gasto, monto: 600 });
      peticion.flush({ gasto: { ...guardado, monto: 600, base: 600 }, cuentas: [{ ...cuenta, saldo: 400 }] });
      await esperar();
    });

    it('con base envía lo que eligió el usuario, nunca lo calculado, y muestra lo que devuelve el servidor', async () => {
      await cargarCon({ ...vacio, cuentas: [cuenta] });

      store.addGasto(conImpuestos);
      await esperar();
      const alta = servidor.expectOne(`${api}/gastos`);
      const id = store.gastos()[0].id;
      expect(alta.request.body).toEqual({ id, ...conImpuestos });
      alta.flush({ gasto: { id, ...conImpuestos, ...calculado }, cuentas: [{ ...cuenta, saldo: -1_110_840 }] });
      await esperar();

      expect(store.gastos()[0]).toEqual(jasmine.objectContaining(calculado));
      expect(store.cuentas()[0].saldo).toBe(-1_110_840);

      store.updateGasto(id, { concepto: 'Otro concepto' });
      await esperar();
      const cambio = servidor.expectOne(`${api}/gastos/${id}`);
      expect(cambio.request.body).toEqual({ id, ...conImpuestos, monto: 1_111_840, concepto: 'Otro concepto' });
      cambio.flush({ gasto: { id, ...conImpuestos, ...calculado, concepto: 'Otro concepto' }, cuentas: [{ ...cuenta, saldo: -1_110_840 }] });
      await esperar();
    });

    it('si el cálculo del servidor llega con otros cambios en cola, vuelve a leer los datos al terminar', async () => {
      await cargarCon({ ...vacio, cuentas: [cuenta] });

      store.addGasto(conImpuestos);
      store.addGasto(gasto);
      const [sinImpuestos, primero] = store.gastos();
      await esperar();
      servidor.expectOne(`${api}/gastos`).flush({ gasto: { ...primero, ...calculado }, cuentas: [cuenta] });
      await esperar();
      servidor.expectOne(`${api}/gastos`).flush({ gasto: sinImpuestos, cuentas: [cuenta] });
      await esperar();
      servidor.expectOne(api).flush({ ...vacio, cuentas: [cuenta], gastos: [sinImpuestos, { ...primero, ...calculado }] });
      await esperar();

      expect(store.gastos()[1].monto).toBe(1_111_840);
    });

    it('una factura sin vencimiento lo deja al servidor y conserva su aviso de plazo sin reenviarlo', async () => {
      await cargarCon(vacio);

      store.addFactura({ cliente: 'Cliente', concepto: 'Servicio', monto: 90, fecha: '2026-12-01', vencimiento: '', estado: 'pendiente' });
      await esperar();
      const alta = servidor.expectOne(`${api}/facturas`);
      expect(alta.request.body.vencimiento).toBeNull();
      const plazo = { vencimiento: '2027-01-30', diasPlazo: 60, excedePlazoLegal: true };
      alta.flush({ ...store.facturas()[0], ...plazo });
      await esperar();

      const factura = store.facturas()[0];
      expect(factura).toEqual(jasmine.objectContaining(plazo));

      store.updateFactura(factura.id, { concepto: 'Otro' });
      await esperar();
      const cambio = servidor.expectOne(`${api}/facturas/${factura.id}`);
      expect(cambio.request.body).toEqual({
        id: factura.id, numero: '#0001', cliente: 'Cliente', concepto: 'Otro', monto: 90,
        fecha: '2026-12-01', vencimiento: '2027-01-30', estado: 'pendiente',
      });
      cambio.flush({ ...factura, concepto: 'Otro' });
      await esperar();
    });

    it('lee del servidor los parámetros, el resumen del periodo y las obligaciones', async () => {
      const parametros = {
        fecha: '2026-12-01', parametros: { uvt: 52_374 },
        conceptos: [{ clave: 'servicios', nombre: 'Servicios generales', clase: 'servicios', baseUvt: 2, baseMinima: 104_748, tarifaDeclarante: 4, tarifaNoDeclarante: 6 }],
      };
      const lectura = store.cargarParametros('2026-12-01');
      servidor.expectOne(`${api}/parametros?fecha=2026-12-01`).flush(parametros);
      await lectura;
      expect(store.parametros()).toEqual(parametros);

      const retenciones = { reteFuente: 0, reteIva: 0, reteIca: 0, total: 0 };
      const resumen = {
        desde: '2026-12-01', hasta: '2026-12-31', ivaGenerado: 240_000, ivaDescontable: 190_000, saldoIva: 50_000,
        retencionesPracticadas: retenciones, retencionesAFavor: retenciones,
      };
      const periodo = store.cargarImpuestos('2026-12-01', '2026-12-31');
      servidor.expectOne(`${api}/impuestos?desde=2026-12-01&hasta=2026-12-31`).flush(resumen);
      expect(await periodo).toBeNull();
      expect(store.impuestos()).toEqual(resumen);

      const invertido = store.cargarImpuestos('2026-12-31', '2026-12-01');
      servidor.expectOne(`${api}/impuestos?desde=2026-12-31&hasta=2026-12-01`)
        .flush({ mensaje: 'La fecha inicial no puede ser posterior a la final' }, { status: 400, statusText: 'Bad Request' });
      expect(await invertido).toBe('La fecha inicial no puede ser posterior a la final');
      expect(store.impuestos()).toEqual(resumen);

      const mesActual = store.cargarImpuestos();
      servidor.expectOne(`${api}/impuestos`).flush(resumen);
      await mesActual;

      const obligacion = { clave: 'iva', nombre: 'Declaración de IVA', periodicidad: 'cuatrimestral', aplica: true, motivo: 'La empresa es responsable de IVA' };
      const lista = store.cargarObligaciones();
      servidor.expectOne(`${api}/obligaciones`).flush([obligacion]);
      await lista;
      expect(store.obligaciones()).toEqual([obligacion]);
    });

    it('si la API todavía no tiene parámetros ni obligaciones, quedan vacíos sin avisos de error', async () => {
      const lectura = store.cargarParametros();
      servidor.expectOne(`${api}/parametros`).flush(null, { status: 404, statusText: 'Not Found' });
      await lectura;
      const lista = store.cargarObligaciones();
      servidor.expectOne(`${api}/obligaciones`).flush(null, { status: 404, statusText: 'Not Found' });
      await lista;

      expect(store.parametros()).toBeNull();
      expect(store.obligaciones()).toEqual([]);
      expect(toast.error).not.toHaveBeenCalled();
    });
  });
});
