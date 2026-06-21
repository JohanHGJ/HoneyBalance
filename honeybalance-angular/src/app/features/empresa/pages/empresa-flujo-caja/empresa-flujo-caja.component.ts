import { Component, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';

function fmtShort(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return String(n);
}

@Component({
  selector: 'app-empresa-flujo-caja',
  standalone: true,
  imports: [CommonModule, EmpresaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fc-page">

      <!-- ① Header -->
      <div class="fc-header">
        <div>
          <h1 class="fc-title">Flujo de Caja</h1>
          <p class="fc-sub">Monitorea entradas, salidas y saldo disponible de tu negocio</p>
        </div>
      </div>

      <!-- ② Hero: Saldo disponible -->
      <div class="fc-hero">
        <div class="fc-hero__left">
          <div class="fc-hero__eyebrow">Saldo disponible</div>
          <div class="fc-hero__balance" [class.fc-hero__balance--neg]="store.totalDisponible() < 0">
            {{ cfg.formatMonto(store.totalDisponible()) }}
          </div>
          <div class="fc-hero__proj">
            <span class="fc-hero__proj-label">Proyección 30 días</span>
            <span class="fc-hero__proj-val" [class.fc-hero__proj-val--pos]="proyeccion() >= 0"
                  [class.fc-hero__proj-val--neg]="proyeccion() < 0">
              {{ proyeccion() >= 0 ? '+' : '' }}{{ cfg.formatMonto(proyeccion()) }}
            </span>
          </div>
        </div>
        <div class="fc-hero__right">
          @if (store.cuentas().length > 0) {
            <div class="fc-hero__accounts-label">Cuentas bancarias</div>
            <div class="fc-hero__accounts">
              @for (c of store.cuentas(); track c.id) {
                <div class="fc-account-chip">
                  <div class="fc-account-chip__bank">{{ c.banco || 'Banco' }}</div>
                  <div class="fc-account-chip__name">{{ c.nombre }}</div>
                </div>
              }
            </div>
          } @else {
            <div class="fc-hero__no-accounts">Sin cuentas registradas</div>
          }
        </div>
      </div>

      <!-- ③ Métricas del mes -->
      <div class="fc-metrics">
        <div class="fc-metric fc-metric--ing">
          <div class="fc-metric__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M12 19V5m-7 7l7-7 7 7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fc-metric__body">
            <div class="fc-metric__label">Ingresos del mes</div>
            <div class="fc-metric__val fc-metric__val--ing">{{ cfg.formatMonto(store.totalIngresosEsteMes()) }}</div>
          </div>
        </div>
        <div class="fc-metric fc-metric--gas">
          <div class="fc-metric__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M12 5v14m7-7l-7 7-7-7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fc-metric__body">
            <div class="fc-metric__label">Gastos del mes</div>
            <div class="fc-metric__val fc-metric__val--gas">{{ cfg.formatMonto(store.totalGastosEsteMes()) }}</div>
          </div>
        </div>
        <div class="fc-metric" [class.fc-metric--pos]="netoMes() >= 0" [class.fc-metric--neg]="netoMes() < 0">
          <div class="fc-metric__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M9 12l2 2 4-4M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fc-metric__body">
            <div class="fc-metric__label">Flujo neto</div>
            <div class="fc-metric__val" [class.fc-metric__val--ing]="netoMes() >= 0" [class.fc-metric__val--gas]="netoMes() < 0">
              {{ netoMes() >= 0 ? '+' : '-' }}{{ cfg.formatMonto(netoMes()) }}
            </div>
          </div>
        </div>
      </div>

      <!-- ④ Dos columnas: flujo mensual + cobros pendientes -->
      <div class="fc-mid-grid">

        <!-- Flujo mensual -->
        <div class="fc-card">
          <div class="fc-card__head">
            <div class="fc-card__title">Tendencia Mensual</div>
            <div class="fc-card__sub">Ingresos vs Gastos</div>
          </div>
          <div class="fc-chart-body">
            @if (store.monthlyChartData().length === 0) {
              <div class="fc-empty-sm">Sin datos históricos</div>
            } @else {
              @for (m of store.monthlyChartData(); track m.mes) {
                <div class="fc-bar-row">
                  <div class="fc-bar-label">{{ m.mes | slice:0:3 | titlecase }}</div>
                  <div class="fc-bar-tracks">
                    <div class="fc-bar-track">
                      <div class="fc-bar-fill fc-bar-fill--ing"
                           [style.width.%]="maxMonto() > 0 ? (m.ingresos / maxMonto()) * 100 : 0"></div>
                      <span class="fc-bar-amount fc-bar-amount--ing">{{ fmtShort(m.ingresos) }}</span>
                    </div>
                    <div class="fc-bar-track">
                      <div class="fc-bar-fill fc-bar-fill--gas"
                           [style.width.%]="maxMonto() > 0 ? (m.gastos / maxMonto()) * 100 : 0"></div>
                      <span class="fc-bar-amount fc-bar-amount--gas">{{ fmtShort(m.gastos) }}</span>
                    </div>
                  </div>
                  <div class="fc-bar-neto"
                       [class.fc-bar-neto--pos]="m.ingresos - m.gastos >= 0"
                       [class.fc-bar-neto--neg]="m.ingresos - m.gastos < 0">
                    {{ m.ingresos - m.gastos >= 0 ? '+' : '' }}{{ fmtShort(m.ingresos - m.gastos) }}
                  </div>
                </div>
              }
            }
          </div>
        </div>

        <!-- Cobros pendientes -->
        <div class="fc-card">
          <div class="fc-card__head">
            <div class="fc-card__title">Cobros Pendientes</div>
            <div class="fc-card__sub">{{ facturasPendientesYVencidas().length }} factura{{ facturasPendientesYVencidas().length !== 1 ? 's' : '' }}</div>
          </div>
          @if (facturasPendientesYVencidas().length === 0) {
            <div class="fc-empty-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="36" height="36" style="opacity:0.3"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Todo al día</span>
            </div>
          } @else {
            <div class="fc-cobros-list">
              @for (f of facturasPendientesYVencidas(); track f.id) {
                <div class="fc-cobro-item">
                  <div class="fc-cobro-info">
                    <div class="fc-cobro-num">{{ f.numero }}</div>
                    <div class="fc-cobro-cliente">{{ f.cliente }}</div>
                    <div class="fc-cobro-vence">Vence {{ f.vencimiento }}</div>
                  </div>
                  <div class="fc-cobro-right">
                    <div class="fc-cobro-monto">{{ cfg.formatMonto(f.monto) }}</div>
                    <app-empresa-badge [variant]="f.estado === 'vencida' ? 'danger' : 'warning'">
                      {{ f.estado }}
                    </app-empresa-badge>
                  </div>
                </div>
              }
            </div>
            <div class="fc-cobros-total">
              <span>Total por cobrar</span>
              <span>{{ cfg.formatMonto(totalPorCobrar()) }}</span>
            </div>
          }
        </div>
      </div>

      <!-- ⑤ Distribución de egresos -->
      @if (store.gastosCategoriasEsteMes().length > 0) {
        <div class="fc-card">
          <div class="fc-card__head">
            <div class="fc-card__title">Distribución de Egresos</div>
            <div class="fc-card__sub">Por categoría este mes</div>
          </div>
          <div class="fc-dist-grid">
            @for (cat of store.gastosCategoriasEsteMes(); track cat.name) {
              <div class="fc-dist-row">
                <div class="fc-dist-left">
                  <span class="fc-dist-dot" [style.background]="cat.color"></span>
                  <span class="fc-dist-name">{{ cat.name }}</span>
                  @if (cat.value > 30) {
                    <span class="fc-dist-warn">⚠</span>
                  }
                </div>
                <div class="fc-dist-bar-wrap">
                  <div class="fc-dist-bar">
                    <div class="fc-dist-bar-fill" [style.width.%]="cat.value" [style.background]="cat.color"></div>
                  </div>
                </div>
                <div class="fc-dist-right">
                  <span class="fc-dist-pct">{{ cat.value }}%</span>
                  <span class="fc-dist-amount">{{ cfg.formatMonto(cat.amount) }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    :host { display: block; }
    .fc-page { display: flex; flex-direction: column; gap: 20px; font-family: 'Inter', sans-serif; }

    /* Header */
    .fc-title { color: var(--hb-e-text); font-size: 26px; font-weight: 700; margin: 0; letter-spacing: -0.02em; }
    .fc-sub   { color: var(--hb-e-text-sec); font-size: 14px; margin: 4px 0 0; }

    /* Hero card */
    .fc-hero {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 24px;
      border: 1px solid var(--hb-e-card-border); border-radius: 20px; padding: 28px 32px;
      background: linear-gradient(135deg, var(--hb-e-surface) 60%, rgba(var(--hb-e-primary-rgb),0.05));
    }
    .fc-hero__eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--hb-e-text-muted); margin-bottom: 8px; }
    .fc-hero__balance { font-size: 42px; font-weight: 800; color: var(--hb-e-text); letter-spacing: -0.03em; line-height: 1; margin-bottom: 12px;
      &--neg { color: var(--hb-e-danger); }
    }
    .fc-hero__proj { display: flex; align-items: center; gap: 10px; }
    .fc-hero__proj-label { font-size: 13px; color: var(--hb-e-text-muted); }
    .fc-hero__proj-val { font-size: 14px; font-weight: 600; padding: 3px 10px; border-radius: 8px;
      &--pos { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
      &--neg { background: rgba(244,63,94,0.12); color: var(--hb-e-danger); }
    }
    .fc-hero__accounts-label { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--hb-e-text-muted); margin-bottom: 10px; }
    .fc-hero__accounts { display: flex; flex-wrap: wrap; gap: 8px; }
    .fc-account-chip {
      padding: 8px 14px; border-radius: 10px;
      border: 1px solid var(--hb-e-card-border); background: var(--hb-e-bg);
    }
    .fc-account-chip__bank { font-size: 11px; color: var(--hb-e-text-muted); font-weight: 500; }
    .fc-account-chip__name { font-size: 13px; font-weight: 600; color: var(--hb-e-text); margin-top: 2px; }
    .fc-hero__no-accounts { color: var(--hb-e-text-muted); font-size: 13px; }

    /* Metric cards */
    .fc-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    .fc-metric {
      display: flex; align-items: center; gap: 14px;
      border: 1px solid var(--hb-e-card-border); border-radius: 16px; padding: 18px 20px;
      background: var(--hb-e-surface);
    }
    .fc-metric__icon {
      width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }
    .fc-metric--ing .fc-metric__icon { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
    .fc-metric--gas .fc-metric__icon { background: rgba(244,63,94,0.12); color: var(--hb-e-danger); }
    .fc-metric--pos .fc-metric__icon { background: rgba(16,185,129,0.12); color: var(--hb-e-success); }
    .fc-metric--neg .fc-metric__icon { background: rgba(244,63,94,0.12); color: var(--hb-e-danger); }
    .fc-metric__label { font-size: 12px; color: var(--hb-e-text-muted); font-weight: 500; margin-bottom: 3px; }
    .fc-metric__val { font-size: 20px; font-weight: 700;
      &--ing { color: var(--hb-e-success); }
      &--gas { color: var(--hb-e-danger); }
    }

    /* Mid grid */
    .fc-mid-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

    /* Generic card */
    .fc-card {
      border: 1px solid var(--hb-e-card-border); border-radius: 16px; overflow: hidden;
      background: var(--hb-e-surface);
    }
    .fc-card__head { padding: 18px 22px 14px; border-bottom: 1px solid var(--hb-e-border); }
    .fc-card__title { font-size: 14px; font-weight: 700; color: var(--hb-e-text); }
    .fc-card__sub   { font-size: 12px; color: var(--hb-e-text-muted); margin-top: 2px; }

    /* Monthly bar chart */
    .fc-chart-body { padding: 16px 22px; display: flex; flex-direction: column; gap: 14px; }
    .fc-bar-row { display: grid; grid-template-columns: 36px 1fr 64px; gap: 10px; align-items: center; }
    .fc-bar-label { font-size: 12px; color: var(--hb-e-text-muted); font-weight: 500; }
    .fc-bar-tracks { display: flex; flex-direction: column; gap: 4px; }
    .fc-bar-track { display: flex; align-items: center; gap: 8px; height: 8px; position: relative; }
    .fc-bar-fill {
      height: 100%; border-radius: 4px; transition: width 0.5s ease; min-width: 2px;
      &--ing { background: var(--hb-e-success); }
      &--gas { background: var(--hb-e-danger); }
    }
    .fc-bar-amount { position: absolute; right: -38px; font-size: 10px; white-space: nowrap;
      &--ing { color: var(--hb-e-success); }
      &--gas { color: var(--hb-e-danger); }
    }
    .fc-bar-neto { font-size: 12px; font-weight: 600; text-align: right;
      &--pos { color: var(--hb-e-success); }
      &--neg { color: var(--hb-e-danger); }
    }

    /* Cobros pendientes */
    .fc-cobros-list { display: flex; flex-direction: column; }
    .fc-cobro-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 22px; border-bottom: 1px solid var(--hb-e-border);
      &:last-child { border-bottom: none; }
    }
    .fc-cobro-num     { font-size: 12px; font-weight: 600; color: var(--hb-e-primary); }
    .fc-cobro-cliente { font-size: 13px; font-weight: 500; color: var(--hb-e-text); margin: 2px 0; }
    .fc-cobro-vence   { font-size: 11px; color: var(--hb-e-text-muted); }
    .fc-cobro-right   { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; }
    .fc-cobro-monto   { font-size: 14px; font-weight: 700; color: var(--hb-e-text); }
    .fc-cobros-total  {
      display: flex; justify-content: space-between; padding: 14px 22px;
      border-top: 1px solid var(--hb-e-border); background: rgba(255,255,255,0.02);
      font-size: 13px; font-weight: 600; color: var(--hb-e-text);
    }

    /* Distribución egresos */
    .fc-dist-grid { padding: 16px 22px; display: flex; flex-direction: column; gap: 14px; }
    .fc-dist-row { display: grid; grid-template-columns: 160px 1fr 130px; gap: 14px; align-items: center; }
    .fc-dist-left { display: flex; align-items: center; gap: 8px; }
    .fc-dist-dot  { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
    .fc-dist-name { font-size: 13px; color: var(--hb-e-text); font-weight: 500; }
    .fc-dist-warn { font-size: 12px; color: var(--hb-e-warning); }
    .fc-dist-bar-wrap { }
    .fc-dist-bar  { height: 6px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden; }
    .fc-dist-bar-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }
    .fc-dist-right { display: flex; justify-content: flex-end; align-items: center; gap: 14px; }
    .fc-dist-pct    { font-size: 12px; color: var(--hb-e-text-muted); width: 36px; text-align: right; }
    .fc-dist-amount { font-size: 13px; font-weight: 600; color: var(--hb-e-text); }

    /* Empty state small */
    .fc-empty-sm { padding: 32px; display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--hb-e-text-muted); font-size: 13px; text-align: center; }
  `],
})
export class EmpresaFlujoCajaComponent {
  store    = inject(EmpresaStoreService);
  cfg      = inject(EmpresaConfigService);
  fmtShort = fmtShort;

  maxMonto = computed(() => {
    const data = this.store.monthlyChartData();
    return Math.max(...data.map(d => Math.max(d.ingresos, d.gastos)), 1);
  });

  netoMes = computed(() =>
    this.store.totalIngresosEsteMes() - this.store.totalGastosEsteMes()
  );

  proyeccion = computed(() => {
    const neto = this.netoMes();
    const saldo = this.store.totalDisponible();
    return Math.round(saldo + neto);
  });

  facturasPendientesYVencidas = computed(() => [
    ...this.store.facturasPendientes(),
    ...this.store.facturasVencidas(),
  ]);

  totalPorCobrar = computed(() =>
    this.facturasPendientesYVencidas().reduce((s, f) => s + f.monto, 0)
  );
}
