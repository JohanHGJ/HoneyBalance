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

interface NominaInput {
  nombre: string;
  cargo: string;
  tipoContrato: 'indefinido' | 'fijo' | 'obra';
  periodoInicio: string;
  periodoFin: string;
  salario: number;
  dias: number;
  ausenciasJustificadas: number;
  ausenciasInjustificadas: number;
  heExtra: number;
  heNocturnas: number;
  heFestivas: number;
  bonos: number;
  comisiones: number;
  embargo: number;
  prestamo: number;
  anticipos: number;
}

interface NominaResultado {
  salarioBase: number;
  auxilioTransporte: number;
  devengado: number;
  salud: number;
  pension: number;
  totalDeducciones: number;
  neto: number;
}

const SMMLV = 1_423_500;
const AUX_TRANSPORTE = 200_000;

@Component({
  selector: 'app-nomina-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  template: `
    <div class="nom-page">
      <!-- ① Cabecera del módulo -->
      <div class="nom-page-header">
        <div class="nom-module-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            width="22"
            height="22"
          >
            <path
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div>
          <h2 class="nom-module-title">Liquidador de Nómina</h2>
          <p class="nom-module-sub">Calcula el pago mensual con deducciones y horas extras</p>
        </div>
      </div>

      <!-- ② Banner informativo -->
      <div class="nom-info-banner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="15"
          height="15"
          class="nom-banner-icon"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span
          >Basado en valores <strong>Colombia 2026</strong>: SMMLV $1.423.500 · Aux. transporte
          $200.000 · Salud y pensión empleado 4% c/u.</span
        >
      </div>

      <!-- ③ Layout: formulario + resultado -->
      <div class="nom-layout">
        @if (!resultado()) {
          <!-- Formulario -->
          <div class="nom-form-card">
          <!-- Datos básicos -->
          <div class="nom-row-2">
            <div class="nom-field">
              <label class="nom-label">Nombre completo</label>
              <input class="nom-input" [(ngModel)]="inp.nombre" placeholder="Nombre completo" />
            </div>
            <div class="nom-field">
              <label class="nom-label">Cargo</label>
              <input class="nom-input" [(ngModel)]="inp.cargo" placeholder="Cargo o rol" />
            </div>
          </div>

          <div class="nom-row-3">
            <div class="nom-field">
              <label class="nom-label">Tipo contrato</label>
              <select class="nom-input" [(ngModel)]="inp.tipoContrato">
                <option value="indefinido">Indefinido</option>
                <option value="fijo">Término fijo</option>
                <option value="obra">Obra o labor</option>
              </select>
            </div>
            <div class="nom-field">
              <label class="nom-label">Periodo inicio</label>
              <input class="nom-input" [(ngModel)]="inp.periodoInicio" type="date" />
            </div>
            <div class="nom-field">
              <label class="nom-label">Periodo fin</label>
              <input class="nom-input" [(ngModel)]="inp.periodoFin" type="date" />
            </div>
          </div>

          <div class="nom-row-2">
            <div class="nom-field">
              <label class="nom-label">Salario base (COP)</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.salario"
                type="number"
                min="0"
                placeholder="{{ SMMLV }}"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">Días trabajados</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.dias"
                type="number"
                min="0"
                max="30"
                placeholder="30"
              />
            </div>
          </div>

          <!-- Ausencias -->
          <div class="nom-section-label">Ausencias</div>
          <div class="nom-row-2">
            <div class="nom-field">
              <label class="nom-label">Ausencias justificadas</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.ausenciasJustificadas"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">Ausencias injustificadas</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.ausenciasInjustificadas"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <!-- Horas extra -->
          <div class="nom-section-label">Horas extras</div>
          <div class="nom-row-3">
            <div class="nom-field">
              <label class="nom-label">HE diurnas</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.heExtra"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">HE nocturnas</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.heNocturnas"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">HE festivas</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.heFestivas"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <!-- Otros ingresos -->
          <div class="nom-section-label">Otros ingresos</div>
          <div class="nom-row-2">
            <div class="nom-field">
              <label class="nom-label">Bonos</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.bonos"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">Comisiones</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.comisiones"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <!-- Deducciones adicionales -->
          <div class="nom-section-label">Deducciones adicionales</div>
          <div class="nom-row-3">
            <div class="nom-field">
              <label class="nom-label">Embargo</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.embargo"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">Préstamo empresa</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.prestamo"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
            <div class="nom-field">
              <label class="nom-label">Anticipos</label>
              <input
                class="nom-input"
                [(ngModel)]="inp.anticipos"
                type="number"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <button class="nom-btn-calc" (click)="calcular()">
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
            Calcular nómina
          </button>
          </div>
        }

        <!-- Resultado -->
        @if (resultado()) {
          <div class="nom-resultado">
            <div class="nom-res-header">
              <div>
                <div class="nom-res-name">{{ inp.nombre || 'Empleado' }}</div>
                <div class="nom-res-cargo">{{ inp.cargo || '—' }} · {{ inp.tipoContrato }}</div>
              </div>
              <div class="nom-res-neto-wrap">
                <span class="nom-res-neto-label">Neto a pagar</span>
                <span class="nom-res-neto-val">{{
                  resultado()!.neto | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0'
                }}</span>
              </div>
            </div>

            <p class="nom-res-section">Ingresos</p>
            <div class="nom-res-rows">
              <div class="nom-res-row">
                <span>Salario proporcional</span>
                <span>{{ resultado()!.salarioBase | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              @if (resultado()!.auxilioTransporte > 0) {
                <div class="nom-res-row">
                  <span>Auxilio de transporte</span>
                  <span>{{
                    resultado()!.auxilioTransporte | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0'
                  }}</span>
                </div>
              }
              @if (inp.bonos > 0) {
                <div class="nom-res-row">
                  <span>Bonos</span
                  ><span>{{ inp.bonos | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
                </div>
              }
              @if (inp.comisiones > 0) {
                <div class="nom-res-row">
                  <span>Comisiones</span
                  ><span>{{ inp.comisiones | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
                </div>
              }
              <div class="nom-res-row nom-res-row--total">
                <span>Total devengado</span>
                <span>{{ resultado()!.devengado | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
            </div>

            <p class="nom-res-section" style="margin-top:12px">Deducciones empleado</p>
            <div class="nom-res-rows">
              <div class="nom-res-row nom-res-row--neg">
                <span>Salud (4%)</span>
                <span>− {{ resultado()!.salud | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              <div class="nom-res-row nom-res-row--neg">
                <span>Pensión (4%)</span>
                <span>− {{ resultado()!.pension | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
              </div>
              @if (inp.embargo > 0) {
                <div class="nom-res-row nom-res-row--neg">
                  <span>Embargo</span
                  ><span>− {{ inp.embargo | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
                </div>
              }
              @if (inp.prestamo > 0) {
                <div class="nom-res-row nom-res-row--neg">
                  <span>Préstamo</span
                  ><span>− {{ inp.prestamo | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
                </div>
              }
              @if (inp.anticipos > 0) {
                <div class="nom-res-row nom-res-row--neg">
                  <span>Anticipos</span
                  ><span>− {{ inp.anticipos | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
                </div>
              }
              <div class="nom-res-row nom-res-row--total">
                <span>Total deducciones</span>
                <span
                  >−
                  {{ resultado()!.totalDeducciones | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span
                >
              </div>
            </div>

            <div class="nom-res-neto-final">
              <span>Neto a pagar</span>
              <span>{{ resultado()!.neto | currency: cfg.moneda().monedaSel : 'symbol' : '1.0-0' }}</span>
            </div>

            <!-- Acciones -->
            <div class="nom-actions">
              <button class="nom-btn-back" (click)="volverAEditar()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                  <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Editar datos
              </button>
              <button class="nom-btn-save" (click)="guardar()">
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
              <button class="nom-btn-pdf" (click)="exportarPdf()">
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

      <!-- Historial de cálculos guardados -->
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

      /* ——— Cabecera del módulo ——— */
      .nom-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
        margin: 0 auto;
        padding: 24px 0;
      }

      .nom-page-header {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .nom-module-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        flex-shrink: 0;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.25);
        color: #10b981;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .nom-module-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .nom-module-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
        line-height: 1.5;
      }

      /* ——— Banner ——— */
      .nom-info-banner {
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
      .nom-banner-icon {
        color: var(--hb-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* ——— Layout principal ——— */
      .nom-layout {
        display: grid;
        grid-template-columns: 1fr;
        gap: 20px;
        align-items: start;
      }

      .nom-form-card {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .nom-section-label {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
        padding-top: 2px;
        border-top: 1px solid var(--hb-e-border);
        padding-bottom: 0;
      }

      .nom-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .nom-row-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 14px;
      }

      .nom-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .nom-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--hb-e-text-muted);
      }
      .nom-input {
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
          border-color: rgba(16, 185, 129, 0.5);
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.08);
        }
        &::placeholder {
          color: var(--hb-e-text-muted);
        }
      }
      select.nom-input {
        cursor: pointer;
        option {
          background: var(--hb-e-surface);
        }
      }

      .nom-btn-calc {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 4px;
        padding: 12px 20px;
        border-radius: 10px;
        background: linear-gradient(135deg, #10b981, #059669);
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

      /* ——— Resultado ——— */
      .nom-resultado {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 20px;
        display: flex;
        flex-direction: column;
      }
      .nom-res-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--hb-e-border);
        margin-bottom: 12px;
      }
      .nom-res-name {
        font-size: 15px;
        font-weight: 700;
        color: var(--hb-e-text);
      }
      .nom-res-cargo {
        font-size: 12px;
        color: var(--hb-e-text-muted);
        margin-top: 2px;
        text-transform: capitalize;
      }
      .nom-res-neto-wrap {
        text-align: right;
      }
      .nom-res-neto-label {
        font-size: 11px;
        color: var(--hb-e-text-muted);
        display: block;
      }
      .nom-res-neto-val {
        font-size: 20px;
        font-weight: 700;
        color: #10b981;
      }

      .nom-res-section {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
        margin: 0 0 8px;
      }
      .nom-res-rows {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 4px;
      }
      .nom-res-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: var(--hb-e-text-sec);
        &--neg span:last-child {
          color: var(--hb-e-danger);
        }
        &--total {
          font-weight: 600;
          color: var(--hb-e-text);
          padding-top: 6px;
          border-top: 1px solid var(--hb-e-border);
          margin-top: 4px;
        }
      }
      .nom-res-neto-final {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 16px;
        padding: 14px 16px;
        background: rgba(16, 185, 129, 0.08);
        border: 1px solid rgba(16, 185, 129, 0.25);
        border-radius: 10px;
        span:first-child {
          font-size: 13px;
          font-weight: 600;
          color: #10b981;
        }
        span:last-child {
          font-size: 20px;
          font-weight: 700;
          color: #10b981;
        }
      }

      .nom-actions {
        display: flex;
        gap: 10px;
        margin-top: 16px;
      }
      .nom-btn-back {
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
      .nom-btn-save {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid rgba(16, 185, 129, 0.35);
        background: rgba(16, 185, 129, 0.1);
        color: #10b981;
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: rgba(16, 185, 129, 0.18);
        }
      }
      .nom-btn-pdf {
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
        .nom-row-3,
        .nom-row-2 {
          grid-template-columns: 1fr;
        }
        .nom-actions {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class NominaEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);
  cfg = inject(EmpresaConfigService);

  readonly SMMLV = SMMLV;
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: NominaInput = {
    nombre: '',
    cargo: '',
    tipoContrato: 'indefinido',
    periodoInicio: '',
    periodoFin: '',
    salario: 0,
    dias: 30,
    ausenciasJustificadas: 0,
    ausenciasInjustificadas: 0,
    heExtra: 0,
    heNocturnas: 0,
    heFestivas: 0,
    bonos: 0,
    comisiones: 0,
    embargo: 0,
    prestamo: 0,
    anticipos: 0,
  };

  resultado = signal<NominaResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-nomina'));
    this.entornoStorage
      .obtenerRegistros$('emp-nomina')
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
      titulo: `Nómina: ${this.inp.nombre || 'Empleado'}`,
      subtitulo: `${this.inp.periodoInicio || '—'} al ${this.inp.periodoFin || '—'} · ${this.inp.tipoContrato}`,
      valorPrincipal: this.cfg.formatMonto(r.neto),
      etiqueta: 'Nómina',
      datos: { inp: { ...this.inp }, resultado: { ...r } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-nomina', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-nomina', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos as { inp: NominaInput; resultado: NominaResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(registro.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-nomina', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-nomina');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const r = datos ? (datos['resultado'] as NominaResultado) : this.resultado();
    const i = datos ? (datos['inp'] as NominaInput) : this.inp;
    if (!r) return;
    const rows: string[][] = [['Salario proporcional', this.cfg.formatMonto(r.salarioBase)]];
    if (r.auxilioTransporte > 0) rows.push(['Auxilio de transporte', this.cfg.formatMonto(r.auxilioTransporte)]);
    if (i.bonos > 0) rows.push(['Bonos', this.cfg.formatMonto(i.bonos)]);
    if (i.comisiones > 0) rows.push(['Comisiones', this.cfg.formatMonto(i.comisiones)]);
    const dedsRows: string[][] = [
      ['Salud (4%)', this.cfg.formatMonto(r.salud)],
      ['Pensión (4%)', this.cfg.formatMonto(r.pension)],
    ];
    if (i.embargo > 0) dedsRows.push(['Embargo', this.cfg.formatMonto(i.embargo)]);
    if (i.prestamo > 0) dedsRows.push(['Préstamo empresa', this.cfg.formatMonto(i.prestamo)]);
    if (i.anticipos > 0) dedsRows.push(['Anticipos', this.cfg.formatMonto(i.anticipos)]);
    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: 'Liquidador de Nómina',
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `${i.nombre || 'Empleado'} · ${i.cargo || '—'} · Contrato ${i.tipoContrato}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            { label: 'Total Devengado', value: this.cfg.formatMonto(r.devengado), highlight: true },
            { label: 'Total Deducciones', value: this.cfg.formatMonto(r.totalDeducciones) },
            { label: 'Neto a Pagar', value: this.cfg.formatMonto(r.neto), highlight: true },
          ],
        },
      },
      { type: 'divider', data: { label: 'Ingresos' } },
      { type: 'table', data: { headers: ['Concepto', 'Monto'], rows, columnWidths: [70, 30] } },
      { type: 'divider', data: { label: 'Deducciones empleado' } },
      {
        type: 'table',
        data: { headers: ['Concepto', 'Monto'], rows: dedsRows, columnWidths: [70, 30] },
      },
      {
        type: 'summary-box',
        data: {
          label: 'Neto a Pagar',
          value: this.cfg.formatMonto(r.neto),
          variant: 'positive',
          description: `Deducciones: ${this.cfg.formatMonto(r.totalDeducciones)} · Devengado: ${this.cfg.formatMonto(r.devengado)}`,
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-nomina', sections);
  }

  calcular() {
    const salario = +this.inp.salario || SMMLV;
    const dias = Math.min(+this.inp.dias || 30, 30);
    const ausencias =
      (+this.inp.ausenciasJustificadas || 0) + (+this.inp.ausenciasInjustificadas || 0);
    const diasEfectivos = Math.max(dias - ausencias, 0);

    const salarioBase = (salario / 30) * diasEfectivos;
    const heValorHora = salario / 240;
    const valorHEd = heValorHora * 1.25 * (+this.inp.heExtra || 0);
    const valorHEn = heValorHora * 1.75 * (+this.inp.heNocturnas || 0);
    const valorHEf = heValorHora * 2.5 * (+this.inp.heFestivas || 0);
    const bonos = +this.inp.bonos || 0;
    const comisiones = +this.inp.comisiones || 0;

    const auxilioTransporte =
      salario <= SMMLV * 2 ? Math.round((AUX_TRANSPORTE / 30) * diasEfectivos) : 0;

    const devengado =
      salarioBase + valorHEd + valorHEn + valorHEf + bonos + comisiones + auxilioTransporte;
    const salud = Math.round(salarioBase * 0.04);
    const pension = Math.round(salarioBase * 0.04);
    const embargo = +this.inp.embargo || 0;
    const prestamo = +this.inp.prestamo || 0;
    const anticipos = +this.inp.anticipos || 0;
    const totalDeducciones = salud + pension + embargo + prestamo + anticipos;
    const neto = devengado - totalDeducciones;

    this.resultado.set({
      salarioBase: Math.round(salarioBase),
      auxilioTransporte,
      devengado: Math.round(devengado),
      salud,
      pension,
      totalDeducciones,
      neto: Math.round(neto),
    });
  }
}
