import {
  Component, inject, OnInit, ViewChild, ElementRef, AfterViewInit, OnDestroy,
  ChangeDetectionStrategy, signal, computed,
} from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStatCardComponent } from '../../components/empresa-stat-card/empresa-stat-card.component';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaBadgeComponent } from '../../components/empresa-badge/empresa-badge.component';

Chart.register(...registerables);

const ICON_WALLET    = 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z';
const ICON_TREND_UP  = 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6';
const ICON_TREND_DOWN = 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6';
const ICON_DOLLAR    = 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z';

function formatDateShort(isoDate: string): string {
  try {
    return new Date(isoDate + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  } catch {
    return isoDate;
  }
}

@Component({
  selector: 'app-empresa-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, EmpresaStatCardComponent, EmpresaSectionCardComponent, EmpresaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="emp-dash">
      <!-- Page header -->
      <div class="emp-dash__header">
        <div>
          <h1 class="emp-dash__title">Mi Dashboard</h1>
          <p class="emp-dash__subtitle">{{ mesActual }} · Resumen en tiempo real</p>
        </div>
        <a routerLink="/empresa/cuentas" class="emp-dash__cta-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Agregar cuenta
        </a>
      </div>

      <!-- Empty state -->
      @if (!hasData()) {
        <div class="emp-dash__empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="52" height="52" style="color:var(--hb-e-primary);opacity:0.6">
            <path d="M18 20V10M12 20V4M6 20v-6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <h2>¡Tu negocio empieza aquí!</h2>
          <p>Configura tus cuentas y comienza a registrar ingresos y gastos para ver tu panorama financiero completo.</p>
          <div class="emp-dash__empty-actions">
            <a routerLink="/empresa/cuentas"  class="emp-dash__empty-btn emp-dash__empty-btn--primary">Agregar cuenta</a>
            <a routerLink="/empresa/ingresos" class="emp-dash__empty-btn emp-dash__empty-btn--success">Registrar ingreso</a>
            <a routerLink="/empresa/gastos"   class="emp-dash__empty-btn emp-dash__empty-btn--danger">Registrar gasto</a>
          </div>
        </div>
      }

      @if (hasData()) {
        <!-- KPI Cards -->
        <div class="emp-dash__kpi-grid">
          <app-empresa-stat-card
            label="Saldo Total Disponible"
            [value]="cfg.formatMonto(store.totalDisponible())"
            [iconPath]="ICON_WALLET"
            [change]="store.cuentas().length + ' cuenta' + (store.cuentas().length !== 1 ? 's' : '') + ' activa' + (store.cuentas().length !== 1 ? 's' : '')"
            [positive]="true"
          />
          <app-empresa-stat-card
            label="Ingresos del Mes"
            [value]="cfg.formatMonto(store.totalIngresosEsteMes())"
            [iconPath]="ICON_TREND_UP"
            [change]="store.ingresos().length + ' registros'"
            [positive]="true"
            accent="var(--hb-e-success)"
            accentDim="var(--hb-e-success-dim)"
          />
          <app-empresa-stat-card
            label="Gastos del Mes"
            [value]="cfg.formatMonto(store.totalGastosEsteMes())"
            [iconPath]="ICON_TREND_DOWN"
            [change]="store.gastos().length + ' transacciones'"
            [positive]="false"
            accent="var(--hb-e-danger)"
            accentDim="var(--hb-e-danger-dim)"
          />

          <!-- Utilidad/Pérdida card -->
          <div class="emp-dash__utilidad-card"
               [class.emp-dash__utilidad-card--positive]="isPositive()"
               [class.emp-dash__utilidad-card--negative]="!isPositive()">
            <div class="emp-dash__utilidad-top">
              <span class="emp-dash__utilidad-label">{{ isPositive() ? 'Ganancia del Mes' : 'Pérdida del Mes' }}</span>
              <div class="emp-dash__utilidad-icon" [class.emp-dash__utilidad-icon--positive]="isPositive()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="18" height="18">
                  <path [attr.d]="ICON_DOLLAR" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
            </div>
            <div class="emp-dash__utilidad-value" [class.emp-dash__utilidad-value--positive]="isPositive()" [class.emp-dash__utilidad-value--negative]="!isPositive()">
              {{ (isPositive() ? '+' : '-') + cfg.formatMonto(store.utilidadEsteMes()) }}
            </div>
            <div class="emp-dash__utilidad-meta">
              {{ store.totalIngresosEsteMes() > 0
                  ? 'Margen: ' + margen() + '% del total de ingresos'
                  : 'Aún no hay ingresos este mes' }}
            </div>
          </div>
        </div>

        <!-- Charts -->
        <div class="emp-dash__charts-grid">
          <!-- Bar chart -->
          <app-empresa-section-card title="Ingresos vs Gastos" subtitle="Últimos 6 meses">
            <div slot="action">
              <app-empresa-badge variant="primary">Mensual</app-empresa-badge>
            </div>
            <div class="emp-dash__chart-wrap">
              <canvas #barChart></canvas>
            </div>
            <div class="emp-dash__chart-legend">
              <span class="emp-dash__legend-dot emp-dash__legend-dot--success"></span><span>Ingresos</span>
              <span class="emp-dash__legend-dot emp-dash__legend-dot--danger"></span><span>Gastos</span>
            </div>
          </app-empresa-section-card>

          <!-- Donut chart -->
          <app-empresa-section-card title="Distribución de Gastos" subtitle="Por categoría este mes">
            @if (store.gastosCategoriasEsteMes().length === 0) {
              <div class="emp-dash__empty-chart">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="40" height="40" style="color:var(--hb-e-text-muted);margin-bottom:10px">
                  <path d="M21.21 15.89A10 10 0 118 2.83M22 12A10 10 0 0012 2v10z" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <div class="emp-dash__empty-chart-text">Sin gastos registrados este mes</div>
                <a routerLink="/empresa/gastos" class="emp-dash__empty-btn emp-dash__empty-btn--danger" style="margin-top:12px;display:inline-block">
                  Registrar gasto →
                </a>
              </div>
            } @else {
              <div class="emp-dash__donut-wrap">
                <canvas #donutChart></canvas>
              </div>
              <div class="emp-dash__cat-list">
                @for (cat of store.gastosCategoriasEsteMes(); track cat.name) {
                  <div class="emp-dash__cat-row">
                    <div class="emp-dash__cat-left">
                      <span class="emp-dash__cat-dot" [style.background]="cat.color"></span>
                      <span class="emp-dash__cat-name">{{ cat.name }}</span>
                    </div>
                    <div class="emp-dash__cat-right">
                      <span class="emp-dash__cat-amount">{{ cfg.formatMonto(cat.amount) }}</span>
                      <span class="emp-dash__cat-pct">{{ cat.value }}%</span>
                    </div>
                  </div>
                }
              </div>
            }
          </app-empresa-section-card>
        </div>

        <!-- Bottom row -->
        <div class="emp-dash__bottom-grid">
          <!-- Transacciones recientes -->
          <app-empresa-section-card title="Movimientos Recientes" subtitle="Últimas transacciones registradas">
            <div slot="action">
              <a routerLink="/empresa/ingresos" class="emp-dash__ver-todos">Ver todos →</a>
            </div>
            @if (store.transaccionesRecientes().length === 0) {
              <div class="emp-dash__empty-chart">
                <div class="emp-dash__empty-chart-text">Aún no hay movimientos registrados</div>
              </div>
            } @else {
              @for (tx of store.transaccionesRecientes(); track tx.id; let i = $index) {
                <div class="emp-dash__tx-row">
                  <div class="emp-dash__tx-icon" [class.emp-dash__tx-icon--ingreso]="tx.tipo === 'ingreso'" [class.emp-dash__tx-icon--gasto]="tx.tipo === 'gasto'">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="16" height="16">
                      <path [attr.d]="tx.tipo === 'ingreso' ? ICON_TREND_UP : ICON_TREND_DOWN" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </div>
                  <div class="emp-dash__tx-info">
                    <div class="emp-dash__tx-concepto">{{ tx.concepto }}</div>
                    <div class="emp-dash__tx-meta">
                      {{ tx.tipo === 'ingreso' ? tx['cliente'] : tx['proveedor'] }} · {{ formatDateShort(tx.fecha) }}
                    </div>
                  </div>
                  <div class="emp-dash__tx-monto" [class.emp-dash__tx-monto--ingreso]="tx.tipo === 'ingreso'" [class.emp-dash__tx-monto--gasto]="tx.tipo === 'gasto'">
                    {{ tx.tipo === 'ingreso' ? '+' : '-' }}{{ cfg.formatMonto(tx.monto) }}
                  </div>
                </div>
              }
            }
          </app-empresa-section-card>

          <!-- Alertas -->
          <app-empresa-section-card title="Alertas" subtitle="Estado de tu negocio">
            <div slot="action">
              @if (alertasUrgentes() > 0) {
                <app-empresa-badge variant="danger">{{ alertasUrgentes() }} urgente{{ alertasUrgentes() > 1 ? 's' : '' }}</app-empresa-badge>
              }
            </div>
            @for (alert of alertas(); track $index; let i = $index) {
              <div class="emp-dash__alert-row">
                <span class="emp-dash__alert-dot" [class.emp-dash__alert-dot--urgent]="alert.urgent"></span>
                <div>
                  <div class="emp-dash__alert-msg">{{ alert.msg }}</div>
                  <div class="emp-dash__alert-sub">{{ alert.sub }}</div>
                </div>
              </div>
            }
          </app-empresa-section-card>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; font-family: 'Inter', sans-serif; }

    .emp-dash {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .emp-dash__header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;
    }

    .emp-dash__title {
      color: var(--hb-e-text);
      font-size: 26px;
      font-weight: 700;
      margin: 0;
      font-family: 'Inter', sans-serif;
      letter-spacing: -0.02em;
    }

    .emp-dash__subtitle {
      color: var(--hb-e-text-sec);
      font-size: 14px;
      margin: 4px 0 0;
      font-family: 'Inter', sans-serif;
    }

    .emp-dash__cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--hb-e-primary-dim);
      border: 1px solid var(--hb-e-card-border-action);
      border-radius: 12px;
      padding: 11px 20px;
      color: var(--hb-e-primary);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.15s;
      font-family: 'Inter', sans-serif;
      &:hover { background: var(--hb-e-primary-dim-hover); border-color: var(--hb-e-card-border-hover); }
    }

    /* Empty state */
    .emp-dash__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 64px 32px;
      gap: 16px;
      text-align: center;
    }
    .emp-dash__empty-emoji { font-size: 64px; line-height: 1; }
    .emp-dash__empty h2 { color: var(--hb-e-text); font-weight: 700; font-size: 22px; margin: 0; }
    .emp-dash__empty p  { color: var(--hb-e-text-sec); font-size: 14px; max-width: 400px; margin: 0; }
    .emp-dash__empty-actions { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }

    .emp-dash__empty-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border-radius: 12px;
      padding: 11px 20px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      &--primary { background: var(--hb-e-primary-dim); border: 1px solid rgba(var(--hb-e-primary-rgb),0.40); color: var(--hb-e-primary); }
      &--success { background: var(--hb-e-success-dim); border: 1px solid rgba(16,185,129,0.4); color: var(--hb-e-success); }
      &--danger  { background: var(--hb-e-danger-dim);  border: 1px solid rgba(244,63,94,0.4);  color: var(--hb-e-danger); }
    }

    /* KPI grid */
    .emp-dash__kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
    }

    /* Utilidad card */
    .emp-dash__utilidad-card {
      border-radius: 20px;
      padding: 28px 28px 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      position: relative;
      overflow: hidden;
      border: 1px solid transparent;

      &--positive {
        background: linear-gradient(135deg, rgba(16,185,129,0.10) 0%, rgba(16,185,129,0.04) 100%);
        border-color: rgba(16,185,129,0.22);
      }
      &--negative {
        background: linear-gradient(135deg, rgba(244,63,94,0.10) 0%, rgba(244,63,94,0.04) 100%);
        border-color: rgba(244,63,94,0.22);
      }
    }

    .emp-dash__utilidad-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .emp-dash__utilidad-label {
      color: var(--hb-e-text-sec);
      font-size: 13px;
      font-weight: 500;
      font-family: 'Inter', sans-serif;
    }

    .emp-dash__utilidad-icon {
      width: 40px; height: 40px;
      border-radius: 12px;
      background: var(--hb-e-danger-dim);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--hb-e-danger);
      &--positive { background: var(--hb-e-success-dim); color: var(--hb-e-success); }
    }

    .emp-dash__utilidad-value {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1;
      font-family: 'Inter', sans-serif;
      &--positive { color: var(--hb-e-success); }
      &--negative { color: var(--hb-e-danger); }
    }

    .emp-dash__utilidad-meta {
      color: var(--hb-e-text-muted);
      font-size: 13px;
      font-family: 'Inter', sans-serif;
    }

    /* Charts grid */
    .emp-dash__charts-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .emp-dash__chart-wrap {
      padding: 20px 16px 8px;
      height: 260px;
      canvas { width: 100% !important; height: 100% !important; }
    }

    .emp-dash__chart-legend {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px 20px 20px;
      justify-content: center;
      font-size: 12px;
      color: var(--hb-e-text-muted);
      font-family: 'Inter', sans-serif;
    }

    .emp-dash__legend-dot {
      width: 10px; height: 10px;
      border-radius: 3px;
      display: inline-block;
      &--success { background: var(--hb-e-success); }
      &--danger  { background: var(--hb-e-danger); }
    }

    .emp-dash__donut-wrap {
      padding: 16px;
      height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
      canvas { max-height: 180px; }
    }

    .emp-dash__cat-list { padding: 8px 0 8px; }
    .emp-dash__cat-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 22px;
      border-bottom: 1px solid var(--hb-e-border);
    }
    .emp-dash__cat-left { display: flex; align-items: center; gap: 8px; }
    .emp-dash__cat-dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex-shrink: 0; }
    .emp-dash__cat-name { color: var(--hb-e-text-sec); font-size: 13px; font-family: 'Inter', sans-serif; }
    .emp-dash__cat-right { display: flex; gap: 12px; align-items: center; }
    .emp-dash__cat-amount { color: var(--hb-e-text); font-weight: 600; font-size: 13px; font-family: 'Inter', sans-serif; }
    .emp-dash__cat-pct { color: var(--hb-e-text-muted); font-size: 11px; width: 32px; text-align: right; font-family: 'Inter', sans-serif; }

    /* Bottom grid */
    .emp-dash__bottom-grid {
      display: grid;
      grid-template-columns: 1fr 360px;
      gap: 16px;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .emp-dash__tx-row {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 13px 24px;
      border-bottom: 1px solid var(--hb-e-border);
      transition: background 0.15s;
      &:hover { background: rgba(255,255,255,0.02); }
      &:last-child { border-bottom: none; }
    }

    .emp-dash__tx-icon {
      width: 38px; height: 38px;
      border-radius: 11px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      &--ingreso { background: var(--hb-e-success-dim); color: var(--hb-e-success); }
      &--gasto   { background: var(--hb-e-danger-dim);  color: var(--hb-e-danger); }
    }

    .emp-dash__tx-info { flex: 1; min-width: 0; }
    .emp-dash__tx-concepto { color: var(--hb-e-text); font-size: 14px; font-weight: 500; font-family: 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .emp-dash__tx-meta { color: var(--hb-e-text-muted); font-size: 12px; margin-top: 2px; font-family: 'Inter', sans-serif; }
    .emp-dash__tx-monto { font-size: 15px; font-weight: 700; font-family: 'Inter', sans-serif; white-space: nowrap;
      &--ingreso { color: var(--hb-e-success); }
      &--gasto   { color: var(--hb-e-danger); }
    }

    .emp-dash__ver-todos {
      color: var(--hb-e-primary);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      font-family: 'Inter', sans-serif;
      &:hover { opacity: 0.8; }
    }

    .emp-dash__alert-row {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 14px 20px;
      border-bottom: 1px solid var(--hb-e-border);
      &:last-child { border-bottom: none; }
    }
    .emp-dash__alert-dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: var(--hb-e-success);
      flex-shrink: 0;
      margin-top: 5px;
      &--urgent { background: var(--hb-e-danger); }
    }
    .emp-dash__alert-msg { color: var(--hb-e-text); font-size: 13px; font-weight: 500; font-family: 'Inter', sans-serif; }
    .emp-dash__alert-sub { color: var(--hb-e-text-muted); font-size: 11px; margin-top: 3px; font-family: 'Inter', sans-serif; }

    .emp-dash__empty-chart {
      padding: 40px;
      text-align: center;
    }
    .emp-dash__empty-chart-text { color: var(--hb-e-text-sec); font-size: 13px; font-family: 'Inter', sans-serif; }
  `],
})
export class EmpresaDashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('barChart')   barChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('donutChart') donutChartRef!: ElementRef<HTMLCanvasElement>;

  store = inject(EmpresaStoreService);
  cfg   = inject(EmpresaConfigService);

  ICON_WALLET     = ICON_WALLET;
  ICON_TREND_UP   = ICON_TREND_UP;
  ICON_TREND_DOWN = ICON_TREND_DOWN;
  ICON_DOLLAR     = ICON_DOLLAR;
  formatDateShort = formatDateShort;

  mesActual = new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });

  hasData    = computed(() => this.store.ingresos().length > 0 || this.store.gastos().length > 0 || this.store.cuentas().length > 0);
  isPositive = computed(() => this.store.utilidadEsteMes() >= 0);
  margen     = computed(() => {
    const ing = this.store.totalIngresosEsteMes();
    if (ing === 0) return '0';
    return ((this.store.utilidadEsteMes() / ing) * 100).toFixed(1);
  });

  alertas = computed(() => {
    const list: { msg: string; sub: string; urgent: boolean }[] = [];
    const saldoBajo = this.store.cuentas().filter(c => c.saldo > 0 && c.saldo < 2000);
    if (saldoBajo.length > 0)
      list.push({ msg: `Saldo bajo en ${saldoBajo.map(c => c.nombre).join(', ')}`, sub: 'Menos de $2,000 disponibles', urgent: true });
    const pend = this.store.ingresos().filter(i => i.estado === 'pendiente');
    if (pend.length > 0)
      list.push({ msg: `${pend.length} ingreso${pend.length > 1 ? 's' : ''} pendiente${pend.length > 1 ? 's' : ''} de cobrar`, sub: `Total: ${this.cfg.formatMonto(pend.reduce((s, i) => s + i.monto, 0))}`, urgent: false });
    if (list.length === 0 && this.hasData())
      list.push({ msg: 'Todo en orden por ahora', sub: 'Tus finanzas se ven saludables', urgent: false });
    return list;
  });

  alertasUrgentes = computed(() => this.alertas().filter(a => a.urgent).length);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private barChart?: Chart<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private donutChart?: Chart<any>;

  ngAfterViewInit(): void {
    this.buildBarChart();
    this.buildDonutChart();
  }

  private buildBarChart(): void {
    if (!this.barChartRef?.nativeElement) return;
    const data = this.store.monthlyChartData();
    this.barChart?.destroy();
    this.barChart = new Chart(this.barChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: data.map(d => d.mes),
        datasets: [
          {
            label: 'Ingresos',
            data: data.map(d => d.ingresos),
            backgroundColor: 'rgba(16,185,129,0.75)',
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Gastos',
            data: data.map(d => d.gastos),
            backgroundColor: 'rgba(244,63,94,0.75)',
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${this.cfg.formatMonto(ctx.parsed.y ?? 0)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#4A4A4A', font: { size: 12, family: 'Inter' } },
            border: { display: false },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)', lineWidth: 1 },
            ticks: {
              color: '#4A4A4A',
              font: { size: 11, family: 'Inter' },
              callback: v => typeof v === 'number' && v > 0 ? `$${(v / 1000).toFixed(0)}k` : '$0',
            },
            border: { display: false },
          },
        },
      },
    });
  }

  private buildDonutChart(): void {
    if (!this.donutChartRef?.nativeElement) return;
    const cats = this.store.gastosCategoriasEsteMes();
    if (!cats.length) return;
    this.donutChart?.destroy();
    this.donutChart = new Chart(this.donutChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: cats.map(c => c.name),
        datasets: [{
          data: cats.map(c => c.value),
          backgroundColor: cats.map(c => c.color),
          borderWidth: 2,
          borderColor: '#000',
          hoverBorderColor: '#000',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // @ts-ignore
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: {
              label: (ctx: import('chart.js').TooltipItem<'doughnut'>) => ` ${ctx.label}: ${ctx.parsed}%`,
            },
          },
        },
      },
    });
  }

  ngOnDestroy(): void {
    this.barChart?.destroy();
    this.donutChart?.destroy();
  }
}
