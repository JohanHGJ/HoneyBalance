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

interface LiqInp {
  nombre: string;
  salario: number;
  fechaIngreso: string;
  fechaRetiro: string;
  auxTransporte: 'si' | 'no';
  hePromedio: number;
  vacacionesDisfrutadas: number;
  primaPagada: number;
  motivo: 'renuncia' | 'despido_sin_causa' | 'despido_con_causa' | 'mutuo_acuerdo';
}

interface LiqResultado {
  diasTrabajados: number;
  anyosTrabajados: number;
  cesantias: number;
  interesesCesantias: number;
  prima: number;
  vacaciones: number;
  indemnizacion: number;
  total: number;
}


@Component({
  selector: 'app-liquidacion-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  template: `
    <div class="liq-page">
      <!-- ① Cabecera del módulo -->
      <div class="liq-page-header">
        <div class="liq-module-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            width="22"
            height="22"
          >
            <path
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div>
          <h2 class="liq-module-title">Liquidación Laboral</h2>
          <p class="liq-module-sub">Calcula la liquidación completa al finalizar un contrato</p>
        </div>
      </div>

      <!-- ② Banner informativo -->
      <div class="liq-info-banner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="15"
          height="15"
          class="liq-banner-icon"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span
          >Incluye <strong>cesantías, intereses, prima, vacaciones e indemnización</strong> según el
          motivo de retiro y la antigüedad.</span
        >
      </div>

      <!-- ③ Layout principal -->
      <div class="liq-layout">
        @if (!resultado()) {
          <!-- Formulario -->
          <div class="liq-form-card">
          <div class="liq-row-3">
            <div class="liq-field">
              <label class="liq-label">Nombre</label>
              <input class="liq-input" [(ngModel)]="inp.nombre" placeholder="Empleado" />
            </div>
            <div class="liq-field">
              <label class="liq-label">Motivo de retiro</label>
              <select class="liq-input" [(ngModel)]="inp.motivo">
                <option value="renuncia">Renuncia voluntaria</option>
                <option value="despido_sin_causa">Despido sin justa causa</option>
                <option value="despido_con_causa">Despido con justa causa</option>
                <option value="mutuo_acuerdo">Mutuo acuerdo</option>
              </select>
            </div>
            <div class="liq-field">
              <label class="liq-label">Aux. transporte</label>
              <select class="liq-input" [(ngModel)]="inp.auxTransporte">
                <option value="si">Sí aplica</option>
                <option value="no">No aplica</option>
              </select>
            </div>
          </div>

          <div class="liq-row-2">
            <div class="liq-field">
              <label class="liq-label">Fecha ingreso</label>
              <input class="liq-input" [(ngModel)]="inp.fechaIngreso" type="date" />
            </div>
            <div class="liq-field">
              <label class="liq-label">Fecha retiro</label>
              <input class="liq-input" [(ngModel)]="inp.fechaRetiro" type="date" />
            </div>
          </div>

          <div class="liq-field">
            <label class="liq-label">Salario base (COP)</label>
            <input
              class="liq-input"
              [(ngModel)]="inp.salario"
              type="number"
              min="0"
              placeholder="1423500"
            />
          </div>

          <div class="liq-row-3">
            <div class="liq-field">
              <label class="liq-label">HE promedio mensual</label>
              <input
                class="liq-input"
                [(ngModel)]="inp.hePromedio"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="liq-field">
              <label class="liq-label">Vacaciones ya gozadas (días)</label>
              <input
                class="liq-input"
                [(ngModel)]="inp.vacacionesDisfrutadas"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="liq-field">
              <label class="liq-label">Prima pagada en el semestre</label>
              <input
                class="liq-input"
                [(ngModel)]="inp.primaPagada"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <button class="liq-btn-calc" (click)="calcular()">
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
            Calcular liquidación
          </button>
          </div>
        }

        <!-- Resultado -->
        @if (resultado()) {
          <div class="liq-resultado">
            @if (inp.nombre) {
              <div class="liq-res-emp">{{ inp.nombre }}</div>
            }
            <div class="liq-res-meta">
              <span
                >Tiempo laborado: <strong>{{ resultado()!.diasTrabajados }} días</strong></span
              >
              <span>≈ {{ resultado()!.anyosTrabajados.toFixed(2) }} años</span>
            </div>

            <p class="liq-res-section">Conceptos</p>
            <div class="liq-res-rows">
              <div class="liq-res-row">
                <span>Cesantías</span>
                <span>{{ resultado()!.cesantias | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              <div class="liq-res-row">
                <span>Intereses cesantías (12%)</span>
                <span>{{
                  resultado()!.interesesCesantias | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0'
                }}</span>
              </div>
              <div class="liq-res-row">
                <span>Prima de servicios</span>
                <span>{{ resultado()!.prima | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              <div class="liq-res-row">
                <span>Vacaciones pendientes</span>
                <span>{{ resultado()!.vacaciones | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              @if (resultado()!.indemnizacion > 0) {
                <div class="liq-res-row liq-res-row--ind">
                  <span>Indemnización</span>
                  <span>{{
                    resultado()!.indemnizacion | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0'
                  }}</span>
                </div>
              }
            </div>

            <div class="liq-res-total">
              <span>Total liquidación</span>
              <span>{{ resultado()!.total | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
            </div>

            <!-- Acciones -->
            <div class="liq-actions">
              <button class="liq-btn-back" (click)="volverAEditar()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                  <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Editar datos
              </button>
              <button class="liq-btn-save" (click)="guardar()">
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
                  <polyline
                    points="17 21 17 13 7 13 7 21"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <polyline points="7 3 7 8 15 8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                {{
                  guardadoExitoso()
                    ? '¡Guardado!'
                    : editandoId()
                      ? 'Actualizar'
                      : 'Guardar resultado'
                }}
              </button>
              <button class="liq-btn-pdf" (click)="exportarPdf()">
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
                  <polyline
                    points="14 2 14 8 20 8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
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
      .liq-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
        margin: 0 auto;
        padding: 24px 0;
      }

      /* Cabecera */
      .liq-page-header {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .liq-module-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        flex-shrink: 0;
        background: rgba(249, 115, 22, 0.12);
        border: 1px solid rgba(249, 115, 22, 0.25);
        color: #f97316;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .liq-module-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .liq-module-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
        line-height: 1.5;
      }

      /* Banner */
      .liq-info-banner {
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
      .liq-banner-icon {
        color: var(--hb-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* Layout */
      .liq-layout {
        display: grid;
        grid-template-columns: 1fr;
        gap: 20px;
        align-items: start;
      }

      .liq-form-card {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .liq-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .liq-row-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 14px;
      }
      .liq-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .liq-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--hb-e-text-muted);
      }
      .liq-input {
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
        transition: border-color 200ms ease, box-shadow 200ms ease, background 200ms ease;
        &:focus {
          border-color: rgba(249, 115, 22, 0.5);
          box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.08);
        }
        &::placeholder {
          color: var(--hb-e-text-muted);
        }
        option {
          background: var(--hb-e-surface);
        }
      }

      .liq-btn-calc {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 4px;
        padding: 12px 20px;
        border-radius: 10px;
        background: linear-gradient(135deg, #f97316, #ea6d14);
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
      .liq-resultado {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .liq-res-emp {
        font-size: 15px;
        font-weight: 700;
        color: var(--hb-e-text);
      }
      .liq-res-meta {
        display: flex;
        justify-content: space-between;
        padding: 10px 14px;
        background: var(--hb-e-bg);
        border-radius: 10px;
        border: 1px solid var(--hb-e-border);
        font-size: 13px;
        color: var(--hb-e-text-sec);
        strong {
          color: var(--hb-e-text);
        }
      }
      .liq-res-section {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
        margin: 0;
      }
      .liq-res-rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .liq-res-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: var(--hb-e-text-sec);
        span:last-child {
          font-weight: 500;
          color: var(--hb-e-text);
        }
        &--ind span:last-child {
          color: #f97316;
        }
      }
      .liq-res-total {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        padding: 14px 16px;
        background: rgba(249, 115, 22, 0.08);
        border: 1px solid rgba(249, 115, 22, 0.25);
        border-radius: 10px;
        span:first-child {
          font-size: 13px;
          font-weight: 600;
          color: #f97316;
        }
        span:last-child {
          font-size: 20px;
          font-weight: 700;
          color: #f97316;
        }
      }

      .liq-actions {
        display: flex;
        gap: 10px;
        margin-top: 14px;
      }
      .liq-btn-back {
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
      .liq-btn-save {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid rgba(249, 115, 22, 0.35);
        background: rgba(249, 115, 22, 0.1);
        color: #f97316;
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: rgba(249, 115, 22, 0.18);
        }
      }
      .liq-btn-pdf {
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
        .liq-row-3,
        .liq-row-2 {
          grid-template-columns: 1fr;
        }
        .liq-actions {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class LiquidacionEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);
  cfg = inject(EmpresaConfigService);

  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: LiqInp = {
    nombre: '',
    salario: 0,
    fechaIngreso: '',
    fechaRetiro: '',
    auxTransporte: 'si',
    hePromedio: 0,
    vacacionesDisfrutadas: 0,
    primaPagada: 0,
    motivo: 'renuncia',
  };

  resultado = signal<LiqResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-liquidacion'));
    this.entornoStorage
      .obtenerRegistros$('emp-liquidacion')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  volverAEditar(): void {
    this.resultado.set(null);
  }

  guardar(): void {
    const r = this.resultado();
    if (!r) return;
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Liquidación: ${this.inp.nombre || 'Empleado'}`,
      subtitulo: `${this.inp.fechaIngreso} al ${this.inp.fechaRetiro} · ${this.inp.motivo.replace(/_/g, ' ')}`,
      valorPrincipal: this.cfg.formatMonto(r.total),
      etiqueta: 'Liquidación',
      datos: { inp: { ...this.inp }, resultado: { ...r } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-liquidacion', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-liquidacion', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos as { inp: LiqInp; resultado: LiqResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(registro.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-liquidacion', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-liquidacion');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const r = datos ? (datos['resultado'] as LiqResultado) : this.resultado();
    const i = datos ? (datos['inp'] as LiqInp) : this.inp;
    if (!r) return;
    const rows: string[][] = [
      ['Cesantías', this.cfg.formatMonto(r.cesantias)],
      ['Intereses cesantías (12%)', this.cfg.formatMonto(r.interesesCesantias)],
      ['Prima de servicios', this.cfg.formatMonto(r.prima)],
      ['Vacaciones pendientes', this.cfg.formatMonto(r.vacaciones)],
    ];
    if (r.indemnizacion > 0) rows.push(['Indemnización', this.cfg.formatMonto(r.indemnizacion)]);
    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: 'Liquidación Laboral',
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `${i.nombre || 'Empleado'} · ${r.diasTrabajados} días laborados · ${i.motivo.replace(/_/g, ' ')}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            { label: 'Días laborados', value: String(r.diasTrabajados) },
            { label: 'Años trabajados', value: r.anyosTrabajados.toFixed(2) },
            { label: 'Total liquidación', value: this.cfg.formatMonto(r.total), highlight: true },
          ],
        },
      },
      { type: 'divider', data: { label: 'Conceptos de liquidación' } },
      { type: 'table', data: { headers: ['Concepto', 'Monto'], rows, columnWidths: [70, 30] } },
      {
        type: 'summary-box',
        data: { label: 'Total Liquidación', value: this.cfg.formatMonto(r.total), variant: 'positive' },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-liquidacion', sections);
  }

  calcular() {
    if (!this.inp.fechaIngreso || !this.inp.fechaRetiro) return;
    const inicio = new Date(this.inp.fechaIngreso);
    const fin = new Date(this.inp.fechaRetiro);
    const msDay = 86_400_000;
    const diasTrabajados = Math.max(0, Math.round((fin.getTime() - inicio.getTime()) / msDay));
    const anyosTrabajados = diasTrabajados / 365;
    const salario = +this.inp.salario || 1_423_500;

    const cesantias = Math.round((salario * diasTrabajados) / 360);
    const interesesCesantias = Math.round(cesantias * 0.12 * (diasTrabajados / 360));
    const primaCalculada = Math.round((salario * diasTrabajados) / 360);
    const prima = Math.max(0, primaCalculada - (+this.inp.primaPagada || 0));

    const diasVacPendientes = Math.max(
      0,
      Math.round(diasTrabajados / 24) - (+this.inp.vacacionesDisfrutadas || 0),
    );
    const vacaciones = Math.round((salario / 30) * diasVacPendientes);

    let indemnizacion = 0;
    if (this.inp.motivo === 'despido_sin_causa') {
      if (anyosTrabajados <= 1) {
        indemnizacion = Math.round((salario * 30) / 30);
      } else {
        indemnizacion = Math.round(salario + (salario * 20 * (anyosTrabajados - 1)) / 30);
      }
    }

    const total = cesantias + interesesCesantias + prima + vacaciones + indemnizacion;
    this.resultado.set({
      diasTrabajados,
      anyosTrabajados,
      cesantias,
      interesesCesantias,
      prima,
      vacaciones,
      indemnizacion,
      total,
    });
  }
}
