import { Component, inject, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';

type Periodo = 6 | 12;

@Component({
  selector: 'app-empresa-reportes',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rep-page">

      <!-- ① Header + toggle período -->
      <div class="rep-header">
        <div>
          <h1 class="rep-title">Reportes</h1>
          <p class="rep-sub">Análisis consolidado de tu empresa</p>
        </div>
        <div class="rep-period-toggle">
          <button class="rep-period-btn" [class.rep-period-btn--active]="periodo() === 6"
                  (click)="periodo.set(6)">Últimos 6 meses</button>
          <button class="rep-period-btn" [class.rep-period-btn--active]="periodo() === 12"
                  (click)="periodo.set(12)">Últimos 12 meses</button>
        </div>
      </div>

      <!-- ② KPI Cards con íconos -->
      <div class="rep-kpis">
        <div class="rep-kpi">
          <div class="rep-kpi__icon rep-kpi__icon--ing">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M12 19V5m-7 7l7-7 7 7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="rep-kpi__body">
            <div class="rep-kpi__label">Ingresos del período</div>
            <div class="rep-kpi__value rep-kpi__value--ing">{{ cfg.formatMonto(totalesP().ingresos) }}</div>
            <div class="rep-kpi__hint">{{ datosFiltrados().length }} meses</div>
          </div>
        </div>

        <div class="rep-kpi">
          <div class="rep-kpi__icon rep-kpi__icon--gas">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M12 5v14m7-7l-7 7-7-7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="rep-kpi__body">
            <div class="rep-kpi__label">Gastos del período</div>
            <div class="rep-kpi__value rep-kpi__value--gas">{{ cfg.formatMonto(totalesP().gastos) }}</div>
            <div class="rep-kpi__hint">{{ datosFiltrados().length }} meses</div>
          </div>
        </div>

        <div class="rep-kpi">
          <div class="rep-kpi__icon" [class.rep-kpi__icon--pos]="totalesP().neto >= 0" [class.rep-kpi__icon--neg]="totalesP().neto < 0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="rep-kpi__body">
            <div class="rep-kpi__label">Utilidad neta</div>
            <div class="rep-kpi__value" [class.rep-kpi__value--ing]="totalesP().neto >= 0" [class.rep-kpi__value--gas]="totalesP().neto < 0">
              {{ totalesP().neto >= 0 ? '+' : '-' }}{{ cfg.formatMonto(totalesP().neto) }}
            </div>
            <div class="rep-kpi__hint">Margen {{ totalesP().margen }}</div>
          </div>
        </div>

        <div class="rep-kpi">
          <div class="rep-kpi__icon rep-kpi__icon--pri">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="rep-kpi__body">
            <div class="rep-kpi__label">Clientes únicos</div>
            <div class="rep-kpi__value rep-kpi__value--pri">{{ clientesUnicos() }}</div>
            <div class="rep-kpi__hint">{{ store.ingresos().length }} transacciones</div>
          </div>
        </div>
      </div>

      <!-- ③ Highlights del período -->
      @if (datosFiltrados().length > 0) {
        <div class="rep-card">
          <div class="rep-card__head">
            <div class="rep-card__title">Highlights del Período</div>
          </div>
          <div class="rep-highlights">
            <div class="rep-hl-item">
              <div class="rep-hl-icon rep-hl-icon--best">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div>
                <div class="rep-hl-label">Mejor mes</div>
                <div class="rep-hl-val rep-hl-val--pos">{{ mejorMes().mes | titlecase }}</div>
                <div class="rep-hl-sub">+{{ cfg.formatMonto(mejorMes().ingresos - mejorMes().gastos) }} neto</div>
              </div>
            </div>
            <div class="rep-hl-sep"></div>
            <div class="rep-hl-item">
              <div class="rep-hl-icon rep-hl-icon--avg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div>
                <div class="rep-hl-label">Ingreso promedio</div>
                <div class="rep-hl-val rep-hl-val--ing">{{ cfg.formatMonto(promedioIngresos()) }}</div>
                <div class="rep-hl-sub">por mes</div>
              </div>
            </div>
            <div class="rep-hl-sep"></div>
            <div class="rep-hl-item">
              <div class="rep-hl-icon rep-hl-icon--worst">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div>
                <div class="rep-hl-label">Mes con mayor gasto</div>
                <div class="rep-hl-val rep-hl-val--gas">{{ mesPeorGasto().mes | titlecase }}</div>
                <div class="rep-hl-sub">{{ cfg.formatMonto(mesPeorGasto().gastos) }} en egresos</div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ④ Dos columnas: tabla mensual + top clientes -->
      <div class="rep-mid-grid">

        <!-- Tabla mensual con Ingresos / Gastos / Neto / Participación -->
        <div class="rep-card">
          <div class="rep-card__head">
            <div class="rep-card__title">Ingresos vs Gastos</div>
            <div class="rep-card__sub">Desglose mensual del período</div>
          </div>
          @if (datosFiltrados().length === 0) {
            <div class="rep-empty">Sin datos para el período seleccionado</div>
          } @else {
            <div class="rep-table-wrap">
              <table class="rep-table">
                <thead>
                  <tr>
                    <th>Mes</th>
                    <th class="rep-th-r">Ingresos</th>
                    <th class="rep-th-r">Gastos</th>
                    <th class="rep-th-r">Neto</th>
                    <th class="rep-th-r">Participación</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of datosFiltrados(); track m.mes) {
                    <tr>
                      <td class="rep-td-mes">{{ m.mes | titlecase }}</td>
                      <td class="rep-td-r rep-td-ing">{{ cfg.formatMonto(m.ingresos) }}</td>
                      <td class="rep-td-r rep-td-gas">{{ cfg.formatMonto(m.gastos) }}</td>
                      <td class="rep-td-r" [class.rep-td-ing]="m.ingresos - m.gastos >= 0" [class.rep-td-gas]="m.ingresos - m.gastos < 0">
                        {{ m.ingresos - m.gastos >= 0 ? '+' : '' }}{{ cfg.formatMonto(m.ingresos - m.gastos) }}
                      </td>
                      <td class="rep-td-r rep-td-part">
                        <div class="rep-part-wrap">
                          <div class="rep-part-bar">
                            <div class="rep-part-fill" [style.width.%]="totalesP().ingresos > 0 ? (m.ingresos / totalesP().ingresos) * 100 : 0"></div>
                          </div>
                          <span>{{ totalesP().ingresos > 0 ? ((m.ingresos / totalesP().ingresos) * 100).toFixed(0) : 0 }}%</span>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Top Clientes -->
        <div class="rep-card">
          <div class="rep-card__head">
            <div class="rep-card__title">Top Clientes</div>
            <div class="rep-card__sub">Por ingresos acumulados</div>
          </div>
          @if (topClientes().length === 0) {
            <div class="rep-empty">Sin ingresos registrados aún</div>
          } @else {
            <div class="rep-clientes-list">
              @for (cli of topClientes(); track cli.nombre; let idx = $index) {
                <div class="rep-cliente-row">
                  <div class="rep-cliente-rank">#{{ idx + 1 }}</div>
                  <div class="rep-cliente-info">
                    <div class="rep-cliente-nombre">{{ cli.nombre }}</div>
                    <div class="rep-cliente-meta">{{ cli.transacciones }} transacciones</div>
                  </div>
                  <div class="rep-cliente-right">
                    <div class="rep-cliente-monto">{{ cfg.formatMonto(cli.total) }}</div>
                    <div class="rep-cliente-pct">{{ cli.pct }}%</div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- ⑤ Categorías de gastos con PARTICIPACIÓN -->
      @if (categoriasConDatos().length > 0) {
        <div class="rep-card">
          <div class="rep-card__head">
            <div class="rep-card__title">Distribución de Gastos por Categoría</div>
            <div class="rep-card__sub">Acumulado de todos los períodos</div>
          </div>
          <div class="rep-cat-table-wrap">
            <table class="rep-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th class="rep-th-r">Monto</th>
                  <th class="rep-th-r" style="width:200px">Participación</th>
                </tr>
              </thead>
              <tbody>
                @for (cat of categoriasConDatos(); track cat.name) {
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px">
                        <span class="rep-cat-dot" [style.background]="cat.color"></span>
                        {{ cat.name }}
                        @if (cat.value > 30) {
                          <span class="rep-cat-warn">⚠ Alto</span>
                        }
                      </div>
                    </td>
                    <td class="rep-td-r rep-td-gas">{{ cfg.formatMonto(cat.amount) }}</td>
                    <td class="rep-td-r rep-td-part">
                      <div class="rep-part-wrap">
                        <div class="rep-part-bar">
                          <div class="rep-part-fill" [style.width.%]="cat.value" [style.background]="cat.color"></div>
                        </div>
                        <span>{{ cat.value }}%</span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    :host { display: block; }
    .rep-page { display: flex; flex-direction: column; gap: 20px; font-family: 'Inter', sans-serif; }

    /* Header */
    .rep-header { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
    .rep-title { color: var(--hb-e-text); font-size: 26px; font-weight: 700; margin: 0; letter-spacing: -0.02em; }
    .rep-sub   { color: var(--hb-e-text-sec); font-size: 14px; margin: 4px 0 0; }

    /* Period toggle */
    .rep-period-toggle { display: flex; gap: 4px; background: var(--hb-e-surface); border: 1px solid var(--hb-e-card-border); border-radius: 12px; padding: 4px; }
    .rep-period-btn {
      padding: 7px 16px; border-radius: 9px; border: none; background: transparent;
      color: var(--hb-e-text-muted); font-size: 13px; font-weight: 500; cursor: pointer;
      font-family: 'Inter', sans-serif; transition: all 0.15s;
      &--active { background: var(--hb-e-primary-dim); color: var(--hb-e-primary); font-weight: 600; }
      &:hover:not(&--active) { color: var(--hb-e-text-sec); }
    }

    /* KPI Cards */
    .rep-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
    .rep-kpi {
      display: flex; align-items: center; gap: 14px;
      border: 1px solid var(--hb-e-card-border); border-radius: 16px; padding: 18px 20px;
      background: var(--hb-e-surface);
    }
    .rep-kpi__icon {
      width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      &--ing  { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
      &--gas  { background: rgba(244,63,94,0.12);  color: var(--hb-e-danger); }
      &--pos  { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
      &--neg  { background: rgba(244,63,94,0.12);  color: var(--hb-e-danger); }
      &--pri  { background: rgba(var(--hb-e-primary-rgb),0.12); color: var(--hb-e-primary); }
    }
    .rep-kpi__body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .rep-kpi__label { font-size: 12px; color: var(--hb-e-text-muted); font-weight: 500; }
    .rep-kpi__value { font-size: 18px; font-weight: 700;
      &--ing { color: var(--hb-e-success); }
      &--gas { color: var(--hb-e-danger); }
      &--pri { color: var(--hb-e-primary); }
    }
    .rep-kpi__hint  { font-size: 11px; color: var(--hb-e-text-muted); }

    /* Generic card */
    .rep-card { border: 1px solid var(--hb-e-card-border); border-radius: 16px; overflow: hidden; background: var(--hb-e-surface); }
    .rep-card__head { padding: 18px 22px 14px; border-bottom: 1px solid var(--hb-e-border); }
    .rep-card__title { font-size: 14px; font-weight: 700; color: var(--hb-e-text); }
    .rep-card__sub   { font-size: 12px; color: var(--hb-e-text-muted); margin-top: 2px; }

    /* Highlights */
    .rep-highlights { display: flex; align-items: center; padding: 20px 22px; gap: 0; }
    .rep-hl-sep { width: 1px; background: var(--hb-e-border); align-self: stretch; margin: 0 24px; }
    .rep-hl-item { display: flex; align-items: flex-start; gap: 14px; flex: 1; }
    .rep-hl-icon {
      width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      &--best  { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
      &--avg   { background: rgba(var(--hb-e-primary-rgb),0.12); color: var(--hb-e-primary); }
      &--worst { background: rgba(245,158,11,0.12); color: #f59e0b; }
    }
    .rep-hl-label { font-size: 11px; color: var(--hb-e-text-muted); font-weight: 500; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
    .rep-hl-val   { font-size: 16px; font-weight: 700;
      &--pos { color: var(--hb-e-success); }
      &--ing { color: var(--hb-e-primary); }
      &--gas { color: #f59e0b; }
    }
    .rep-hl-sub   { font-size: 12px; color: var(--hb-e-text-muted); margin-top: 2px; }

    /* Mid grid */
    .rep-mid-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

    /* Table */
    .rep-table-wrap, .rep-cat-table-wrap { overflow: hidden; }
    .rep-table {
      width: 100%; border-collapse: collapse;
      th, td { padding: 10px 20px; font-family: 'Inter', sans-serif; }
      th {
        font-size: 11px; font-weight: 600; color: var(--hb-e-text-muted);
        letter-spacing: 0.06em; text-transform: uppercase;
        background: rgba(255,255,255,0.02); border-bottom: 1px solid var(--hb-e-border); text-align: left;
      }
      td { font-size: 13px; color: var(--hb-e-text-sec); border-bottom: 1px solid var(--hb-e-border); }
      tr:last-child td { border-bottom: none; }
    }
    .rep-th-r { text-align: right !important; }
    .rep-td-r   { text-align: right; }
    .rep-td-mes { color: var(--hb-e-text) !important; font-weight: 600; text-transform: capitalize; }
    .rep-td-ing { color: var(--hb-e-success) !important; font-weight: 600; }
    .rep-td-gas { color: var(--hb-e-danger)  !important; font-weight: 600; }
    .rep-td-part { }

    /* Participation bar */
    .rep-part-wrap { display: flex; align-items: center; gap: 8px; justify-content: flex-end; }
    .rep-part-bar  { width: 80px; height: 5px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden; flex-shrink: 0; }
    .rep-part-fill { height: 100%; background: var(--hb-e-primary); border-radius: 3px; transition: width 0.5s; }
    .rep-part-wrap span { font-size: 12px; color: var(--hb-e-text-sec); min-width: 28px; text-align: right; }

    /* Category table */
    .rep-cat-dot  { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex-shrink: 0; }
    .rep-cat-warn { font-size: 11px; color: var(--hb-e-warning); }

    /* Top clientes */
    .rep-clientes-list { display: flex; flex-direction: column; }
    .rep-cliente-row {
      display: flex; align-items: center; gap: 14px;
      padding: 12px 20px; border-bottom: 1px solid var(--hb-e-border);
      &:last-child { border-bottom: none; }
    }
    .rep-cliente-rank   { font-size: 13px; font-weight: 700; color: var(--hb-e-text-muted); width: 24px; flex-shrink: 0; }
    .rep-cliente-info   { flex: 1; min-width: 0; }
    .rep-cliente-nombre { font-size: 14px; font-weight: 500; color: var(--hb-e-text); }
    .rep-cliente-meta   { font-size: 12px; color: var(--hb-e-text-muted); margin-top: 2px; }
    .rep-cliente-right  { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
    .rep-cliente-monto  { font-size: 14px; font-weight: 700; color: var(--hb-e-success); }
    .rep-cliente-pct    { font-size: 12px; color: var(--hb-e-text-muted); }

    /* Empty */
    .rep-empty { padding: 40px; text-align: center; color: var(--hb-e-text-muted); font-size: 14px; }
  `],
})
export class EmpresaReportesComponent {
  store   = inject(EmpresaStoreService);
  cfg     = inject(EmpresaConfigService);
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
