import { Component, inject, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { FormatoReporte, ReportesService } from '../../../../core/services/reportes.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';

type Periodo = 6 | 12;

@Component({
  selector: 'app-empresa-reportes',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-reportes.component.html',
  styleUrl: './empresa-reportes.component.scss',
})
export class EmpresaReportesComponent {
  store   = inject(EmpresaStoreService);
  cfg     = inject(EmpresaConfigService);
  protected readonly reportes = inject(ReportesService);

  exportar(formato: FormatoReporte): Promise<void> {
    const hoy = new Date();
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - this.periodo() + 1, 1);
    const fecha = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return this.reportes.descargar('empresa', formato, { desde: fecha(inicio), hasta: fecha(hoy), empresa: this.store.empresaId() ?? undefined });
  }
  periodo = signal<Periodo>(6);

  datosFiltrados = computed(() => {
    const n = this.periodo();
    const now = new Date();
    const result: { mes: string; ingresos: number; gastos: number }[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('es-CO', { month: 'short' });
      result.push({
        mes: label,
        ingresos: this.store.ingresos()
          .filter(ing => ing.fecha.startsWith(key) && ing.estado === 'cobrado')
          .reduce((s, ing) => s + ing.monto, 0),
        gastos: this.store.gastos()
          .filter(g => g.fecha.startsWith(key))
          .reduce((s, g) => s + g.monto, 0),
      });
    }
    return result;
  });

  totalesP = computed(() => {
    const d = this.datosFiltrados();
    const ingresos = d.reduce((s, m) => s + m.ingresos, 0);
    const gastos   = d.reduce((s, m) => s + m.gastos, 0);
    const neto     = ingresos - gastos;
    const margen   = ingresos > 0 ? ((neto / ingresos) * 100).toFixed(1) + '%' : '—';
    return { ingresos, gastos, neto, margen };
  });

  mejorMes = computed((): { mes: string; ingresos: number; gastos: number } => {
    const d = this.datosFiltrados();
    if (!d.length) return { mes: '—', ingresos: 0, gastos: 0 };
    return d.reduce((best, m) => (m.ingresos - m.gastos) > (best.ingresos - best.gastos) ? m : best, d[0]);
  });

  mesPeorGasto = computed((): { mes: string; ingresos: number; gastos: number } => {
    const d = this.datosFiltrados();
    if (!d.length) return { mes: '—', ingresos: 0, gastos: 0 };
    return d.reduce((worst, m) => m.gastos > worst.gastos ? m : worst, d[0]);
  });

  promedioIngresos = computed(() => {
    const d = this.datosFiltrados();
    if (!d.length) return 0;
    return Math.round(d.reduce((s, m) => s + m.ingresos, 0) / d.length);
  });

  clientesUnicos = computed(() =>
    new Set(this.store.ingresos().map(i => i.cliente.trim().toLowerCase())).size
  );

  topClientes = computed(() => {
    const all = this.store.ingresos();
    const totalGlobal = all.reduce((s, i) => s + i.monto, 0);
    const map = new Map<string, { total: number; transacciones: number }>();
    for (const i of all) {
      const key = i.cliente.trim();
      const prev = map.get(key) ?? { total: 0, transacciones: 0 };
      map.set(key, { total: prev.total + i.monto, transacciones: prev.transacciones + 1 });
    }
    return Array.from(map.entries())
      .map(([nombre, data]) => ({
        nombre,
        total: data.total,
        transacciones: data.transacciones,
        pct: totalGlobal > 0 ? ((data.total / totalGlobal) * 100).toFixed(0) : '0',
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  });

  categoriasConDatos = computed(() =>
    this.store.gastosCategoriasEsteMes()
      .filter(c => c.amount > 0)
      .sort((a, b) => b.amount - a.amount)
  );
}
