import { Injectable, WritableSignal, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, firstValueFrom, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { ConfiguracionEmpresa, EmpresaConfigService, mensajeDeError } from './empresa-config.service';
import {
  Cuenta, Ingreso, Gasto, CategoriaGasto, CATEGORIAS_GASTO, COLORES_CATEGORIA, Factura, FacturaEstado,
  DatosTributarios, EmpresaResumen, Obligacion, ParametrosTributarios, ResumenImpuestos, Tercero, TerceroGuardar,
} from '../models/empresa.models';
import { usaImpuestos } from '../utils/impuestos';

const KEY_CUENTAS   = 'empresa_cuentas';
const KEY_INGRESOS  = 'empresa_ingresos';
const KEY_GASTOS    = 'empresa_gastos';
const KEY_FACTURAS  = 'empresa_facturas';
const KEY_RESPALDO  = 'empresa_respaldo_local';

const SIN_GUARDAR = 'No se pudo guardar el cambio.';
/** Los calcula el servidor: nunca se envían. */
const CALCULADOS = ['iva', 'reteFuente', 'reteIva', 'reteIca', 'diasPlazo', 'excedePlazoLegal'];
const TRIBUTARIOS = ['base', 'claseIva', 'tarifaIva', 'conceptoRetencion', 'aplicaReteIva', 'tarifaReteIcaPorMil'];

interface DatosEmpresa {
  empresaId?: string | null;
  configuracion?: ConfiguracionEmpresa | null;
  cuentas: Cuenta[];
  terceros?: Tercero[];
  ingresos: Ingreso[];
  gastos: Gasto[];
  facturas: Factura[];
}

type OpcionesPeticion = { params: Record<string, string> };

interface ResultadoEmpresa {
  ingreso?: Ingreso;
  gasto?: Gasto;
  factura?: Factura;
  cuentas?: Cuenta[];
}

function uuid(): string {
  return crypto.randomUUID();
}

function mesActual(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function enMesActual(fecha: string): boolean {
  return fecha.startsWith(mesActual());
}

/** La API omite cuentaId cuando el movimiento no tiene cuenta; las pantallas esperan una cadena. */
function conCuenta<T extends { cuentaId: string }>(item: T): T {
  return { ...item, cuentaId: item.cuentaId ?? '' };
}

/** La API no acepta cadenas vacías en fechas ni identificadores: se envían como null. */
function cuerpo(item: object, sin: string[] = []): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(item)
      .filter(([k, v]) => v !== undefined && !sin.includes(k))
      .map(([k, v]) => [k, v === '' ? null : v]),
  );
}

/** El servidor solo calcula impuestos si recibe `base`; sin IVA ni retenciones se envía el monto, como antes. */
function calculaImpuestos(m: DatosTributarios): boolean {
  return m.base != null && usaImpuestos(m);
}

function cuerpoMovimiento(m: DatosTributarios): Record<string, unknown> {
  return cuerpo(m, calculaImpuestos(m) ? CALCULADOS : [...CALCULADOS, ...TRIBUTARIOS]);
}

function estaVacio(d: DatosEmpresa): boolean {
  return !d.configuracion && !d.cuentas.length && !d.ingresos.length && !d.gastos.length && !d.facturas.length;
}

/**
 * Adapta lo que guardaba el navegador a lo que valida la API. Los registros sin monto o sin fecha
 * no se suben; quedan en la copia de respaldo.
 */
function paraImportar(d: DatosEmpresa): object {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
  const id = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v : null);
  const fecha = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
  const monto = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;
  const opcion = <T extends string>(v: T, validas: readonly T[], porDefecto: T) => (validas.includes(v) ? v : porDefecto);
  const n = d.configuracion?.negocio;

  return {
    configuracion: d.configuracion && n
      ? {
          negocio: {
            nombre: texto(n.nombre, 150), tipo: texto(n.tipo, 50), rfc: texto(n.rfc, 30),
            pais: texto(n.pais, 60), ciudad: texto(n.ciudad, 80), tel: texto(n.tel, 30),
            web: texto(n.web, 200), correo: texto(n.correo, 150), desc: texto(n.desc, 500),
          },
          moneda: d.configuracion.moneda,
        }
      : null,
    cuentas: d.cuentas
      .filter(c => texto(c.nombre, 100))
      .map(c => ({
        id: id(c.id), nombre: texto(c.nombre, 100), banco: texto(c.banco, 100), saldo: monto(c.saldo),
        tipo: opcion(c.tipo, ['corriente', 'ahorro', 'efectivo', 'otro'], 'otro'),
        createdAt: Number.isNaN(Date.parse(c.createdAt)) ? null : c.createdAt,
      })),
    ingresos: d.ingresos
      .filter(i => monto(i.monto) > 0 && fecha(i.fecha))
      .map(i => ({
        id: id(i.id), fecha: fecha(i.fecha), cliente: texto(i.cliente, 150), concepto: texto(i.concepto, 300),
        monto: monto(i.monto), estado: opcion(i.estado, ['cobrado', 'pendiente', 'cancelado'], 'pendiente'),
        cuentaId: id(i.cuentaId),
      })),
    gastos: d.gastos
      .filter(g => monto(g.monto) > 0 && fecha(g.fecha))
      .map(g => ({
        id: id(g.id), fecha: fecha(g.fecha), proveedor: texto(g.proveedor, 150), concepto: texto(g.concepto, 300),
        monto: monto(g.monto), categoria: opcion(g.categoria, CATEGORIAS_GASTO, 'Otro'), cuentaId: id(g.cuentaId),
      })),
    facturas: d.facturas
      .filter(f => monto(f.monto) > 0 && fecha(f.fecha) && fecha(f.vencimiento))
      .map(f => ({
        id: id(f.id), numero: texto(f.numero, 12), cliente: texto(f.cliente, 150), concepto: texto(f.concepto, 300),
        monto: monto(f.monto), fecha: fecha(f.fecha), vencimiento: fecha(f.vencimiento),
        estado: opcion(f.estado, ['pendiente', 'pagada', 'vencida'], 'pendiente'), ingresoId: id(f.ingresoId),
      })),
  };
}

/**
 * Datos del módulo Empresa. Cada cambio se muestra de inmediato y se envía a la API en orden;
 * si la API lo rechaza se avisa y se vuelve a lo que tiene guardado el servidor.
 */
@Injectable({ providedIn: 'root' })
export class EmpresaStoreService {
  private storage = inject(UserStorageService);
  private http = inject(HttpClient);
  private toast = inject(ToastService);
  private config = inject(EmpresaConfigService);
  private readonly api = `${environment.apiBase}/Empresa`;

  private cola: Promise<void> = Promise.resolve();
  private pendientes = 0;
  /** Se descartó una respuesta con impuestos calculados: hay que releer al vaciarse la cola. */
  private calculoPendiente = false;
  private readonly empresaCargada = signal<string | null>(null);
  /** Aumenta al cambiar de empresa, para reconocer las peticiones que quedaron de la anterior. */
  private cambiosDeEmpresa = 0;

  readonly cuentas  = signal<Cuenta[]>([]);
  readonly ingresos = signal<Ingreso[]>([]);
  readonly gastos   = signal<Gasto[]>([]);
  readonly facturas = signal<Factura[]>([]);

  readonly empresas = signal<EmpresaResumen[]>([]);
  readonly terceros = signal<Tercero[]>([]);
  readonly parametros = signal<ParametrosTributarios | null>(null);
  readonly impuestos = signal<ResumenImpuestos | null>(null);
  readonly obligaciones = signal<Obligacion[]>([]);

  /** Empresa cuyos datos se muestran: la elegida o, sin elección, la predeterminada que devolvió la API. */
  readonly empresaId = computed(() => this.config.empresaElegida() ?? this.empresaCargada());

  // Computed
  readonly totalDisponible = computed(() =>
    this.cuentas().reduce((sum, c) => sum + c.saldo, 0),
  );

  readonly totalIngresosEsteMes = computed(() =>
    this.ingresos()
      .filter(i => enMesActual(i.fecha) && i.estado === 'cobrado')
      .reduce((sum, i) => sum + i.monto, 0),
  );

  readonly totalGastosEsteMes = computed(() =>
    this.gastos()
      .filter(g => enMesActual(g.fecha))
      .reduce((sum, g) => sum + g.monto, 0),
  );

  readonly utilidadEsteMes = computed(() =>
    this.totalIngresosEsteMes() - this.totalGastosEsteMes(),
  );

  readonly gastosCategoriasEsteMes = computed(() => {
    const gastosDelMes = this.gastos().filter(g => enMesActual(g.fecha));
    const total = gastosDelMes.reduce((sum, g) => sum + g.monto, 0);
    if (total === 0) return [];

    const mapa: Partial<Record<CategoriaGasto, number>> = {};
    for (const g of gastosDelMes) {
      mapa[g.categoria] = (mapa[g.categoria] ?? 0) + g.monto;
    }

    return Object.entries(mapa).map(([cat, monto]) => ({
      name:   cat as CategoriaGasto,
      amount: monto!,
      value:  Math.round((monto! / total) * 100),
      color:  COLORES_CATEGORIA[cat as CategoriaGasto] ?? '#6B7280',
    }));
  });

  readonly transaccionesRecientes = computed(() => {
    const ing = this.ingresos().map(i => ({ ...i, tipo: 'ingreso' as const }));
    const gas = this.gastos().map(g => ({ ...g, tipo: 'gasto' as const }));
    return [...ing, ...gas]
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 8);
  });

  readonly monthlyChartData = computed(() => {
    const meses: { mes: string; key: string }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('es-CO', { month: 'short' });
      meses.push({ mes: label, key });
    }
    return meses.map(({ mes, key }) => ({
      mes,
      ingresos: this.ingresos()
        .filter(i => i.fecha.startsWith(key) && i.estado === 'cobrado')
        .reduce((s, i) => s + i.monto, 0),
      gastos: this.gastos()
        .filter(g => g.fecha.startsWith(key))
        .reduce((s, g) => s + g.monto, 0),
    }));
  });

  /** Muestra la última copia del usuario actual en este navegador y la reemplaza por los datos del servidor. */
  cargar(): void {
    this.cuentas.set(this.storage.getItem<Cuenta[]>(KEY_CUENTAS) ?? []);
    this.ingresos.set(this.storage.getItem<Ingreso[]>(KEY_INGRESOS) ?? []);
    this.gastos.set(this.storage.getItem<Gasto[]>(KEY_GASTOS) ?? []);
    this.facturas.set(this.storage.getItem<Factura[]>(KEY_FACTURAS) ?? []);
    this.terceros.set([]);
    this.config.cargarCopiaLocal();

    this.pendientes++;
    this.cola = this.cola.then(async () => {
      this.pendientes--;
      if (!(await this.sincronizar())) {
        this.toast.error('No se pudieron cargar los datos de la empresa. Se muestra la última copia de este navegador.');
      }
    });
  }

  /**
   * Trae los datos del servidor. Si el servidor no tiene nada y el navegador sí (datos anteriores
   * a la API), los sube una única vez.
   */
  private async sincronizar(): Promise<boolean> {
    try {
      let datos = await firstValueFrom(this.http.get<DatosEmpresa>(this.api, this.opciones()));
      const locales: DatosEmpresa = {
        configuracion: this.config.configuracionAnterior(),
        cuentas: this.cuentas(), ingresos: this.ingresos(), gastos: this.gastos(), facturas: this.facturas(),
      };
      // Lo que guardaba el navegador antes de la API pertenece a la empresa predeterminada.
      if (!this.config.empresaElegida() && estaVacio(datos) && !estaVacio(locales)) {
        if (!this.storage.getItem(KEY_RESPALDO)) this.storage.setItem(KEY_RESPALDO, locales);
        try {
          datos = await firstValueFrom(this.http.post<DatosEmpresa>(`${this.api}/importar`, paraImportar(locales)));
        } catch {
          this.toast.warning('No se pudieron subir los datos de empresa guardados en este navegador. Se conservó una copia local.');
        }
      }
      this.aplicar(datos);
      return true;
    } catch (error) {
      // La empresa elegida se eliminó desde otro dispositivo: se vuelve a la predeterminada.
      if ((error as HttpErrorResponse)?.status === 404 && this.config.empresaElegida()) {
        this.config.elegirEmpresa(null);
        this.config.descartarCopia();
        return this.sincronizar();
      }
      return false;
    }
  }

  private opciones(params: Record<string, string | undefined> = {}): OpcionesPeticion {
    const todos = { empresa: this.config.empresaElegida() ?? undefined, ...params };
    return { params: Object.fromEntries(Object.entries(todos).filter((p): p is [string, string] => !!p[1])) };
  }

  private aplicar(d: DatosEmpresa): void {
    this.cuentas.set(d.cuentas);
    this.ingresos.set(d.ingresos.map(conCuenta));
    this.gastos.set(d.gastos.map(conCuenta));
    this.facturas.set(d.facturas);
    this.terceros.set(d.terceros ?? []);
    this.empresaCargada.set(d.empresaId ?? null);
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    this.storage.setItem(KEY_GASTOS, this.gastos());
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    if (d.configuracion) this.config.aplicar(d.configuracion);
  }

  /** Las peticiones salen de una en una y en el orden en que el usuario hizo los cambios. */
  private enviar(peticion: (opciones: OpcionesPeticion) => Observable<unknown>, calculado = false): void {
    // La empresa se fija al hacer el cambio, no al enviarlo: puede cambiar mientras espera en la cola.
    const opciones = this.opciones();
    const empresa = this.cambiosDeEmpresa;
    this.pendientes++;
    this.cola = this.cola.then(async () => {
      try {
        const resultado = await firstValueFrom(peticion(opciones));
        this.pendientes--;
        if (empresa !== this.cambiosDeEmpresa) return;
        // Con cambios todavía en cola la respuesta ya es vieja: solo se aplica la de la última petición.
        if (this.pendientes > 0) {
          this.calculoPendiente ||= calculado;
          return;
        }
        this.conciliar((resultado ?? {}) as ResultadoEmpresa);
        if (this.calculoPendiente) await this.sincronizar();
      } catch (error) {
        this.pendientes--;
        this.toast.error(mensajeDeError(error) ?? SIN_GUARDAR);
        if (empresa === this.cambiosDeEmpresa) await this.sincronizar();
      } finally {
        if (this.pendientes === 0) this.calculoPendiente = false;
      }
    });
  }

  private conciliar(r: ResultadoEmpresa): void {
    if (r.ingreso) this.reemplazar(this.ingresos, conCuenta(r.ingreso), KEY_INGRESOS);
    if (r.gasto) this.reemplazar(this.gastos, conCuenta(r.gasto), KEY_GASTOS);
    if (r.factura) this.reemplazar(this.facturas, r.factura, KEY_FACTURAS);
    if (r.cuentas) {
      this.cuentas.set(r.cuentas);
      this.storage.setItem(KEY_CUENTAS, r.cuentas);
    }
  }

  private reemplazar<T extends { id: string }>(lista: WritableSignal<T[]>, item: T, key: string): void {
    lista.update(l => l.map(x => x.id === item.id ? item : x));
    this.storage.setItem(key, lista());
  }

  private ajustarSaldo(cuentaId: string | undefined, diferencia: number): void {
    if (!cuentaId) return;
    this.cuentas.update(list => list.map(c => c.id === cuentaId ? { ...c, saldo: c.saldo + diferencia } : c));
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
  }

  // Cuentas
  addCuenta(data: Omit<Cuenta, 'id' | 'createdAt'>): void {
    const nueva: Cuenta = { ...data, id: uuid(), createdAt: new Date().toISOString() };
    this.cuentas.update(list => [...list, nueva]);
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
    this.enviar(o => this.http.post(`${this.api}/cuentas`, cuerpo(nueva), o));
  }

  updateCuenta(id: string, data: Partial<Omit<Cuenta, 'id' | 'createdAt'>>): void {
    this.cuentas.update(list => list.map(c => c.id === id ? { ...c, ...data } : c));
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
    const actual = this.cuentas().find(c => c.id === id);
    if (actual) this.enviar(o => this.http.put(`${this.api}/cuentas/${id}`, cuerpo(actual), o));
  }

  deleteCuenta(id: string): void {
    this.cuentas.update(list => list.filter(c => c.id !== id));
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
    // El servidor deja sin cuenta los movimientos de la cuenta borrada.
    this.ingresos.update(list => list.map(i => i.cuentaId === id ? { ...i, cuentaId: '' } : i));
    this.gastos.update(list => list.map(g => g.cuentaId === id ? { ...g, cuentaId: '' } : g));
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    this.storage.setItem(KEY_GASTOS, this.gastos());
    this.enviar(o => this.http.delete(`${this.api}/cuentas/${id}`, o));
  }

  // Ingresos
  addIngreso(data: Omit<Ingreso, 'id'>): void {
    const nuevo: Ingreso = { ...data, id: uuid() };
    this.ingresos.update(list => [nuevo, ...list]);
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    if (data.estado === 'cobrado') this.ajustarSaldo(data.cuentaId, data.monto);
    this.enviar(o => this.http.post(`${this.api}/ingresos`, cuerpoMovimiento(nuevo), o), calculaImpuestos(nuevo));
  }

  updateIngreso(id: string, data: Partial<Omit<Ingreso, 'id'>>): void {
    const old = this.ingresos().find(i => i.id === id);
    if (!old) return;
    const actual: Ingreso = { ...old, ...data };
    this.ingresos.update(list => list.map(i => i.id === id ? actual : i));
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    if (old.estado === 'cobrado') this.ajustarSaldo(old.cuentaId, -old.monto);
    if (actual.estado === 'cobrado') this.ajustarSaldo(actual.cuentaId, actual.monto);
    this.enviar(o => this.http.put(`${this.api}/ingresos/${id}`, cuerpoMovimiento(actual), o), calculaImpuestos(actual));
  }

  deleteIngreso(id: string): void {
    const ingreso = this.ingresos().find(i => i.id === id);
    if (!ingreso) return;
    this.ingresos.update(list => list.filter(i => i.id !== id));
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    if (ingreso.estado === 'cobrado') this.ajustarSaldo(ingreso.cuentaId, -ingreso.monto);
    this.enviar(o => this.http.delete(`${this.api}/ingresos/${id}`, o));
  }

  // Facturas
  readonly totalFacturado = computed(() =>
    this.facturas().reduce((s, f) => s + f.monto, 0),
  );

  readonly facturasPagadas = computed(() =>
    this.facturas().filter(f => f.estado === 'pagada'),
  );

  readonly facturasPendientes = computed(() =>
    this.facturas().filter(f => f.estado === 'pendiente'),
  );

  readonly facturasVencidas = computed(() =>
    this.facturas().filter(f => f.estado === 'vencida'),
  );

  addFactura(data: Omit<Factura, 'id' | 'numero'>): void {
    // Mismo criterio que el servidor: siguiente al mayor, para no repetir números tras borrar.
    const n = Math.max(0, ...this.facturas().map(f => Number(f.numero.replace(/\D/g, '')) || 0)) + 1;
    const numero = `#${String(n).padStart(4, '0')}`;
    const nueva: Factura = { ...data, id: uuid(), numero };
    this.facturas.update(list => [nueva, ...list]);
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    this.enviar(
      o => this.http.post<Factura>(`${this.api}/facturas`, cuerpoMovimiento(nueva), o).pipe(map(factura => ({ factura }))),
      calculaImpuestos(nueva),
    );
  }

  updateFactura(id: string, data: Partial<Omit<Factura, 'id' | 'numero'>>): void {
    this.facturas.update(list => list.map(f => f.id === id ? { ...f, ...data } : f));
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    const actual = this.facturas().find(f => f.id === id);
    if (!actual) return;
    this.enviar(
      o => this.http.put<Factura>(`${this.api}/facturas/${id}`, cuerpoMovimiento(actual), o).pipe(map(factura => ({ factura }))),
      calculaImpuestos(actual),
    );
  }

  deleteFactura(id: string): void {
    this.facturas.update(list => list.filter(f => f.id !== id));
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    this.enviar(o => this.http.delete(`${this.api}/facturas/${id}`, o));
  }

  marcarFacturaPagada(facturaId: string, cuentaId: string): void {
    const factura = this.facturas().find(f => f.id === facturaId);
    if (!factura || factura.estado === 'pagada') return;
    const ingresoId = uuid();
    const nuevoIngreso: Ingreso = {
      id: ingresoId,
      fecha: new Date().toISOString().split('T')[0],
      cliente: factura.cliente,
      concepto: `Factura ${factura.numero} – ${factura.concepto}`,
      monto: factura.monto,
      estado: 'cobrado',
      cuentaId,
      terceroId: factura.terceroId, base: factura.base, claseIva: factura.claseIva, tarifaIva: factura.tarifaIva,
      conceptoRetencion: factura.conceptoRetencion, aplicaReteIva: factura.aplicaReteIva,
      tarifaReteIcaPorMil: factura.tarifaReteIcaPorMil,
      iva: factura.iva, reteFuente: factura.reteFuente, reteIva: factura.reteIva, reteIca: factura.reteIca,
    };
    this.ingresos.update(list => [nuevoIngreso, ...list]);
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    this.facturas.update(list =>
      list.map(f => f.id === facturaId ? { ...f, estado: 'pagada' as FacturaEstado, ingresoId } : f),
    );
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    this.ajustarSaldo(cuentaId, factura.monto);
    this.enviar(o => this.http.post(`${this.api}/facturas/${facturaId}/pagar`, { cuentaId: cuentaId || null, ingresoId }, o), calculaImpuestos(factura));
  }

  // Gastos
  addGasto(data: Omit<Gasto, 'id'>): void {
    const nuevo: Gasto = { ...data, id: uuid() };
    this.gastos.update(list => [nuevo, ...list]);
    this.storage.setItem(KEY_GASTOS, this.gastos());
    this.ajustarSaldo(data.cuentaId, -data.monto);
    this.enviar(o => this.http.post(`${this.api}/gastos`, cuerpoMovimiento(nuevo), o), calculaImpuestos(nuevo));
  }

  updateGasto(id: string, data: Partial<Omit<Gasto, 'id'>>): void {
    const old = this.gastos().find(g => g.id === id);
    if (!old) return;
    const actual: Gasto = { ...old, ...data };
    this.gastos.update(list => list.map(g => g.id === id ? actual : g));
    this.storage.setItem(KEY_GASTOS, this.gastos());
    this.ajustarSaldo(old.cuentaId, old.monto);
    this.ajustarSaldo(actual.cuentaId, -actual.monto);
    this.enviar(o => this.http.put(`${this.api}/gastos/${id}`, cuerpoMovimiento(actual), o), calculaImpuestos(actual));
  }

  deleteGasto(id: string): void {
    const gasto = this.gastos().find(g => g.id === id);
    if (!gasto) return;
    this.gastos.update(list => list.filter(g => g.id !== id));
    this.storage.setItem(KEY_GASTOS, this.gastos());
    this.ajustarSaldo(gasto.cuentaId, gasto.monto);
    this.enviar(o => this.http.delete(`${this.api}/gastos/${id}`, o));
  }

  // Empresas
  /** Deja de mostrar la empresa actual y carga la indicada; `null` vuelve a la predeterminada. */
  cambiarEmpresa(id: string | null): void {
    this.cambiosDeEmpresa++;
    this.config.elegirEmpresa(id);
    this.config.descartarCopia();
    this.empresaCargada.set(null);
    for (const key of [KEY_CUENTAS, KEY_INGRESOS, KEY_GASTOS, KEY_FACTURAS]) this.storage.removeItem(key);
    this.impuestos.set(null);
    this.obligaciones.set([]);
    this.cargar();
  }

  async cargarEmpresas(): Promise<void> {
    try {
      this.empresas.set(await firstValueFrom(this.http.get<EmpresaResumen[]>(`${this.api}/empresas`)));
    } catch {
      this.empresas.set([]);
    }
  }

  /** Como las demás operaciones directas: devuelve el mensaje del error, o `null` si salió bien. */
  crearEmpresa(nombre: string): Promise<string | null> {
    return this.intentar(async () => {
      const creada = await firstValueFrom(this.http.post<EmpresaResumen>(`${this.api}/empresas`, { nombre }));
      this.empresas.update(lista => [...lista, creada]);
    });
  }

  predeterminarEmpresa(id: string): Promise<string | null> {
    return this.intentar(async () => {
      const abierta = this.empresaId();
      this.empresas.set(await firstValueFrom(this.http.put<EmpresaResumen[]>(`${this.api}/empresas/${id}/predeterminada`, null)));
      // Sin esto las peticiones sin `?empresa=` pasarían a la nueva predeterminada con la otra en pantalla.
      if (abierta) this.config.elegirEmpresa(abierta);
    });
  }

  eliminarEmpresa(id: string): Promise<string | null> {
    return this.intentar(async () => {
      await firstValueFrom(this.http.delete(`${this.api}/empresas/${id}`));
      this.empresas.update(lista => lista.filter(e => e.id !== id));
      if (this.empresaId() === id) this.cambiarEmpresa(null);
    });
  }

  // Terceros
  guardarTercero(datos: TerceroGuardar, id?: string): Promise<string | null> {
    return this.intentar(async () => {
      const guardado = await firstValueFrom(id
        ? this.http.put<Tercero>(`${this.api}/terceros/${id}`, cuerpo(datos), this.opciones())
        : this.http.post<Tercero>(`${this.api}/terceros`, cuerpo(datos), this.opciones()));
      this.terceros.update(lista => id ? lista.map(t => t.id === id ? guardado : t) : [...lista, guardado]);
    });
  }

  eliminarTercero(id: string): Promise<string | null> {
    return this.intentar(async () => {
      await firstValueFrom(this.http.delete(`${this.api}/terceros/${id}`, this.opciones()));
      this.terceros.update(lista => lista.filter(t => t.id !== id));
      // El servidor conserva el nombre en los registros del tercero y les quita el vínculo.
      const sinTercero = <T extends DatosTributarios>(m: T): T => m.terceroId === id ? { ...m, terceroId: undefined } : m;
      this.ingresos.update(lista => lista.map(sinTercero));
      this.gastos.update(lista => lista.map(sinTercero));
      this.facturas.update(lista => lista.map(sinTercero));
    });
  }

  // Impuestos
  /** UVT y conceptos de retención vigentes en la fecha; sin fecha, los de hoy. */
  async cargarParametros(fecha?: string): Promise<void> {
    try {
      this.parametros.set(await firstValueFrom(
        this.http.get<ParametrosTributarios>(`${this.api}/parametros`, { params: fecha ? { fecha } : {} })));
    } catch {
      this.parametros.set(null);
    }
  }

  /** Sin fechas el servidor resume el mes en curso. */
  cargarImpuestos(desde?: string, hasta?: string): Promise<string | null> {
    return this.intentar(async () => {
      const resumen = await firstValueFrom(
        this.http.get<ResumenImpuestos>(`${this.api}/impuestos`, this.opciones({ desde, hasta })));
      this.impuestos.set(resumen?.retencionesPracticadas ? resumen : null);
    }, 'No se pudo consultar el resumen de impuestos.');
  }

  async cargarObligaciones(): Promise<void> {
    try {
      this.obligaciones.set(await firstValueFrom(this.http.get<Obligacion[]>(`${this.api}/obligaciones`, this.opciones())) ?? []);
    } catch {
      this.obligaciones.set([]);
    }
  }

  private async intentar(operacion: () => Promise<void>, porDefecto = SIN_GUARDAR): Promise<string | null> {
    try {
      await operacion();
      return null;
    } catch (error) {
      return mensajeDeError(error) ?? porDefecto;
    }
  }
}
