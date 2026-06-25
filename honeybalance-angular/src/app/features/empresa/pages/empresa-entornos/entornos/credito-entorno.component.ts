import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EntornoStorageService } from '../../../../entornos-personales/services/entorno-storage.service';
import { ExportPdfService } from '../../../../entornos-personales/services/export-pdf.service';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { HistorialPanelComponent } from '../../../../entornos-personales/components/historial-panel/historial-panel.component';
import { RegistroGuardado } from '../../../../entornos-personales/models/registro-guardado.model';
import { PdfSection } from '../../../../entornos-personales/models/pdf.model';

type TipoTasa = 'mensual_efectiva' | 'anual_nominal' | 'anual_efectiva'; // ponytail: mensual_efectiva = usuario ingresa tasa mensual directa, sin conversión

interface CreditoInp {
  capital: number;
  tasa: number;
  tipoTasa: TipoTasa;
  plazo: number;
  tipo: 'frances' | 'aleman';
}

interface CreditoResultado {
  cuota: number;
  interesTotal: number;
  montoTotal: number;
  tabla: { mes: number; cuota: number; capital: number; interes: number; saldo: number }[];
}

function tasaMensual(tasa: number, tipo: TipoTasa): number {
  const r = tasa / 100;
  if (tipo === 'mensual_efectiva') return r;
  if (tipo === 'anual_nominal') return r / 12;
  // anual efectiva → mensual efectiva
  return Math.pow(1 + r, 1 / 12) - 1;
}

@Component({
  selector: 'app-credito-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  template: `
    <div class="cred-page">
      <!-- ① Cabecera del módulo -->
      <div class="cred-page-header">
        <div class="cred-module-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            width="22"
            height="22"
          >
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
          </svg>
        </div>
        <div>
          <h2 class="cred-module-title">Simulador de Crédito</h2>
          <p class="cred-module-sub">
            Tabla de amortización francesa y alemana con conversión de tasas
          </p>
        </div>
      </div>

      <!-- ② Banner informativo -->
      <div class="cred-info-banner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="15"
          height="15"
          class="cred-banner-icon"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span
          >Sistema <strong>Francés</strong>: cuota fija. Sistema <strong>Alemán</strong>: capital
          constante, cuota decrece. La tasa se convierte automáticamente a mensual efectiva.</span
        >
      </div>

      <!-- ③ Layout -->
      <div class="cred-layout">
        @if (!resultado()) {
          <!-- Formulario -->
          <div class="cred-form-card">
          <div class="cred-field">
            <label class="cred-label">Capital del crédito</label>
            <input
              class="cred-input"
              [(ngModel)]="inp.capital"
              type="number"
              min="0"
              placeholder="0"
            />
          </div>

          <div class="cred-row-2">
            <div class="cred-field">
              <label class="cred-label">Tasa (%)</label>
              <input
                class="cred-input"
                [(ngModel)]="inp.tasa"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>
            <div class="cred-field">
              <label class="cred-label">Tipo de tasa</label>
              <select class="cred-input" [(ngModel)]="inp.tipoTasa">
                <option value="mensual_efectiva">Mensual efectiva</option>
                <option value="anual_nominal">Anual nominal</option>
                <option value="anual_efectiva">Anual efectiva</option>
              </select>
            </div>
          </div>

          <div class="cred-row-2">
            <div class="cred-field">
              <label class="cred-label">Plazo (meses)</label>
              <input
                class="cred-input"
                [(ngModel)]="inp.plazo"
                type="number"
                min="1"
                placeholder="12"
              />
            </div>
            <div class="cred-field">
              <label class="cred-label">Sistema de amortización</label>
              <select class="cred-input" [(ngModel)]="inp.tipo">
                <option value="frances">Francés (cuota fija)</option>
                <option value="aleman">Alemán (capital fijo)</option>
              </select>
            </div>
          </div>

          <button class="cred-btn-calc" (click)="calcular()">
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
            Calcular amortización
          </button>
          </div>
        }

        <!-- Resultado -->
        @if (resultado()) {
          <div class="cred-resultado">
            <div class="cred-kpis">
              <div class="cred-kpi">
                <span class="cred-kpi-label">{{
                  inp.tipo === 'frances' ? 'Cuota fija' : 'Primera cuota'
                }}</span>
                <span class="cred-kpi-val">{{
                  resultado()!.cuota | currency: '$' : 'symbol' : '1.0-0'
                }}</span>
              </div>
              <div class="cred-kpi">
                <span class="cred-kpi-label">Interés total</span>
                <span class="cred-kpi-val cred-kpi-val--neg">{{
                  resultado()!.interesTotal | currency: '$' : 'symbol' : '1.0-0'
                }}</span>
              </div>
              <div class="cred-kpi">
                <span class="cred-kpi-label">Total a pagar</span>
                <span class="cred-kpi-val">{{
                  resultado()!.montoTotal | currency: '$' : 'symbol' : '1.0-0'
                }}</span>
              </div>
            </div>

            <div class="cred-tabla-title">
              Tabla de amortización (primeras {{ Math.min(12, resultado()!.tabla.length) }} cuotas)
            </div>
            <div class="cred-table-wrap">
              <table class="cred-table">
                <thead>
                  <tr>
                    <th>Mes</th>
                    <th>Cuota</th>
                    <th>Capital</th>
                    <th>Interés</th>
                    <th>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of resultado()!.tabla.slice(0, 12); track row.mes) {
                    <tr>
                      <td>{{ row.mes }}</td>
                      <td>{{ row.cuota | currency: '$' : 'symbol' : '1.0-0' }}</td>
                      <td>{{ row.capital | currency: '$' : 'symbol' : '1.0-0' }}</td>
                      <td class="cred-td-int">
                        {{ row.interes | currency: '$' : 'symbol' : '1.0-0' }}
                      </td>
                      <td>{{ row.saldo | currency: '$' : 'symbol' : '1.0-0' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Acciones -->
            <div class="cred-actions">
              <button class="cred-btn-back" (click)="volverAEditar()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                  <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Editar datos
              </button>
              <button class="cred-btn-save" (click)="guardar()">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  width="14"
                  height="14"
                >
                  <path
                    d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                {{
                  guardadoExitoso()
                    ? '¡Guardado!'
                    : editandoId()
                      ? 'Actualizar'
                      : 'Guardar resultado'
                }}
              </button>
              <button class="cred-btn-pdf" (click)="exportarPdf()">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  width="14"
                  height="14"
                >
                  <path
                    d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                Exportar PDF
              </button>
            </div>
          </div>
        }
      </div>

      @if (registros().length > 0) {
        <app-historial-panel
          [registros]="registros()"
          (editar)="cargarDesdeRegistro($event)"
          (eliminar)="onEliminar($event)"
          (exportar)="exportarPdf($event.datos)"
          (limpiar)="onLimpiar()"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cred-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
        margin: 0 auto;
        padding: 24px 0;
      }

      /* Cabecera */
      .cred-page-header {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .cred-module-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        flex-shrink: 0;
        background: rgba(59, 130, 246, 0.12);
        border: 1px solid rgba(59, 130, 246, 0.25);
        color: #3b82f6;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .cred-module-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .cred-module-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
        line-height: 1.5;
      }

      /* Banner */
      .cred-info-banner {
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
      .cred-banner-icon {
        color: var(--hb-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* Layout */
      .cred-layout {
        display: grid;
        grid-template-columns: 1fr;
        gap: 20px;
        align-items: start;
      }

      .cred-form-card {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .cred-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .cred-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .cred-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--hb-e-text-muted);
      }
      .cred-input {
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
          border-color: rgba(59, 130, 246, 0.5);
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.08);
        }
        &::placeholder {
          color: var(--hb-e-text-muted);
        }
        option {
          background: var(--hb-e-surface);
        }
      }
      .cred-btn-calc {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 4px;
        padding: 12px 20px;
        border-radius: 10px;
        background: linear-gradient(135deg, #3b82f6, #2563eb);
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

      /* Resultado */
      .cred-resultado {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cred-kpis {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }
      .cred-kpi {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 14px 16px;
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 12px;
      }
      .cred-kpi-label {
        font-size: 11px;
        color: var(--hb-e-text-muted);
        font-weight: 500;
      }
      .cred-kpi-val {
        font-size: 18px;
        font-weight: 700;
        color: var(--hb-e-text);
        &--neg {
          color: var(--hb-e-danger);
        }
      }
      .cred-tabla-title {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
      }
      .cred-table-wrap {
        border: 1px solid var(--hb-e-card-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .cred-table {
        width: 100%;
        border-collapse: collapse;
        th,
        td {
          padding: 9px 12px;
          text-align: right;
          font-size: 12px;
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
          text-align: center;
        }
      }
      .cred-td-int {
        color: var(--hb-e-danger) !important;
      }

      .cred-actions {
        display: flex;
        gap: 10px;
        margin-top: 4px;
      }
      .cred-btn-back {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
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
      .cred-btn-save {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid rgba(59, 130, 246, 0.35);
        background: rgba(59, 130, 246, 0.1);
        color: #3b82f6;
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: rgba(59, 130, 246, 0.18);
        }
      }
      .cred-btn-pdf {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid rgba(var(--hb-primary-rgb), 0.25);
        background: rgba(var(--hb-primary-rgb), 0.07);
        color: var(--hb-primary);
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: rgba(var(--hb-primary-rgb), 0.13);
        }
      }

      @media (max-width: 900px) {
        .cred-row-2 {
          grid-template-columns: 1fr;
        }
        .cred-kpis {
          grid-template-columns: 1fr;
        }
        .cred-actions {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class CreditoEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);

  readonly Math = Math;
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: CreditoInp = {
    capital: 0,
    tasa: 0,
    tipoTasa: 'mensual_efectiva',
    plazo: 12,
    tipo: 'frances',
  };

  resultado = signal<CreditoResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-credito'));
    this.entornoStorage
      .obtenerRegistros$('emp-credito')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  volverAEditar(): void {
    this.resultado.set(null);
  }

  private cfg = inject(EmpresaConfigService);
  private fmtC(n: number) { return this.cfg.formatMonto(n); }

  guardar(): void {
    const r = this.resultado();
    if (!r) return;
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Crédito ${this.inp.tipo === 'frances' ? 'Francés' : 'Alemán'} · ${this.inp.plazo} meses`,
      subtitulo: `Capital: ${this.fmtC(this.inp.capital)} · Tasa: ${this.inp.tasa}% ${this.inp.tipoTasa.replace(/_/g, ' ')}`,
      valorPrincipal: this.fmtC(r.montoTotal),
      etiqueta: 'Crédito',
      datos: { inp: { ...this.inp }, resultado: { ...r, tabla: r.tabla.slice(0, 60) } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-credito', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-credito', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(reg: RegistroGuardado): void {
    const d = reg.datos as { inp: CreditoInp; resultado: CreditoResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(reg.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-credito', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-credito');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const r = datos ? (datos['resultado'] as CreditoResultado) : this.resultado();
    const i = datos ? (datos['inp'] as CreditoInp) : this.inp;
    if (!r) return;
    const tablaRows = r.tabla
      .slice(0, 12)
      .map((row) => [
        String(row.mes),
        this.fmtC(row.cuota),
        this.fmtC(row.capital),
        this.fmtC(row.interes),
        this.fmtC(row.saldo),
      ]);
    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: 'Simulador de Crédito',
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `Sistema ${i.tipo === 'frances' ? 'Francés' : 'Alemán'} · Capital: ${this.fmtC(i.capital)} · ${i.plazo} meses · Tasa: ${i.tasa}% ${i.tipoTasa.replace(/_/g, ' ')}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            {
              label: i.tipo === 'frances' ? 'Cuota fija' : 'Primera cuota',
              value: this.fmtC(r.cuota),
            },
            { label: 'Interés total', value: this.fmtC(r.interesTotal) },
            { label: 'Total a pagar', value: this.fmtC(r.montoTotal), highlight: true },
          ],
        },
      },
      {
        type: 'divider',
        data: { label: `Tabla de amortización (primeras ${tablaRows.length} cuotas)` },
      },
      {
        type: 'table',
        data: {
          headers: ['Mes', 'Cuota', 'Capital', 'Interés', 'Saldo'],
          rows: tablaRows,
          columnWidths: [10, 22, 22, 22, 24],
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-credito', sections);
  }

  calcular() {
    const M = +this.inp.capital || 0;
    const r = tasaMensual(+this.inp.tasa || 0, this.inp.tipoTasa);
    const n = +this.inp.plazo || 1;
    let tabla: CreditoResultado['tabla'] = [];

    if (this.inp.tipo === 'frances') {
      const cuota = r === 0 ? M / n : (M * r) / (1 - Math.pow(1 + r, -n));
      let saldo = M;
      for (let mes = 1; mes <= n; mes++) {
        const interes = saldo * r;
        const capital = cuota - interes;
        saldo -= capital;
        tabla.push({
          mes,
          cuota: Math.round(cuota),
          capital: Math.round(capital),
          interes: Math.round(interes),
          saldo: Math.max(0, Math.round(saldo)),
        });
      }
      const interesTotal = Math.round(cuota * n - M);
      this.resultado.set({
        cuota: Math.round(cuota),
        interesTotal,
        montoTotal: Math.round(cuota * n),
        tabla,
      });
    } else {
      const capitalFijo = M / n;
      let saldo = M;
      let interesTotal = 0;
      for (let mes = 1; mes <= n; mes++) {
        const interes = saldo * r;
        const cuota = capitalFijo + interes;
        interesTotal += interes;
        saldo -= capitalFijo;
        tabla.push({
          mes,
          cuota: Math.round(cuota),
          capital: Math.round(capitalFijo),
          interes: Math.round(interes),
          saldo: Math.max(0, Math.round(saldo)),
        });
      }
      this.resultado.set({
        cuota: Math.round(tabla[0]?.cuota ?? 0),
        interesTotal: Math.round(interesTotal),
        montoTotal: Math.round(M + interesTotal),
        tabla,
      });
    }
  }
}
