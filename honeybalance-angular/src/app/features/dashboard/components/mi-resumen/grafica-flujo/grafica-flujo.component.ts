import {
  Component,
  AfterViewInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
  inject,
  signal,
  computed,
  effect,
  input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';
import { trigger, transition, style, animate } from '@angular/animations';
import {
  select,
  pointer,
  type Selection,
  min,
  max,
  scaleLinear,
  type ScaleLinear,
  scalePoint,
  scaleBand,
  area,
  line,
  curveCatmullRom,
  axisLeft,
} from 'd3';
import { Transaccion } from '../../../services/dashboard-personal.service';
import { ThemeService } from '../../../../../core/services/theme.service';

// ── Public interfaces ─────────────────────────────────────────────────────────
export interface PuntoFlujo {
  mes: string;
  yearMonth: number; // YYYYMM
  ingresos: number;
  gastos: number;
  ahorro: number;
}

export type ChartType = 'area' | 'bars';
export type TimeRange = '3M' | '6M' | '1A' | 'todo';

// ── Constants ─────────────────────────────────────────────────────────────────
const COLORS: Record<string, string> = {
  ingresos: '#10B981',
  gastos: '#F43F5E',
  ahorro: '#FFD8A9',
};

const MARGIN = { top: 16, right: 28, bottom: 38, left: 62 };

const MES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// ── Helpers ───────────────────────────────────────────────────────────────────
function parseLocalDate(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toYearMonth(d: Date): number {
  return d.getFullYear() * 100 + (d.getMonth() + 1);
}

function ymLabel(ym: number): string {
  const y = Math.floor(ym / 100);
  const m = ym % 100;
  return `${MES_ES[m - 1]} ${String(y).slice(2)}`;
}

// ── Component ─────────────────────────────────────────────────────────────────
@Component({
  selector: 'app-grafica-flujo',
  standalone: true,
  imports: [CommonModule, FormsModule, HbIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('detailAnim', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(12px)' }),
        animate('260ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(8px)' })),
      ]),
    ]),
  ],
  template: `
    <div class="gf-card">
      <!-- Header -->
      <div class="gf-panel-header">
        <div>
          <h3 class="gf-title">Ingresos vs Gastos</h3>
          <p class="gf-sub">{{ totalMonthCount() }} mes(es) registrado(s)</p>
        </div>
      </div>

      <!-- Controls -->
      <div class="gf-controls-row">
        <div class="gf-controls-left">
          <div class="gf-pill-group">
            @for (t of chartTypes; track t.val) {
              <button
                class="gf-type-btn"
                [class.active]="activeChartType() === t.val"
                (click)="setChartType(t.val)"
                [title]="t.label"
              >
                <hb-icon [name]="t.icon" [size]="15"></hb-icon>
                <span>{{ t.label }}</span>
              </button>
            }
          </div>
        </div>

        <div class="gf-controls-right">
          <label class="gf-range-wrap" for="gf-range-select">
            <span class="gf-range-label">Rango</span>
            <select
              id="gf-range-select"
              class="ui-select gf-range-select"
              [ngModel]="activeRange()"
              (ngModelChange)="setRange($any($event))"
            >
              @for (r of ranges; track r.val) {
                <option [value]="r.val">{{ r.label }}</option>
              }
            </select>
          </label>

          <div class="gf-pill-group gf-actions-group">
            <div class="gf-meta-wrap" (mouseenter)="showMetaHelp.set(true)" (mouseleave)="showMetaHelp.set(false)">
              <button
                class="gf-exp-btn"
                [class.active]="showGoalPanel()"
                (click)="toggleGoalPanel()"
              >
                <hb-icon name="target" [size]="14"></hb-icon>
                <span>Meta</span>
                <span class="gf-meta-help-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
                  </svg>
                </span>
              </button>
              @if (showMetaHelp()) {
                <div class="gf-meta-tooltip">
                  <p class="gf-meta-tt-title">Meta de ahorro mensual</p>
                  <p class="gf-meta-tt-body">Define un objetivo de ahorro por mes. Se dibuja una línea de referencia en la gráfica y el tooltip muestra si cada mes la superó o no.</p>
                </div>
              }
            </div>
            <button class="gf-exp-btn" (click)="exportImage()" title="Exportar imagen">
              <hb-icon name="image" [size]="14"></hb-icon>
              <span>PNG</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Goal panel -->
      @if (showGoalPanel()) {
        <div class="gf-goal-panel">
          <div class="gf-goal-row">
            <hb-icon
              name="target"
              [size]="16"
              style="color:var(--hb-primary);flex-shrink:0"
            ></hb-icon>
            <span class="gf-goal-label">Meta mensual de ahorro</span>
            @if (goalAmount() > 0) {
              <span class="gf-goal-chip">{{ formatCurrency(goalAmount()) }}</span>
            }
          </div>
          <div class="gf-goal-input-row">
            <input
              class="gf-goal-input"
              type="text"
              [(ngModel)]="goalInput"
              placeholder="Ej: 5000"
              (keyup.enter)="applyGoal()"
            />
            <button class="gf-goal-apply" (click)="applyGoal()">Aplicar</button>
            @if (goalAmount() > 0) {
              <button class="gf-goal-clear" (click)="clearGoal()">
                <hb-icon name="x" [size]="13"></hb-icon>
              </button>
            }
          </div>
        </div>
      }

      <!-- Series toggles -->
      <div class="gf-series-row">
        @for (s of seriesDefs(); track s.key) {
          <button
            class="gf-series-pill"
            [class.active]="seriesActive(s.key)"
            [style.--sc]="s.color"
            (click)="toggleSeries(s.key)"
          >
            <span class="gf-series-dot" [style.background]="s.color"></span>
            {{ s.label }}
          </button>
        }
        @if (!selectedMonth()) {
          <span class="gf-hint">&#11015; clic en un mes para ver detalles</span>
        } @else {
          <button class="gf-close-detail" (click)="selectMonth(null)">
            <hb-icon name="x" [size]="12"></hb-icon> Cerrar detalle
          </button>
        }
      </div>

      <!-- Chart -->
      @if (chartData().length === 0) {
        <div class="gf-empty">
          <hb-icon name="bar-chart-2" [size]="36" style="color:var(--hb-text-muted)"></hb-icon>
          <p class="gf-empty-text">Sin datos para mostrar</p>
          <span class="gf-empty-sub">Registra transacciones para ver tu flujo financiero</span>
        </div>
      } @else {
        <div #chartContainer class="gf-chart-wrap">
          <svg #svgEl aria-label="Gráfica de flujo financiero" role="img"></svg>
          <!-- Tooltip -->
          <div
            class="gf-tooltip"
            [class.visible]="tooltipVisible"
            [style.left]="tooltipLeft"
            [style.top]="tooltipTop"
          >
            <p class="gf-tt-mes">{{ tooltipMes }}</p>
            @for (row of tooltipRows; track row.key) {
              <div class="gf-tt-row">
                <span class="gf-tt-dot" [style.background]="row.color"></span>
                <span class="gf-tt-lbl">{{ row.label }}:</span>
                <span class="gf-tt-val">{{ formatCurrency(row.val) }}</span>
              </div>
            }
            @if (tooltipVsMeta !== null) {
              <div class="gf-tt-row" style="margin-top:2px">
                <span class="gf-tt-lbl" style="flex:1">vs Meta:</span>
                <span class="gf-tt-val" [style.color]="tooltipVsMeta >= 0 ? '#10B981' : '#F43F5E'">
                  {{ tooltipVsMeta >= 0 ? '+' : '' }}{{ formatCurrency(tooltipVsMeta) }}
                </span>
              </div>
            }
          </div>
        </div>
      }

      <!-- Detail panel -->
      @if (selectedMonthPoint(); as pt) {
        <div @detailAnim class="gf-detail-panel">
          <!-- Panel header -->
          <div class="gf-detail-header">
            <div class="gf-detail-title-row">
              <span class="gf-detail-emoji">📅</span>
              <span class="gf-detail-title">{{ pt.mes }}</span>
              @if (isHistoricalMonth()) {
                <span class="gf-hist-badge">Historico</span>
              }
            </div>
            <button class="gf-detail-close" (click)="selectMonth(null)">
              <hb-icon name="x" [size]="15"></hb-icon>
            </button>
          </div>

          <!-- KPI cells -->
          <div class="gf-detail-kpis">
            <div class="gf-kpi-cell">
              <span class="gf-kpi-val" style="color:#10B981">{{
                formatCurrency(pt.ingresos)
              }}</span>
              <span class="gf-kpi-lbl">Ingresos</span>
            </div>
            <div class="gf-kpi-cell">
              <span class="gf-kpi-val" style="color:#F43F5E">{{ formatCurrency(pt.gastos) }}</span>
              <span class="gf-kpi-lbl">Gastos</span>
            </div>
            <div class="gf-kpi-cell">
              <span class="gf-kpi-val" [style.color]="(pt.ingresos - pt.gastos) >= 0 ? '#10B981' : '#F43F5E'">
                {{ formatCurrency(pt.ingresos - pt.gastos) }}
              </span>
              <span class="gf-kpi-lbl">Balance</span>
            </div>
          </div>

          <!-- Transactions -->
          @if (isHistoricalMonth()) {
            <p class="gf-hist-note">
              <hb-icon
                name="info"
                [size]="13"
                style="color:var(--hb-text-secondary);vertical-align:-2px"
              ></hb-icon>
              Datos históricos estimados — sin transacciones detalladas.
            </p>
          } @else if (selectedMonthTransactions().length === 0) {
            <p class="gf-hist-note">No hay transacciones para este mes.</p>
          } @else {
            <div class="gf-tx-list">
              @for (tx of selectedMonthTransactions(); track tx.id) {
                <div class="gf-tx-row">
                  <div class="gf-tx-info">
                    <span class="gf-tx-desc">{{ tx.descripcion }}</span>
                    <span class="gf-tx-cat">{{ tx.categoria }} · {{ tx.fecha }}</span>
                  </div>
                  <span class="gf-tx-monto" [style.color]="tx.monto >= 0 ? '#10B981' : '#F43F5E'">
                    {{ tx.monto >= 0 ? '+' : '' }}{{ formatCurrency(tx.monto) }}
                  </span>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .gf-card {
        border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.18));
        border-radius: 20px;
        background: var(--hb-surface, #000000);
        box-shadow: inset 0 1px 0 rgba(var(--hb-primary-rgb, 255 216 169), 0.15);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      /* Header */
      .gf-panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px 24px 0;
      }
      .gf-title {
        font-size: 16px;
        font-weight: 700;
        color: var(--hb-text, #f5f5f5);
        margin: 0 0 2px;
      }
      .gf-sub {
        font-size: 13px;
        color: var(--hb-text-secondary, #a1a1b5);
        margin: 0;
      }

      /* Controls */
      .gf-controls-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px 0;
        flex-wrap: wrap;
      }
      .gf-controls-left {
        display: flex;
        align-items: center;
      }
      .gf-controls-right {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-left: auto;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .gf-range-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .gf-range-label {
        font-size: 12px;
        color: var(--hb-text-secondary, #a1a1b5);
        white-space: nowrap;
      }
      .gf-range-select {
        width: 215px;
        min-width: 190px;
        padding-top: 8px;
        padding-bottom: 8px;
        font-size: 12px;
      }
      .gf-pill-group {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .gf-actions-group {
        justify-content: flex-end;
      }
      /* Meta help tooltip */
      .gf-meta-wrap {
        position: relative;
      }
      .gf-meta-help-icon {
        display: inline-flex;
        align-items: center;
        margin-left: 3px;
        color: var(--hb-text-muted, rgba(161,161,181,0.7));
        cursor: help;
        &:hover { color: var(--hb-primary, #ffd8a9); }
      }
      .gf-meta-tooltip {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        width: 240px;
        background: var(--hb-dropdown-bg, #111);
        border: 1px solid rgba(var(--hb-primary-rgb, 255 216 169), 0.28);
        border-radius: 12px;
        padding: 12px 14px;
        z-index: 50;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25), var(--hb-card-shadow, none);
      }
      .gf-meta-tt-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--hb-primary, #ffd8a9);
        margin: 0 0 6px;
      }
      .gf-meta-tt-body {
        font-size: 11px;
        color: var(--hb-text-secondary, #a1a1b5);
        margin: 0;
        line-height: 1.5;
      }
      .gf-meta-tt-close {
        position: absolute;
        top: 8px;
        right: 8px;
        background: transparent;
        border: none;
        color: var(--hb-text-secondary, #a1a1b5);
        cursor: pointer;
        font-size: 10px;
        padding: 2px 4px;
        &:hover { color: var(--hb-text, #f5f5f5); }
      }
      .gf-pill {
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.08));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        font-size: 12px;
        padding: 4px 10px;
        cursor: pointer;
        transition: all 0.15s;
        &:hover {
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.3);
          color: var(--hb-text, #f5f5f5);
        }
        &.active {
          background: var(--hb-primary-dim, rgba(255, 216, 169, 0.12));
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.4);
          color: var(--hb-primary, #ffd8a9);
          font-weight: 600;
        }
      }
      .gf-type-btn {
        display: flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.08));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        font-size: 12px;
        padding: 4px 10px;
        cursor: pointer;
        transition: all 0.15s;
        &:hover {
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.3);
          color: var(--hb-text, #f5f5f5);
        }
        &.active {
          background: var(--hb-primary-dim, rgba(255, 216, 169, 0.12));
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.4);
          color: var(--hb-primary, #ffd8a9);
          font-weight: 600;
        }
      }
      .gf-exp-btn {
        display: flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.08));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        font-size: 12px;
        padding: 4px 10px;
        cursor: pointer;
        transition: all 0.15s;
        &:hover {
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.3);
          color: var(--hb-text, #f5f5f5);
        }
        &.active {
          background: var(--hb-primary-glow, rgba(255, 216, 169, 0.15));
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.5);
          color: var(--hb-primary, #ffd8a9);
        }
      }
      @media (max-width: 900px) {
        .gf-controls-right {
          width: 100%;
          justify-content: space-between;
          margin-left: 0;
        }
        .gf-range-wrap {
          flex: 1;
          min-width: 190px;
        }
        .gf-range-select {
          width: 100%;
        }
      }

      /* Goal panel */
      .gf-goal-panel {
        margin: 8px 20px 0;
        background: var(--hb-primary-subtle, rgba(255, 216, 169, 0.05));
        border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.2));
        border-radius: 12px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .gf-goal-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .gf-goal-label {
        font-size: 13px;
        color: var(--hb-text, #f5f5f5);
        flex: 1;
      }
      .gf-goal-chip {
        font-size: 12px;
        color: var(--hb-primary, #ffd8a9);
        background: var(--hb-primary-dim, rgba(255, 216, 169, 0.12));
        border-radius: 6px;
        padding: 2px 8px;
      }
      .gf-goal-input-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .gf-goal-input {
        flex: 1;
        background: var(--hb-input-bg, rgba(255, 255, 255, 0.05));
        border: 1px solid var(--hb-input-border, rgba(255, 255, 255, 0.12));
        border-radius: 8px;
        color: var(--hb-text, #f5f5f5);
        font-size: 13px;
        padding: 6px 10px;
        outline: none;
        &:focus {
          border-color: rgba(var(--hb-primary-rgb, 255 216 169), 0.4);
        }
      }
      .gf-goal-apply {
        background: var(--hb-primary-dim, rgba(255, 216, 169, 0.15));
        border: 1px solid rgba(var(--hb-primary-rgb, 255 216 169), 0.35);
        border-radius: 8px;
        color: var(--hb-primary, #ffd8a9);
        font-size: 12px;
        padding: 6px 14px;
        cursor: pointer;
        &:hover {
          background: var(--hb-primary-glow, rgba(255, 216, 169, 0.22));
        }
      }
      .gf-goal-clear {
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.1));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        padding: 6px 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        &:hover {
          color: var(--hb-danger, #f43f5e);
          border-color: var(--hb-danger-border, rgba(244, 63, 94, 0.3));
        }
      }

      /* Series toggles */
      .gf-series-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px 0;
        flex-wrap: wrap;
      }
      .gf-series-pill {
        display: flex;
        align-items: center;
        gap: 6px;
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.08));
        border-radius: 20px;
        color: var(--hb-text-secondary, #a1a1b5);
        font-size: 12px;
        padding: 4px 12px 4px 8px;
        cursor: pointer;
        transition: all 0.15s;
        opacity: 0.5;
        &.active {
          opacity: 1;
          border-color: var(--sc, var(--hb-border-strong, rgba(255, 255, 255, 0.2)));
          color: var(--hb-text, #f5f5f5);
        }
        &:hover {
          opacity: 1;
        }
      }
      .gf-series-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .gf-hint {
        font-size: 11px;
        color: var(--hb-text-muted, #4a4a4a);
        margin-left: auto;
      }
      .gf-close-detail {
        display: flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.08));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        font-size: 11px;
        padding: 3px 8px;
        cursor: pointer;
        margin-left: auto;
        &:hover {
          color: var(--hb-text, #f5f5f5);
          border-color: var(--hb-border-strong, rgba(255, 255, 255, 0.2));
        }
      }

      /* Chart */
      .gf-chart-wrap {
        position: relative;
        width: 100%;
        padding: 12px 16px 16px;
        box-sizing: border-box;
      }
      svg {
        width: 100%;
        display: block;
        overflow: visible;
      }

      /* Tooltip */
      .gf-tooltip {
        position: absolute;
        background: var(--hb-dropdown-bg, #0d0d0d);
        border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.28));
        border-radius: 11px;
        padding: 10px 14px;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s ease;
        z-index: 10;
        min-width: 175px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2), var(--hb-card-shadow, none);
        &.visible {
          opacity: 1;
        }
      }
      .gf-tt-mes {
        font-size: 11px;
        color: var(--hb-text-secondary, #a1a1b5);
        margin: 0 0 8px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .gf-tt-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;
        font-size: 12px;
        &:last-child {
          margin-bottom: 0;
        }
      }
      .gf-tt-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .gf-tt-lbl {
        color: var(--hb-text-secondary, #a1a1b5);
        flex: 1;
      }
      .gf-tt-val {
        color: var(--hb-text, #f5f5f5);
        font-variant-numeric: tabular-nums;
        font-weight: 600;
      }
      .gf-tt-sep {
        height: 1px;
        background: var(--hb-border, rgba(255, 255, 255, 0.07));
        margin: 6px 0;
      }

      /* Empty */
      .gf-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 48px 24px;
        gap: 8px;
        text-align: center;
      }
      .gf-empty-text {
        color: var(--hb-text-secondary, #a1a1b5);
        margin: 0;
        font-size: 14px;
      }
      .gf-empty-sub {
        color: var(--hb-text-muted, #4a4a4a);
        font-size: 12px;
      }

      /* Detail panel */
      .gf-detail-panel {
        margin: 8px 16px 16px;
        border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.18));
        border-radius: 16px;
        background: var(--hb-surface-active, #000);
        overflow: hidden;
      }
      .gf-detail-header {
        display: flex;
        align-items: center;
        padding: 14px 16px;
        border-bottom: 1px solid var(--hb-border, rgba(255, 255, 255, 0.06));
      }
      .gf-detail-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
      }
      .gf-detail-emoji {
        font-size: 16px;
      }
      .gf-detail-title {
        font-size: 15px;
        font-weight: 700;
        color: var(--hb-text, #f5f5f5);
      }
      .gf-hist-badge {
        font-size: 11px;
        color: var(--hb-text-secondary, #a1a1b5);
        background: var(--hb-surface-active, rgba(255, 255, 255, 0.06));
        border-radius: 6px;
        padding: 2px 7px;
      }
      .gf-detail-close {
        background: transparent;
        border: 1px solid var(--hb-border, rgba(255, 255, 255, 0.1));
        border-radius: 8px;
        color: var(--hb-text-secondary, #a1a1b5);
        padding: 5px 7px;
        cursor: pointer;
        display: flex;
        align-items: center;
        &:hover {
          color: var(--hb-text, #f5f5f5);
          border-color: var(--hb-border-strong, rgba(255, 255, 255, 0.25));
        }
      }
      .gf-detail-kpis {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        border-bottom: 1px solid var(--hb-border, rgba(255, 255, 255, 0.06));
      }
      .gf-kpi-cell {
        display: flex;
        flex-direction: column;
        padding: 14px 16px;
        border-right: 1px solid var(--hb-border, rgba(255, 255, 255, 0.06));
        &:last-child {
          border-right: none;
        }
      }
      .gf-kpi-val {
        font-size: 15px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .gf-kpi-lbl {
        font-size: 11px;
        color: var(--hb-text-secondary, #a1a1b5);
        margin-top: 2px;
      }
      .gf-hist-note {
        font-size: 12px;
        color: var(--hb-text-secondary, #a1a1b5);
        padding: 12px 16px;
        margin: 0;
      }
      .gf-tx-list {
        display: flex;
        flex-direction: column;
        max-height: 240px;
        overflow-y: auto;
      }
      .gf-tx-row {
        display: flex;
        align-items: center;
        padding: 10px 16px;
        border-bottom: 1px solid var(--hb-border, rgba(255, 255, 255, 0.04));
        gap: 12px;
        &:last-child {
          border-bottom: none;
        }
      }
      .gf-tx-info {
        flex: 1;
        min-width: 0;
      }
      .gf-tx-desc {
        font-size: 13px;
        color: var(--hb-text, #f5f5f5);
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .gf-tx-cat {
        font-size: 11px;
        color: var(--hb-text-secondary, #a1a1b5);
      }
      .gf-tx-monto {
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
    `,
  ],
})
export class GraficaFlujoComponent implements AfterViewInit, OnDestroy {
  @ViewChild('svgEl', { static: false }) svgRef!: ElementRef<SVGSVGElement>;
  @ViewChild('chartContainer', { static: false }) containerRef!: ElementRef<HTMLDivElement>;

  // ── Signal inputs ──────────────────────────────────────────────────────────
  transacciones = input<Transaccion[]>([]);
  moneda = input('MXN');
  altura = input(248);

  // ── UI state ───────────────────────────────────────────────────────────────
  activeRange = signal<TimeRange>('6M');
  activeChartType = signal<ChartType>('bars');
  activeSeries = signal<string[]>(['ingresos', 'gastos']);
  showGoalPanel = signal(false);
  showMetaHelp = signal(false);
  goalAmount = signal(0);
  selectedMonth = signal<number | null>(null);

  // Tooltip (plain props for mousemove perf)
  tooltipVisible = false;
  tooltipLeft = '0px';
  tooltipTop = '0px';
  tooltipMes = '';
  tooltipRows: { key: string; color: string; label: string; val: number }[] = [];
  tooltipBalance: number | null = null;
  tooltipVsMeta: number | null = null;

  goalInput = '';

  // ── Computed ───────────────────────────────────────────────────────────────
  private allData = computed<PuntoFlujo[]>(() => this.buildFullDataset());

  chartData = computed<PuntoFlujo[]>(() => {
    const data = this.allData();
    const range = this.activeRange();
    if (range === 'todo' || data.length === 0) return data;
    const months = range === '3M' ? 3 : range === '6M' ? 6 : 12;
    return data.slice(-months);
  });

  totalMonthCount = computed(() => this.allData().length);

  selectedMonthPoint = computed<PuntoFlujo | null>(() => {
    const sm = this.selectedMonth();
    if (sm === null) return null;
    return this.chartData().find((p) => p.yearMonth === sm) ?? null;
  });

  selectedMonthTransactions = computed<Transaccion[]>(() => {
    const sm = this.selectedMonth();
    if (sm === null) return [];
    return this.transacciones().filter((t) => toYearMonth(parseLocalDate(t.fecha)) === sm);
  });

  isHistoricalMonth = computed<boolean>(() => {
    const sm = this.selectedMonth();
    if (sm === null) return false;
    const txYMs = new Set(this.transacciones().map((t) => toYearMonth(parseLocalDate(t.fecha))));
    return !txYMs.has(sm);
  });

  // ── Config ─────────────────────────────────────────────────────────────────
  readonly ranges: { val: TimeRange; label: string }[] = [
    { val: '3M', label: 'Últimos 3 meses' },
    { val: '6M', label: 'Últimos 6 meses' },
    { val: '1A', label: 'Últimos 12 meses' },
    { val: 'todo', label: 'Todo el historial' },
  ];

  readonly chartTypes: { val: ChartType; label: string; icon: string }[] = [
    { val: 'bars', label: 'Barras', icon: 'bar-chart-2' },
  ];

  readonly seriesDefs = computed(() => {
    this.themeService.theme(); // track theme to update dot colors
    const colors = this.getChartColors();
    return [
      { key: 'ingresos', label: 'Ingresos', color: colors.ingresos },
      { key: 'gastos', label: 'Gastos', color: colors.gastos },
    ];
  });

  // ── Internals ──────────────────────────────────────────────────────────────
  private uid = 'hb-' + Math.random().toString(36).slice(2, 7);
  private cdr = inject(ChangeDetectorRef);
  private themeService = inject(ThemeService);
  private resizeObs!: ResizeObserver;
  private rendered = false;

  constructor() {
    effect(() => {
      // Declare all signals we need to re-render on
      this.chartData();
      this.activeChartType();
      this.activeSeries();
      this.goalAmount();
      this.selectedMonth();
      if (this.rendered) setTimeout(() => this.renderChart(), 0);
    });

    effect(() => {
      this.themeService.theme(); // re-render when theme changes
      if (this.rendered) setTimeout(() => this.renderChart(), 0);
    });
  }

  private getChartColors() {
    const s = getComputedStyle(document.documentElement);
    const primary = s.getPropertyValue('--hb-primary').trim() || '#FFD8A9';
    const primaryRgb = s.getPropertyValue('--hb-primary-rgb').trim() || '255, 216, 169';
    const textSecondary = s.getPropertyValue('--hb-text-secondary').trim() || '#A1A1B5';
    const border = s.getPropertyValue('--hb-border').trim() || 'rgba(255,255,255,0.06)';
    const borderStrong = s.getPropertyValue('--hb-border-strong').trim() || 'rgba(255,255,255,0.20)';
    return {
      ingresos: '#10B981',
      gastos: '#F43F5E',
      ahorro: primary,
      primary,
      primaryRgb,
      textSecondary,
      grid: border,
      gridStrong: borderStrong,
      axisLine: border,
      hoverLine: `rgba(${primaryRgb}, 0.35)`,
      goalStroke: primary,
      goalBadgeFill: `rgba(${primaryRgb}, 0.12)`,
      goalBadgeStroke: `rgba(${primaryRgb}, 0.35)`,
    };
  }

  ngAfterViewInit(): void {
    this.rendered = true;
    if (this.chartData().length) this.renderChart();

    this.resizeObs = new ResizeObserver(() => {
      if (this.rendered && this.chartData().length) this.renderChart();
    });
    if (this.containerRef) this.resizeObs.observe(this.containerRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.resizeObs?.disconnect();
  }

  // ── UI actions ─────────────────────────────────────────────────────────────
  setRange(r: TimeRange): void {
    this.activeRange.set(r);
    this.selectedMonth.set(null);
  }

  setChartType(t: ChartType): void {
    this.activeChartType.set(t);
  }

  toggleSeries(key: string): void {
    const cur = this.activeSeries();
    if (cur.includes(key)) {
      if (cur.length === 1) return; // min 1 active
      this.activeSeries.set(cur.filter((k) => k !== key));
    } else {
      this.activeSeries.set([...cur, key]);
    }
  }

  toggleGoalPanel(): void {
    this.showGoalPanel.update((v) => !v);
  }

  toggleMetaHelp(): void {
    this.showMetaHelp.update((v) => !v);
  }

  applyGoal(): void {
    const v = parseFloat(this.goalInput.replace(/,/g, ''));
    this.goalAmount.set(!isNaN(v) && v > 0 ? v : 0);
  }

  clearGoal(): void {
    this.goalAmount.set(0);
    this.goalInput = '';
  }

  selectMonth(ym: number | null): void {
    this.selectedMonth.update((cur) => (cur === ym ? null : ym));
  }

  seriesActive(key: string): boolean {
    return this.activeSeries().includes(key);
  }

  // ── Formatting ─────────────────────────────────────────────────────────────
  formatCurrency(v: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: this.moneda() || 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(v);
  }

  // ── Dataset building ───────────────────────────────────────────────────────
  private buildFullDataset(): PuntoFlujo[] {
    const txs = this.transacciones();

    const byYM = new Map<number, { ing: number; gas: number }>();
    for (const t of txs) {
      const ym = toYearMonth(parseLocalDate(t.fecha));
      const cur = byYM.get(ym) ?? { ing: 0, gas: 0 };
      if (t.monto > 0) cur.ing += t.monto;
      else cur.gas += Math.abs(t.monto);
      byYM.set(ym, cur);
    }

    const txPoints: PuntoFlujo[] = Array.from(byYM.entries())
      .sort(([a], [b]) => a - b)
      .map(([ym, { ing, gas }]) => ({
        yearMonth: ym,
        mes: ymLabel(ym),
        ingresos: Math.round(ing),
        gastos: Math.round(gas),
        ahorro: Math.round(ing - gas),
      }));

    return txPoints;
  }

  // ── D3 rendering ───────────────────────────────────────────────────────────
  private renderChart(): void {
    if (!this.svgRef || !this.containerRef) return;
    const svgEl = this.svgRef.nativeElement;
    const containerEl = this.containerRef.nativeElement;
    const data = this.chartData();
    if (!data.length) return;

    const colors = this.getChartColors();

    select(svgEl).selectAll('*').remove();

    const totalW = containerEl.clientWidth || 600;
    const totalH = this.altura();
    const M = MARGIN;
    const W = totalW - M.left - M.right;
    const H = totalH - M.top - M.bottom;
    if (W <= 0 || H <= 0) return;

    const svg = select(svgEl).attr('width', totalW).attr('height', totalH);

    const defs = svg.append('defs');
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    // Clip path
    defs
      .append('clipPath')
      .attr('id', `${this.uid}-clip`)
      .append('rect')
      .attr('width', W)
      .attr('height', H);

    // Gradients
    const seriesColors: Record<string, string> = {
      ingresos: colors.ingresos,
      gastos: colors.gastos,
      ahorro: colors.ahorro,
    };
    for (const key of Object.keys(seriesColors)) {
      const color = seriesColors[key];
      const grad = defs
        .append('linearGradient')
        .attr('id', `${this.uid}-grad-${key}`)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', 0.26);
      grad
        .append('stop')
        .attr('offset', '100%')
        .attr('stop-color', color)
        .attr('stop-opacity', 0.02);
    }

    // Y scale
    const activeSer = this.activeSeries();
    const allVals = data.flatMap((p) => activeSer.map((k) => p[k as keyof PuntoFlujo] as number));
    const goal = this.goalAmount();
    const yMin = Math.min(0, min(allVals) ?? 0);
    const yMax = Math.max(max(allVals) ?? 0, goal > 0 ? goal : 0);
    const yScale = scaleLinear()
      .domain([yMin * (yMin < 0 ? 1.2 : 1), yMax * 1.18])
      .range([H, 0])
      .nice();

    // Grid
    g.selectAll<SVGLineElement, number>('line.gh')
      .data(yScale.ticks(5))
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', W)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', colors.grid)
      .attr('stroke-dasharray', '4 4');

    // Render by chart type
    const selMonth = this.selectedMonth();
    let xCenters: number[];
    if (this.activeChartType() === 'area') {
      xCenters = this.renderArea(g, data, W, H, yScale, selMonth, seriesColors);
    } else {
      xCenters = this.renderBars(g, data, W, H, yScale, selMonth, seriesColors);
    }

    // X axis labels (custom — works for all scale types)
    g.append('line')
      .attr('x1', 0)
      .attr('x2', W)
      .attr('y1', H)
      .attr('y2', H)
      .attr('stroke', colors.axisLine);
    data.forEach((p, i) => {
      g.append('text')
        .attr('x', xCenters[i])
        .attr('y', H + 22)
        .attr('text-anchor', 'middle')
        .attr('fill', colors.textSecondary)
        .style('font-size', '11px')
        .text(p.mes);
    });

    // Y axis
    g.append('g')
      .call(
        axisLeft(yScale)
          .ticks(5)
          .tickSize(0)
          .tickFormat((v) => {
            const n = +v;
            if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
            if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
            return `${n}`;
          }),
      )
      .call((ax) => ax.select('.domain').remove())
      .call((ax) =>
        ax.selectAll('text').attr('fill', colors.textSecondary).attr('dx', '-4px').style('font-size', '11px'),
      );

    // Zero line when yMin < 0
    if (yMin < 0) {
      g.append('line')
        .attr('x1', 0)
        .attr('x2', W)
        .attr('y1', yScale(0))
        .attr('y2', yScale(0))
        .attr('stroke', colors.gridStrong)
        .attr('stroke-dasharray', '4 4');
    }

    // Goal line
    if (goal > 0) {
      const gy = yScale(goal);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', W)
        .attr('y1', gy)
        .attr('y2', gy)
        .attr('stroke', colors.goalStroke)
        .attr('stroke-dasharray', '6 4')
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.7);
      // Badge
      const badge = g.append('g').attr('transform', `translate(${W - 4},${gy - 11})`);
      badge
        .append('rect')
        .attr('x', -72)
        .attr('y', 0)
        .attr('width', 68)
        .attr('height', 18)
        .attr('rx', 6)
        .attr('fill', colors.goalBadgeFill)
        .attr('stroke', colors.goalBadgeStroke)
        .attr('stroke-width', 1);
      badge
        .append('text')
        .attr('x', -8)
        .attr('y', 13)
        .attr('text-anchor', 'end')
        .attr('fill', colors.primary)
        .style('font-size', '10px')
        .style('font-weight', '600')
        .text(`Meta: ${this.formatCurrency(goal)}`);
    }

    // Hover overlay
    this.addOverlay(g, data, xCenters, W, H, colors.hoverLine);
  }

  private renderArea(
    g: Selection<SVGGElement, unknown, null, undefined>,
    data: PuntoFlujo[],
    W: number,
    H: number,
    yScale: ScaleLinear<number, number>,
    selMonth: number | null,
    seriesColors: Record<string, string>,
  ): number[] {
    // Con un solo punto no hay camino para area/line — renderizar como barras centradas
    if (data.length <= 1) {
      return this.renderBars(g, data, W, H, yScale, selMonth, seriesColors);
    }

    const xScale = scalePoint<string>()
      .domain(data.map((d) => d.mes))
      .range([0, W])
      .padding(0.3);

    const xCenters = data.map((d) => xScale(d.mes)!);
    const series = this.activeSeries();

    for (const key of ['ingresos', 'gastos', 'ahorro'] as const) {
      if (!series.includes(key)) continue;
      const color = seriesColors[key];

      const areaGen = area<PuntoFlujo>()
        .x((d) => xScale(d.mes)!)
        .y0(yScale(0))
        .y1((d) => yScale(d[key]))
        .curve(curveCatmullRom.alpha(0.5));
      const lineGen = line<PuntoFlujo>()
        .x((d) => xScale(d.mes)!)
        .y((d) => yScale(d[key]))
        .curve(curveCatmullRom.alpha(0.5));

      const clipG = g.append('g').attr('clip-path', `url(#${this.uid}-clip)`);
      clipG
        .append('path')
        .datum(data)
        .attr('d', areaGen)
        .attr('fill', `url(#${this.uid}-grad-${key})`);
      clipG
        .append('path')
        .datum(data)
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round');

      g.selectAll<SVGCircleElement, PuntoFlujo>(`.dot-${key}`)
        .data(data)
        .enter()
        .append('circle')
        .attr('class', `dot-${key}`)
        .attr('cx', (d) => xScale(d.mes)!)
        .attr('cy', (d) => yScale(d[key]))
        .attr('r', 3.5)
        .attr('fill', color)
        .attr('stroke', '#000')
        .attr('stroke-width', 1.5)
        .attr('opacity', (d) => (selMonth === null || d.yearMonth === selMonth ? 1 : 0.28));
    }

    return xCenters;
  }

  private renderBars(
    g: Selection<SVGGElement, unknown, null, undefined>,
    data: PuntoFlujo[],
    W: number,
    H: number,
    yScale: ScaleLinear<number, number>,
    selMonth: number | null,
    seriesColors: Record<string, string>,
  ): number[] {
    const series = this.activeSeries();
    const xOuter = scaleBand<string>()
      .domain(data.map((d) => d.mes))
      .range([0, W])
      .padding(0.25);
    const xInner = scaleBand<string>().domain(series).range([0, xOuter.bandwidth()]).padding(0.1);

    const xCenters = data.map((d) => (xOuter(d.mes) ?? 0) + xOuter.bandwidth() / 2);

    for (const p of data) {
      const baseX = xOuter(p.mes)!;
      const opacity = selMonth === null || p.yearMonth === selMonth ? 0.85 : 0.22;
      for (const key of series) {
        const val = p[key as keyof PuntoFlujo] as number;
        const bx = baseX + (xInner(key) ?? 0);
        const by = yScale(Math.max(0, val));
        const bH = Math.abs(yScale(val) - yScale(0));
        g.append('rect')
          .attr('x', bx)
          .attr('y', by)
          .attr('width', xInner.bandwidth())
          .attr('height', bH)
          .attr('rx', 3)
          .attr('fill', seriesColors[key])
          .attr('opacity', opacity);
      }
    }
    return xCenters;
  }

  private renderStacked(
    g: Selection<SVGGElement, unknown, null, undefined>,
    data: PuntoFlujo[],
    W: number,
    H: number,
    yScale: ScaleLinear<number, number>,
    selMonth: number | null,
  ): number[] {
    const xScale = scaleBand<string>()
      .domain(data.map((d) => d.mes))
      .range([0, W])
      .padding(0.25);
    const bw = xScale.bandwidth();
    const xCenters = data.map((d) => (xScale(d.mes) ?? 0) + bw / 2);
    const series = this.activeSeries();

    for (const p of data) {
      const bx = xScale(p.mes)!;
      const opacity = selMonth === null || p.yearMonth === selMonth ? 1 : 0.22;
      const gastos = series.includes('gastos') ? p.gastos : 0;
      const ahorro = series.includes('ahorro') ? Math.max(0, p.ahorro) : 0;
      const deficit = p.ahorro < 0;

      if (!deficit) {
        // Clip for rounded corners
        const clipId = `${this.uid}-sb-${p.yearMonth}`;
        const topY = yScale(gastos + ahorro);
        const height = yScale(0) - topY;
        defs_append(g, clipId, bx, topY, bw, height);

        if (gastos > 0 && series.includes('gastos')) {
          const gh = yScale(0) - yScale(gastos);
          g.append('rect')
            .attr('x', bx)
            .attr('y', yScale(gastos))
            .attr('width', bw)
            .attr('height', gh)
            .attr('fill', COLORS['gastos'])
            .attr('clip-path', `url(#${clipId})`)
            .attr('opacity', opacity);
        }
        if (ahorro > 0 && series.includes('ahorro')) {
          const ah = yScale(gastos) - yScale(gastos + ahorro);
          g.append('rect')
            .attr('x', bx)
            .attr('y', yScale(gastos + ahorro))
            .attr('width', bw)
            .attr('height', ah)
            .attr('fill', COLORS['ahorro'])
            .attr('clip-path', `url(#${clipId})`)
            .attr('opacity', opacity);
        }
        if (series.includes('ingresos') && p.ingresos > 0) {
          g.append('line')
            .attr('x1', bx)
            .attr('x2', bx + bw)
            .attr('y1', yScale(p.ingresos))
            .attr('y2', yScale(p.ingresos))
            .attr('stroke', COLORS['ingresos'])
            .attr('stroke-width', 1.5)
            .attr('stroke-dasharray', '4 3')
            .attr('opacity', opacity);
        }
      } else {
        // Deficit: full bar in red + green income line
        const ing = p.ingresos;
        if (ing > 0) {
          const clipId = `${this.uid}-def-${p.yearMonth}`;
          defs_append(g, clipId, bx, yScale(ing), bw, yScale(0) - yScale(ing));
          g.append('rect')
            .attr('x', bx)
            .attr('y', yScale(ing))
            .attr('width', bw)
            .attr('height', yScale(0) - yScale(ing))
            .attr('fill', COLORS['gastos'])
            .attr('clip-path', `url(#${clipId})`)
            .attr('opacity', opacity);
          g.append('line')
            .attr('x1', bx)
            .attr('x2', bx + bw)
            .attr('y1', yScale(p.ingresos))
            .attr('y2', yScale(p.ingresos))
            .attr('stroke', COLORS['ingresos'])
            .attr('stroke-width', 1.5)
            .attr('stroke-dasharray', '4 3')
            .attr('opacity', opacity * 0.8);
        }
      }
    }

    return xCenters;
  }

  private addOverlay(
    g: Selection<SVGGElement, unknown, null, undefined>,
    data: PuntoFlujo[],
    xCenters: number[],
    W: number,
    H: number,
    hoverLineColor: string,
  ): void {
    const hoverLine = g
      .append('line')
      .attr('stroke', hoverLineColor)
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '4 3')
      .attr('y1', 0)
      .attr('y2', H)
      .attr('opacity', 0);

    const containerEl = this.containerRef.nativeElement;

    g.append('rect')
      .attr('width', W)
      .attr('height', H)
      .attr('fill', 'transparent')
      .style('cursor', 'pointer')
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = pointer(event);
        let idx = 0,
          minDist = Infinity;
        xCenters.forEach((cx, i) => {
          const dist = Math.abs(cx - mx);
          if (dist < minDist) {
            minDist = dist;
            idx = i;
          }
        });
        const p = data[idx];
        if (!p) return;

        hoverLine.attr('x1', xCenters[idx]).attr('x2', xCenters[idx]).attr('opacity', 1);

        this.tooltipMes = p.mes;
        this.tooltipRows = this.seriesDefs()
          .filter((s) => this.activeSeries().includes(s.key))
          .map((s) => ({ ...s, val: p[s.key as keyof PuntoFlujo] as number }));
        this.tooltipVsMeta = this.goalAmount() > 0 ? p.ahorro - this.goalAmount() : null;
        this.tooltipVisible = true;

        const crect = containerEl.getBoundingClientRect();
        let left = event.clientX - crect.left + 16;
        if (left + 210 > crect.width) left = event.clientX - crect.left - 218;
        const top = Math.max(0, event.clientY - crect.top - 90);
        this.tooltipLeft = `${left}px`;
        this.tooltipTop = `${top}px`;
        this.cdr.markForCheck();
      })
      .on('click', (event: MouseEvent) => {
        const [mx] = pointer(event);
        let idx = 0,
          minDist = Infinity;
        xCenters.forEach((cx, i) => {
          const dist = Math.abs(cx - mx);
          if (dist < minDist) {
            minDist = dist;
            idx = i;
          }
        });
        const p = data[idx];
        if (p) {
          this.selectMonth(p.yearMonth);
          this.cdr.markForCheck();
        }
      })
      .on('mouseleave', () => {
        hoverLine.attr('opacity', 0);
        this.tooltipVisible = false;
        this.cdr.markForCheck();
      });
  }

  // ── Export Image (PNG) ─────────────────────────────────────────────────────
  async exportImage(): Promise<void> {
    const svgEl = this.svgRef?.nativeElement;
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgBlob = new Blob([serializer.serializeToString(svgEl)], { type: 'image/svg+xml' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.src = svgUrl;
    await new Promise<void>((res) => {
      img.onload = () => res();
    });

    // Load HoneyBalance logo
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    await new Promise<void>((res) => {
      logoImg.onload = () => res();
      logoImg.onerror = () => res();
      logoImg.src = '/logo.webp';
    });

    const data = this.chartData();
    const canvasW = 1200;
    const headerH = 100;
    const kpiH = 80;
    const chartH = 300;
    const tableH = 36 + data.length * 28 + 40;
    const footerH = 40;
    const canvasH = headerH + kpiH + chartH + tableH + footerH + 48;
    const dpr = Math.max(window.devicePixelRatio ?? 1, 2);

    const canvas = document.createElement('canvas');
    canvas.width = canvasW * dpr;
    canvas.height = canvasH * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, canvasW, canvasH);
    const topGrad = ctx.createLinearGradient(0, 0, canvasW, 0);
    topGrad.addColorStop(0, 'rgba(255,216,169,0.06)');
    topGrad.addColorStop(0.5, 'rgba(255,216,169,0.15)');
    topGrad.addColorStop(1, 'rgba(255,216,169,0.06)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, canvasW, 4);

    // Header: logo + title
    let y = 34;
    const lh = 44;
    let textX = 40;
    if (logoImg.naturalWidth && logoImg.naturalHeight) {
      const lw = Math.round((logoImg.naturalWidth / logoImg.naturalHeight) * lh);
      ctx.drawImage(logoImg, 40, 8, lw, lh);
      textX = 40 + lw + 14;
    }
    ctx.fillStyle = '#FFD8A9';
    ctx.font = 'bold 20px system-ui';
    ctx.fillText('HoneyBalance — Reporte de Flujo Financiero', textX, y);
    ctx.fillStyle = '#A1A1B5';
    ctx.font = '13px system-ui';
    ctx.fillText(
      `Generado: ${new Date().toLocaleString('es-MX')} · Moneda: ${this.moneda()}`,
      textX,
      y + 22,
    );

    y += 56;
    ctx.strokeStyle = 'rgba(255,216,169,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(canvasW - 40, y);
    ctx.stroke();
    y += 20;

    // KPIs
    const totalIng = data.reduce((s, p) => s + p.ingresos, 0);
    const totalGas = data.reduce((s, p) => s + p.gastos, 0);
    const totalAho = data.reduce((s, p) => s + p.ahorro, 0);
    const tasaAho = totalIng > 0 ? ((totalAho / totalIng) * 100).toFixed(1) : '0.0';
    const kpis = [
      { l: 'Ingresos Totales', v: this.formatCurrency(totalIng), c: COLORS['ingresos'] },
      { l: 'Gastos Totales', v: this.formatCurrency(totalGas), c: COLORS['gastos'] },
      { l: 'Ahorro Neto', v: this.formatCurrency(totalAho), c: COLORS['ahorro'] },
      { l: 'Tasa de Ahorro', v: `${tasaAho}%`, c: '#A1A1B5' },
    ];
    const kpiW = (canvasW - 80) / kpis.length;
    kpis.forEach(({ l, v, c }, i) => {
      const kx = 40 + i * kpiW;
      ctx.fillStyle = c;
      ctx.font = 'bold 18px system-ui';
      ctx.fillText(v, kx, y + 20);
      ctx.fillStyle = '#A1A1B5';
      ctx.font = '12px system-ui';
      ctx.fillText(l, kx, y + 40);
    });
    y += kpiH;

    // Chart
    ctx.drawImage(img, 40, y, canvasW - 80, chartH);
    y += chartH + 24;
    URL.revokeObjectURL(svgUrl);

    // Table header
    const cols = ['Mes', 'Ingresos', 'Gastos', 'Ahorro', 'Tasa', 'Estado'];
    const cW = [
      (canvasW - 80) * 0.16,
      (canvasW - 80) * 0.2,
      (canvasW - 80) * 0.2,
      (canvasW - 80) * 0.18,
      (canvasW - 80) * 0.12,
      (canvasW - 80) * 0.14,
    ];
    ctx.fillStyle = 'rgba(255,216,169,0.08)';
    ctx.fillRect(40, y, canvasW - 80, 32);
    ctx.fillStyle = '#FFD8A9';
    ctx.font = 'bold 12px system-ui';
    let cx = 40;
    cols.forEach((c, i) => {
      ctx.fillText(c, cx + 8, y + 21);
      cx += cW[i];
    });
    y += 36;

    data.forEach((p, ri) => {
      const tasa = p.ingresos > 0 ? ((p.ahorro / p.ingresos) * 100).toFixed(1) : '0.0';
      const estado = p.ahorro >= 0 ? '✓ Superávit' : '✗ Déficit';
      const row = [
        p.mes,
        this.formatCurrency(p.ingresos),
        this.formatCurrency(p.gastos),
        this.formatCurrency(p.ahorro),
        `${tasa}%`,
        estado,
      ];
      cx = 40;
      if (ri % 2 === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fillRect(40, y, canvasW - 80, 28);
      }
      ctx.font = '12px system-ui';
      row.forEach((cell, i) => {
        ctx.fillStyle = i === 3 ? (p.ahorro >= 0 ? COLORS['ahorro'] : COLORS['gastos']) : '#D0D0D0';
        ctx.fillText(cell, cx + 8, y + 19);
        cx += cW[i];
      });
      y += 28;
    });

    // Totals row
    const totalTasa = totalIng > 0 ? ((totalAho / totalIng) * 100).toFixed(1) : '0.0';
    ctx.fillStyle = 'rgba(255,216,169,0.12)';
    ctx.fillRect(40, y, canvasW - 80, 32);
    ctx.fillStyle = '#FFD8A9';
    ctx.font = 'bold 12px system-ui';
    cx = 40;
    [
      ' TOTAL',
      this.formatCurrency(totalIng),
      this.formatCurrency(totalGas),
      this.formatCurrency(totalAho),
      `${totalTasa}%`,
      '',
    ].forEach((cell, i) => {
      ctx.fillText(cell, cx + 8, y + 21);
      cx += cW[i];
    });
    y += 40;

    // Footer
    ctx.fillStyle = '#4A4A4A';
    ctx.font = '11px system-ui';
    ctx.fillText('Generado por HoneyBalance · Solo para uso privado', 40, y + 14);

    // Descargar como imagen PNG
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `HoneyBalance_Reporte_${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }
}

// ── Module-level helper (avoids `this` in D3 closures) ───────────────────────
function defs_append(
  g: Selection<SVGGElement, unknown, null, undefined>,
  clipId: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  // We need access to the parent <defs> — append a local clipPath to the parent SVG
  const svgNode = g.node()?.ownerSVGElement;
  if (!svgNode) return;
  const svgSel = select<SVGSVGElement, unknown>(svgNode);
  let defsEl = svgSel.select<SVGDefsElement>('defs');
  if (defsEl.empty()) defsEl = svgSel.insert('defs', ':first-child');
  defsEl
    .append('clipPath')
    .attr('id', clipId)
    .append('rect')
    .attr('x', x)
    .attr('y', y)
    .attr('width', w)
    .attr('height', Math.max(0, h))
    .attr('rx', 5);
}
