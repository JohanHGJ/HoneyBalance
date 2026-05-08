import {
  Component, signal, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NominaEntornoComponent }     from './entornos/nomina-entorno.component';
import { LiquidacionEntornoComponent } from './entornos/liquidacion-entorno.component';
import { CreditoEntornoComponent }    from './entornos/credito-entorno.component';
import { CotizacionEntornoComponent } from './entornos/cotizacion-entorno.component';
import { FlujoCajaEntornoComponent }  from './entornos/flujo-caja-entorno.component';

interface EntornoCard {
  id: string;
  titulo: string;
  desc: string;
  color: string;
  locked: boolean;
  icon: string;
}

const ENTORNOS: EntornoCard[] = [
  {
    id: 'nomina',
    titulo: 'Liquidador de Nómina',
    desc: 'Calcula el pago neto de tus empleados con deducciones Colombia 2026.',
    color: '#10b981',
    locked: false,
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    id: 'liquidacion',
    titulo: 'Liquidación Laboral',
    desc: 'Cesantías, intereses, prima, vacaciones e indemnización.',
    color: '#f97316',
    locked: false,
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  },
  {
    id: 'credito',
    titulo: 'Simulador de Crédito',
    desc: 'Amortización francesa o alemana con tabla de cuotas.',
    color: '#3b82f6',
    locked: false,
    icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    id: 'cotizacion',
    titulo: 'Generador de Cotizaciones',
    desc: 'Crea cotizaciones con ítems, descuento e IVA en tiempo real.',
    color: '#a855f7',
    locked: false,
    icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
  },
  {
    id: 'flujocaja',
    titulo: 'Flujo de Caja',
    desc: 'Proyecta ingresos y egresos mes a mes con saldo acumulado.',
    color: '#06b6d4',
    locked: false,
    icon: 'M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z',
  },
  {
    id: 'puntoeq',
    titulo: 'Punto de Equilibrio',
    desc: 'Calcula el volumen mínimo de ventas para cubrir costos fijos.',
    color: '#64748b',
    locked: true,
    icon: 'M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3',
  },
  {
    id: 'analisis',
    titulo: 'Análisis Financiero',
    desc: 'Ratios de liquidez, rentabilidad y endeudamiento.',
    color: '#64748b',
    locked: true,
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
  {
    id: 'presuemp',
    titulo: 'Presupuesto Empresarial',
    desc: 'Planifica ingresos y gastos anuales por categoría.',
    color: '#64748b',
    locked: true,
    icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
  },
];

@Component({
  selector: 'app-empresa-entornos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    NominaEntornoComponent,
    LiquidacionEntornoComponent,
    CreditoEntornoComponent,
    CotizacionEntornoComponent,
    FlujoCajaEntornoComponent,
  ],
  template: `
    <div class="entornos-page">
      @if (!moduloActivo()) {
        <!-- Hub grid -->
        <div class="ent-header">
          <h1 class="ent-title">Entornos Empresariales</h1>
          <p class="ent-sub">Calculadoras y herramientas especializadas para tu negocio</p>
        </div>

        <div class="ent-grid">
          @for (e of entornos; track e.id) {
            @if (!e.locked) {
              <div class="ent-card" [style.--acc]="e.color" (click)="moduloActivo.set(e.id)">
                <div class="ent-card__top-row">
                  <div class="ent-card__icon"
                       [style.background]="'rgba(' + hexToRgb(e.color) + ',0.12)'"
                       [style.borderColor]="'rgba(' + hexToRgb(e.color) + ',0.3)'"
                       [style.color]="e.color">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
                      <path [attr.d]="e.icon" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </div>
                  <div class="ent-card__arrow" [style.color]="e.color">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                      <path d="M5 12h14M12 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </div>
                </div>
                <div class="ent-card__title">{{ e.titulo }}</div>
                <div class="ent-card__desc">{{ e.desc }}</div>
              </div>
            } @else {
              <div class="ent-card ent-card--locked">
                <div class="ent-card__top-row">
                  <div class="ent-card__icon" style="background: rgba(100,116,139,0.10); border-color: rgba(100,116,139,0.2); color: #64748b">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
                      <path [attr.d]="e.icon" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </div>
                </div>
                <div class="ent-card__title">{{ e.titulo }}</div>
                <div class="ent-card__desc">{{ e.desc }}</div>
                <div style="margin-top: 10px">
                  <span class="ent-badge-soon">Próximamente</span>
                </div>
              </div>
            }
          }
        </div>
      } @else {
        <!-- Módulo activo — cada herramienta gestiona su propio header -->
        <div class="ent-topbar">
          <button class="ent-back-btn" (click)="moduloActivo.set(null)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
              <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Ver todos los módulos
          </button>
        </div>

        <div class="ent-tool-canvas">
          @if (moduloActivo() === 'nomina')      { <app-nomina-entorno /> }
          @if (moduloActivo() === 'liquidacion') { <app-liquidacion-entorno /> }
          @if (moduloActivo() === 'credito')     { <app-credito-entorno /> }
          @if (moduloActivo() === 'cotizacion')  { <app-cotizacion-entorno /> }
          @if (moduloActivo() === 'flujocaja')   { <app-flujo-caja-entorno /> }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .entornos-page { font-family: 'Inter', sans-serif; }

    .ent-header { margin-bottom: 28px; }
    .ent-title { font-size: 26px; font-weight: 700; color: var(--hb-e-text); margin: 0 0 4px; }
    .ent-sub { font-size: 14px; color: var(--hb-e-text-sec); margin: 0; }

    .ent-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }

    .ent-card {
      display: flex;
      flex-direction: column;
      padding: 20px 22px;
      border-radius: 16px;
      border: 1px solid var(--hb-e-card-border);
      background: rgba(255,255,255,0.02);
      cursor: pointer;
      transition: all 0.2s;
      position: relative;

      &:not(.ent-card--locked):hover {
        border-color: var(--acc, var(--hb-e-primary));
        background: rgba(var(--hb-e-primary-rgb), 0.04);
        box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        transform: translateY(-2px);

        .ent-card__arrow {
          opacity: 1;
          transform: translateX(0);
        }
      }

      &--locked {
        opacity: 0.45;
        cursor: not-allowed;
      }
    }

    .ent-card__top-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .ent-card__icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      border: 1px solid;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ent-card__arrow {
      opacity: 0;
      transform: translateX(-4px);
      transition: opacity 0.2s, transform 0.2s;
    }

    .ent-card__title {
      font-size: 14px;
      font-weight: 600;
      color: var(--hb-e-text);
      margin-bottom: 4px;
    }

    .ent-card__desc {
      font-size: 12px;
      color: var(--hb-e-text-sec);
      line-height: 1.55;
    }

    .ent-badge-soon {
      background: rgba(100,116,139,0.15);
      color: #94a3b8;
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 10px;
      font-weight: 600;
      white-space: nowrap;
      display: inline-block;
    }

    /* Módulo activo */
    .ent-topbar {
      display: flex;
      align-items: center;
      margin-bottom: 20px;
    }

    .ent-back-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid var(--hb-e-border);
      background: transparent;
      color: var(--hb-e-text-sec);
      font-size: 12px;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: all 0.15s;
      white-space: nowrap;
      &:hover { background: var(--hb-e-surface-active); color: var(--hb-e-text); }
    }

    .ent-tool-canvas {
      display: flex;
      flex-direction: column;
    }
  `],
})
export class EmpresaEntornosComponent {
  readonly entornos = ENTORNOS;
  moduloActivo = signal<string | null>(null);

  tituloActivo(): string {
    return ENTORNOS.find(e => e.id === this.moduloActivo())?.titulo ?? '';
  }

  hexToRgb(hex: string): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `${r},${g},${b}`;
  }
}
