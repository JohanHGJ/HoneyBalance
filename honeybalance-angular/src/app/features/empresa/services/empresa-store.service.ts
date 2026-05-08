import { Injectable, inject, signal, computed } from '@angular/core';
import { UserStorageService } from '../../../core/services/user-storage.service';
import {
  Cuenta, Ingreso, Gasto, CategoriaGasto, COLORES_CATEGORIA, Factura, FacturaEstado,
} from '../models/empresa.models';

const KEY_CUENTAS   = 'empresa_cuentas';
const KEY_INGRESOS  = 'empresa_ingresos';
const KEY_GASTOS    = 'empresa_gastos';
const KEY_FACTURAS  = 'empresa_facturas';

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

@Injectable({ providedIn: 'root' })
export class EmpresaStoreService {
  private storage = inject(UserStorageService);

  readonly cuentas  = signal<Cuenta[]>(this.storage.getItem<Cuenta[]>(KEY_CUENTAS)     ?? []);
  readonly ingresos = signal<Ingreso[]>(this.storage.getItem<Ingreso[]>(KEY_INGRESOS)   ?? []);
  readonly gastos   = signal<Gasto[]>(this.storage.getItem<Gasto[]>(KEY_GASTOS)         ?? []);
  readonly facturas = signal<Factura[]>(this.storage.getItem<Factura[]>(KEY_FACTURAS)   ?? []);

  // ── Computed ──────────────────────────────────────────────────────────────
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
      const label = d.toLocaleDateString('es-MX', { month: 'short' });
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

  // ── Cuentas ───────────────────────────────────────────────────────────────
  addCuenta(data: Omit<Cuenta, 'id' | 'createdAt'>): void {
    const nueva: Cuenta = { ...data, id: uuid(), createdAt: new Date().toISOString() };
    this.cuentas.update(list => [...list, nueva]);
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
  }

  updateCuenta(id: string, data: Partial<Omit<Cuenta, 'id' | 'createdAt'>>): void {
    this.cuentas.update(list => list.map(c => c.id === id ? { ...c, ...data } : c));
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
  }

  deleteCuenta(id: string): void {
    this.cuentas.update(list => list.filter(c => c.id !== id));
    this.storage.setItem(KEY_CUENTAS, this.cuentas());
  }

  // ── Ingresos ──────────────────────────────────────────────────────────────
  addIngreso(data: Omit<Ingreso, 'id'>): void {
    const nuevo: Ingreso = { ...data, id: uuid() };
    this.ingresos.update(list => [nuevo, ...list]);
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    if (data.estado === 'cobrado' && data.cuentaId) {
      this.updateCuenta(data.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === data.cuentaId)?.saldo ?? 0) + data.monto,
      });
    }
  }

  updateIngreso(id: string, data: Partial<Omit<Ingreso, 'id'>>): void {
    const old = this.ingresos().find(i => i.id === id);
    this.ingresos.update(list => list.map(i => i.id === id ? { ...i, ...data } : i));
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    // Reverse old account effect
    if (old?.estado === 'cobrado' && old.cuentaId) {
      this.updateCuenta(old.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === old.cuentaId)?.saldo ?? 0) - old.monto,
      });
    }
    // Apply new account effect
    const merged = { ...(old ?? {}), ...data } as Ingreso;
    if (merged.estado === 'cobrado' && merged.cuentaId) {
      this.updateCuenta(merged.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === merged.cuentaId)?.saldo ?? 0) + merged.monto,
      });
    }
  }

  deleteIngreso(id: string): void {
    const ingreso = this.ingresos().find(i => i.id === id);
    this.ingresos.update(list => list.filter(i => i.id !== id));
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    if (ingreso?.estado === 'cobrado' && ingreso.cuentaId) {
      this.updateCuenta(ingreso.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === ingreso.cuentaId)?.saldo ?? 0) - ingreso.monto,
      });
    }
  }

  // ── Facturas ──────────────────────────────────────────────────────────────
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
    const n = this.facturas().length + 1;
    const numero = `#${String(n).padStart(4, '0')}`;
    const nueva: Factura = { ...data, id: uuid(), numero };
    this.facturas.update(list => [nueva, ...list]);
    this.storage.setItem(KEY_FACTURAS, this.facturas());
  }

  updateFactura(id: string, data: Partial<Omit<Factura, 'id' | 'numero'>>): void {
    this.facturas.update(list => list.map(f => f.id === id ? { ...f, ...data } : f));
    this.storage.setItem(KEY_FACTURAS, this.facturas());
  }

  deleteFactura(id: string): void {
    this.facturas.update(list => list.filter(f => f.id !== id));
    this.storage.setItem(KEY_FACTURAS, this.facturas());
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
    };
    this.ingresos.update(list => [nuevoIngreso, ...list]);
    this.storage.setItem(KEY_INGRESOS, this.ingresos());
    this.facturas.update(list =>
      list.map(f => f.id === facturaId ? { ...f, estado: 'pagada' as FacturaEstado, ingresoId } : f),
    );
    this.storage.setItem(KEY_FACTURAS, this.facturas());
    if (cuentaId) {
      const cuenta = this.cuentas().find(c => c.id === cuentaId);
      if (cuenta) this.updateCuenta(cuentaId, { saldo: cuenta.saldo + factura.monto });
    }
  }

  // ── Gastos ────────────────────────────────────────────────────────────────
  addGasto(data: Omit<Gasto, 'id'>): void {
    const nuevo: Gasto = { ...data, id: uuid() };
    this.gastos.update(list => [nuevo, ...list]);
    this.storage.setItem(KEY_GASTOS, this.gastos());
    if (data.cuentaId) {
      this.updateCuenta(data.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === data.cuentaId)?.saldo ?? 0) - data.monto,
      });
    }
  }

  updateGasto(id: string, data: Partial<Omit<Gasto, 'id'>>): void {
    const old = this.gastos().find(g => g.id === id);
    this.gastos.update(list => list.map(g => g.id === id ? { ...g, ...data } : g));
    this.storage.setItem(KEY_GASTOS, this.gastos());
    // Reverse old account effect
    if (old?.cuentaId) {
      this.updateCuenta(old.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === old.cuentaId)?.saldo ?? 0) + old.monto,
      });
    }
    // Apply new account effect
    const merged = { ...(old ?? {}), ...data } as Gasto;
    if (merged.cuentaId) {
      this.updateCuenta(merged.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === merged.cuentaId)?.saldo ?? 0) - merged.monto,
      });
    }
  }

  deleteGasto(id: string): void {
    const gasto = this.gastos().find(g => g.id === id);
    this.gastos.update(list => list.filter(g => g.id !== id));
    this.storage.setItem(KEY_GASTOS, this.gastos());
    if (gasto?.cuentaId) {
      this.updateCuenta(gasto.cuentaId, {
        saldo: (this.cuentas().find(c => c.id === gasto.cuentaId)?.saldo ?? 0) + gasto.monto,
      });
    }
  }
}
