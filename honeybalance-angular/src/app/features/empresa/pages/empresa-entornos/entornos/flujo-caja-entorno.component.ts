import { Component, signal, computed, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService } from '../../../services/empresa-config.service';

interface CategoriaFlujo {
  nombre: string;
  valores: number[];
}

const MESES_LABELS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];
const PERIODOS_OPS = [3, 6, 9, 12];

@Component({
  selector: 'app-flujo-caja-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fc-page">
      <!-- ① Cabecera -->
      <div class="fc-page-header">
        <div class="fc-module-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            width="22"
            height="22"
          >
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
        </div>
        <div>
          <h2 class="fc-module-title">Flujo de Caja Empresarial</h2>
          <p class="fc-module-sub">Proyección mensual de ingresos, egresos y saldo disponible</p>
        </div>
      </div>

      <!-- ② Banner -->
      <div class="fc-info-banner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="15"
          height="15"
          class="fc-banner-icon"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span
          >Ingresa tus categorías de <strong>ingresos y egresos por mes</strong>. El saldo
          proyectado se calcula automáticamente y se alerta si es negativo.</span
        >
      </div>

      @if (!mostrarResultado()) {
        <!-- ③ Parámetros globales -->
        <div class="fc-params-card">
        <div class="fc-row-4">
          <div class="fc-field">
            <label class="fc-label">Saldo inicial</label>
            <div class="fc-input-prefix">
              <span class="fc-prefix">$</span>
              <input
                class="fc-input fc-input--prefixed"
                [(ngModel)]="saldoInicial"
                type="number"
                placeholder="0"
              />
            </div>
          </div>
          <div class="fc-field">
            <label class="fc-label">Períodos (meses)</label>
            <select class="fc-input" [(ngModel)]="periodos" (ngModelChange)="onPeriodosChange()">
              @for (p of periodosOps; track p) {
                <option [value]="p">{{ p }} meses</option>
              }
            </select>
          </div>
          <div class="fc-field">
            <label class="fc-label">Mes base</label>
            <select class="fc-input" [(ngModel)]="mesBase">
              @for (m of mesesLabels; track m; let i = $index) {
                <option [value]="i">{{ m }}</option>
              }
            </select>
          </div>
          <div class="fc-field">
            <label class="fc-label">Año base</label>
            <input
              class="fc-input"
              [(ngModel)]="anioBase"
              type="number"
              min="2020"
              max="2099"
              placeholder="2026"
            />
          </div>
        </div>
      </div>

      <!-- ④ Ingresos y Egresos -->
      <div class="fc-sections">
        <!-- Ingresos -->
        <div class="fc-cat-section">
          <div class="fc-cat-section-header">
            <span class="fc-cat-section-title fc-cat-section-title--ing">Ingresos</span>
            <button
              class="fc-btn-add-cat fc-btn-add-cat--ing"
              (click)="agregarCategoria('ingresos')"
            >
              + Categoría
            </button>
          </div>

          <!-- Encabezados columnas -->
          <div class="fc-matrix-head">
            <span class="fc-matrix-cat-col">Categoría</span>
            @for (label of colLabels(); track label) {
              <span class="fc-matrix-month">{{ label }}</span>
            }
            <span style="width:28px"></span>
          </div>

          @for (cat of ingresos(); track $index; let ci = $index) {
            <div class="fc-matrix-row">
              <input
                class="fc-input fc-cat-name"
                [(ngModel)]="cat.nombre"
                placeholder="Categoría"
              />
              @for (v of cat.valores; track $index; let vi = $index) {
                <input
                  class="fc-input fc-month-val"
                  [(ngModel)]="cat.valores[vi]"
                  type="number"
                  min="0"
                  placeholder="0"
                />
              }
              <button
                class="fc-btn-del-cat"
                (click)="eliminarCategoria('ingresos', ci)"
                title="Eliminar"
              >
                ×
              </button>
            </div>
          }
        </div>

        <!-- Egresos -->
        <div class="fc-cat-section">
          <div class="fc-cat-section-header">
            <span class="fc-cat-section-title fc-cat-section-title--eg">Egresos</span>
            <button class="fc-btn-add-cat fc-btn-add-cat--eg" (click)="agregarCategoria('egresos')">
              + Categoría
            </button>
          </div>

          <div class="fc-matrix-head">
            <span class="fc-matrix-cat-col">Categoría</span>
            @for (label of colLabels(); track label) {
              <span class="fc-matrix-month">{{ label }}</span>
            }
            <span style="width:28px"></span>
          </div>

          @for (cat of egresos(); track $index; let ci = $index) {
            <div class="fc-matrix-row">
              <input
                class="fc-input fc-cat-name"
                [(ngModel)]="cat.nombre"
                placeholder="Categoría"
              />
              @for (v of cat.valores; track $index; let vi = $index) {
                <input
                  class="fc-input fc-month-val"
                  [(ngModel)]="cat.valores[vi]"
                  type="number"
                  min="0"
                  placeholder="0"
                />
              }
              <button
                class="fc-btn-del-cat"
                (click)="eliminarCategoria('egresos', ci)"
                title="Eliminar"
              >
                ×
              </button>
            </div>
          }
        </div>
      </div>

      <button class="fc-btn-calc" (click)="proyectar()">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="16"
          height="16"
        >
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="10" x2="10" y2="10" />
          <line x1="14" y1="10" x2="16" y2="10" />
          <line x1="8" y1="14" x2="10" y2="14" />
          <line x1="14" y1="14" x2="16" y2="14" />
          <line x1="8" y1="18" x2="10" y2="18" />
          <line x1="14" y1="18" x2="16" y2="18" />
        </svg>
        Proyectar flujo de caja
      </button>
      }

      <!-- ⑤ Tabla de resultados -->
      @if (mostrarResultado()) {
        <div class="fc-resultado">
          <div class="fc-res-actions">
            <button class="fc-btn-back" (click)="volverAEditar()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Editar información
            </button>
          </div>
          <div class="fc-res-kpis">
            <div class="fc-res-kpi fc-res-kpi--ing">
              <span>Total ingresos</span>
              <strong>{{ formatMoney(totalIngresos()) }}</strong>
            </div>
            <div class="fc-res-kpi fc-res-kpi--eg">
              <span>Total egresos</span>
              <strong>{{ formatMoney(totalEgresos()) }}</strong>
            </div>
            <div
              class="fc-res-kpi"
              [class.fc-res-kpi--pos]="saldoFinal() >= 0"
              [class.fc-res-kpi--neg]="saldoFinal() < 0"
            >
              <span>Saldo final</span>
              <strong>{{ formatMoney(saldoFinal()) }}</strong>
            </div>
          </div>

          <div class="fc-table-wrap">
            <table class="fc-table">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th>Ingresos</th>
                  <th>Egresos</th>
                  <th>Neto</th>
                  <th>Saldo acum.</th>
                </tr>
              </thead>
              <tbody>
                @for (fila of filas(); track fila.label) {
                  <tr [class.fc-row-neg]="fila.neto < 0">
                    <td class="fc-td-mes">{{ fila.label }}</td>
                    <td class="fc-td-ing">{{ formatMoney(fila.ingresos) }}</td>
                    <td class="fc-td-eg">{{ formatMoney(fila.egresos) }}</td>
                    <td [class.fc-td-pos]="fila.neto >= 0" [class.fc-td-neg]="fila.neto < 0">
                      {{ (fila.neto >= 0 ? '+' : '') + formatMoney(fila.neto) }}
                    </td>
                    <td [class.fc-td-neg]="fila.saldo < 0">{{ formatMoney(fila.saldo) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .fc-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
        margin: 0 auto;
        padding: 24px 0;
      }

      /* Cabecera */
      .fc-page-header {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .fc-module-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        flex-shrink: 0;
        background: rgba(6, 182, 212, 0.12);
        border: 1px solid rgba(6, 182, 212, 0.25);
        color: #06b6d4;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .fc-module-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .fc-module-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
        line-height: 1.5;
      }

      /* Banner */
      .fc-info-banner {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 16px;
        border-radius: 10px;
        background: rgba(var(--hb-primary-rgb), 0.05);
        border: 1px solid rgba(var(--hb-primary-rgb), 0.15);
        font-size: 13px;
        color: var(--hb-e-text-sec);
        line-height: 1.5;
        strong {
          color: var(--hb-e-text);
        }
      }
      .fc-banner-icon {
        color: var(--hb-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* Parámetros */
      .fc-params-card {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 18px 20px;
      }
      .fc-row-4 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr;
        gap: 14px;
      }
      .fc-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .fc-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--hb-e-text-muted);
      }
      .fc-input {
        padding: 12px 16px;
        border-radius: 10px;
        border: 1px solid var(--hb-e-border);
        background: var(--hb-e-surface-active);
        color: var(--hb-e-text);
        font-size: 14px;
        font-family: 'Inter', sans-serif;
        outline: none;
        width: 100%;
        box-sizing: border-box;
        transition:
          border-color 200ms ease,
          box-shadow 200ms ease,
          background 200ms ease;
        &:focus {
          border-color: rgba(6, 182, 212, 0.5);
          box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.08);
        }
        &::placeholder {
          color: var(--hb-e-text-muted);
        }
        option {
          background: var(--hb-e-surface);
        }
      }
      .fc-input-prefix {
        position: relative;
      }
      .fc-prefix {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--hb-e-text-muted);
        font-size: 13px;
      }
      .fc-input--prefixed {
        padding-left: 26px;
      }

      /* Secciones categorías */
      .fc-sections {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .fc-cat-section {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 16px 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .fc-cat-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .fc-cat-section-title {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.02em;
        &--ing {
          color: #10b981;
        }
        &--eg {
          color: var(--hb-e-danger);
        }
      }
      .fc-btn-add-cat {
        padding: 4px 10px;
        border-radius: 7px;
        font-size: 12px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        border: 1px solid;
        &--ing {
          color: #10b981;
          border-color: rgba(16, 185, 129, 0.3);
          background: rgba(16, 185, 129, 0.08);
          &:hover {
            background: rgba(16, 185, 129, 0.15);
          }
        }
        &--eg {
          color: var(--hb-e-danger);
          border-color: rgba(244, 63, 94, 0.3);
          background: rgba(244, 63, 94, 0.06);
          &:hover {
            background: rgba(244, 63, 94, 0.12);
          }
        }
      }

      .fc-matrix-head {
        display: flex;
        gap: 8px;
        padding-bottom: 6px;
        border-bottom: 1px solid var(--hb-e-border);
        font-size: 11px;
        font-weight: 600;
        color: var(--hb-e-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .fc-matrix-cat-col {
        flex: 0 0 140px;
      }
      .fc-matrix-month {
        flex: 1;
        text-align: right;
      }

      .fc-matrix-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .fc-cat-name {
        flex: 0 0 140px;
        font-weight: 500;
      }
      .fc-month-val {
        flex: 1;
        text-align: right;
        padding: 6px 8px;
        font-size: 12px;
      }
      .fc-btn-del-cat {
        width: 24px;
        height: 24px;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--hb-e-text-muted);
        font-size: 16px;
        cursor: pointer;
        flex-shrink: 0;
        line-height: 1;
        &:hover {
          color: var(--hb-e-danger);
        }
      }

      /* Botón proyectar */
      .fc-btn-calc {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 12px 20px;
        border-radius: 10px;
        background: linear-gradient(135deg, #06b6d4, #0891b2);
        color: #fff;
        font-size: 14px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        border: none;
        cursor: pointer;
        width: 100%;
        transition: opacity 0.15s;
        &:hover {
          opacity: 0.88;
        }
      }

      /* Resultados */
      .fc-resultado {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .fc-res-actions {
        display: flex;
        justify-content: flex-start;
      }
      .fc-btn-back {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid var(--hb-e-border);
        background: transparent;
        color: var(--hb-e-text-sec);
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: var(--hb-e-surface-active);
          color: var(--hb-e-text);
        }
      }
      .fc-res-kpis {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }
      .fc-res-kpi {
        padding: 14px 16px;
        border-radius: 12px;
        border: 1px solid var(--hb-e-card-border);
        background: var(--hb-e-surface);
        display: flex;
        flex-direction: column;
        gap: 3px;
        span {
          font-size: 11px;
          color: var(--hb-e-text-muted);
        }
        strong {
          font-size: 16px;
          font-weight: 700;
          color: var(--hb-e-text);
        }
        &--ing strong {
          color: #10b981;
        }
        &--eg strong {
          color: var(--hb-e-danger);
        }
        &--pos strong {
          color: #10b981;
        }
        &--neg {
          border-color: rgba(239, 68, 68, 0.3);
          background: rgba(239, 68, 68, 0.05);
          strong {
            color: var(--hb-e-danger);
          }
        }
      }
      .fc-table-wrap {
        border: 1px solid var(--hb-e-card-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .fc-table {
        width: 100%;
        border-collapse: collapse;
        th,
        td {
          padding: 9px 14px;
          text-align: right;
          font-size: 12px;
          font-family: 'Inter', sans-serif;
        }
        th {
          background: var(--hb-e-surface);
          color: var(--hb-e-text-muted);
          font-weight: 600;
          border-bottom: 1px solid var(--hb-e-border);
        }
        td {
          color: var(--hb-e-text-sec);
          border-bottom: 1px solid var(--hb-e-border);
          background: var(--hb-e-bg);
        }
        tr:last-child td {
          border-bottom: none;
        }
        th:first-child,
        td:first-child {
          text-align: left;
        }
      }
      .fc-row-neg td {
        background: rgba(239, 68, 68, 0.03) !important;
      }
      .fc-td-mes {
        font-weight: 600;
        color: var(--hb-e-text) !important;
      }
      .fc-td-ing {
        color: #10b981 !important;
      }
      .fc-td-eg {
        color: var(--hb-e-danger) !important;
      }
      .fc-td-pos {
        color: #10b981 !important;
        font-weight: 600;
      }
      .fc-td-neg {
        color: var(--hb-e-danger) !important;
        font-weight: 600;
      }

      @media (max-width: 900px) {
        .fc-row-4 {
          grid-template-columns: 1fr 1fr;
        }
        .fc-res-kpis {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 640px) {
        .fc-row-4 {
          grid-template-columns: 1fr;
        }
        .fc-matrix-head {
          font-size: 10px;
        }
        .fc-matrix-cat-col {
          flex: 0 0 110px;
        }
        .fc-cat-name {
          flex: 0 0 110px;
        }
      }
    `,
  ],
})
export class FlujoCajaEntornoComponent {
  readonly mesesLabels = MESES_LABELS;
  readonly periodosOps = PERIODOS_OPS;

  saldoInicial = 0;
  periodos = 6;
  mesBase = 0; // índice del mes (0=Ene)
  anioBase = new Date().getFullYear();
  mostrarResultado = signal(false);

  ingresos = signal<CategoriaFlujo[]>([{ nombre: 'Ventas', valores: Array(6).fill(0) }]);
  egresos = signal<CategoriaFlujo[]>([
    { nombre: 'Nómina', valores: Array(6).fill(0) },
    { nombre: 'Arriendo', valores: Array(6).fill(0) },
  ]);

  colLabels = computed(() => {
    const labels: string[] = [];
    for (let i = 0; i < this.periodos; i++) {
      const mesIdx = (this.mesBase + i) % 12;
      const anio = this.anioBase + Math.floor((this.mesBase + i) / 12);
      labels.push(`${MESES_LABELS[mesIdx]} ${anio}`);
    }
    return labels;
  });

  readonly filas = computed(() => {
    let saldo = +this.saldoInicial || 0;
    const rows = [];
    for (let i = 0; i < this.periodos; i++) {
      const ingresos = this.ingresos().reduce((s, c) => s + (+c.valores[i] || 0), 0);
      const egresos = this.egresos().reduce((s, c) => s + (+c.valores[i] || 0), 0);
      const neto = ingresos - egresos;
      saldo += neto;
      rows.push({ label: this.colLabels()[i], ingresos, egresos, neto, saldo });
    }
    return rows;
  });

  readonly totalIngresos = computed(() => this.filas().reduce((s, r) => s + r.ingresos, 0));
  readonly totalEgresos = computed(() => this.filas().reduce((s, r) => s + r.egresos, 0));
  readonly saldoFinal = computed(() => {
    const rows = this.filas();
    return rows.length ? rows[rows.length - 1].saldo : +this.saldoInicial || 0;
  });

  onPeriodosChange() {
    const n = this.periodos;
    this.ingresos.update((cats) =>
      cats.map((c) => ({ ...c, valores: Array.from({ length: n }, (_, i) => c.valores[i] ?? 0) })),
    );
    this.egresos.update((cats) =>
      cats.map((c) => ({ ...c, valores: Array.from({ length: n }, (_, i) => c.valores[i] ?? 0) })),
    );
    this.mostrarResultado.set(false);
  }

  agregarCategoria(tipo: 'ingresos' | 'egresos') {
    const nueva: CategoriaFlujo = { nombre: '', valores: Array(this.periodos).fill(0) };
    if (tipo === 'ingresos') this.ingresos.update((l) => [...l, nueva]);
    else this.egresos.update((l) => [...l, nueva]);
  }

  eliminarCategoria(tipo: 'ingresos' | 'egresos', i: number) {
    if (tipo === 'ingresos') this.ingresos.update((l) => l.filter((_, idx) => idx !== i));
    else this.egresos.update((l) => l.filter((_, idx) => idx !== i));
  }

  proyectar() {
    this.mostrarResultado.set(true);
  }

  volverAEditar(): void {
    this.mostrarResultado.set(false);
  }

  private cfg = inject(EmpresaConfigService);
  formatMoney(n: number): string { return this.cfg.formatMonto(n); }
}
