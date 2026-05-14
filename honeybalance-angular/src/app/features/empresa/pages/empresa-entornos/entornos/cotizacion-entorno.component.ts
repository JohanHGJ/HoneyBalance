import { Component, signal, computed, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EntornoStorageService } from '../../../../entornos-personales/services/entorno-storage.service';
import { ExportPdfService } from '../../../../entornos-personales/services/export-pdf.service';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { HistorialPanelComponent } from '../../../../entornos-personales/components/historial-panel/historial-panel.component';
import { RegistroGuardado } from '../../../../entornos-personales/models/registro-guardado.model';
import { PdfSection } from '../../../../entornos-personales/models/pdf.model';

interface ItemCotizacion {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
}

type CotTab = 'formulario' | 'preview';


@Component({
  selector: 'app-cotizacion-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  template: `
    <div class="cot-page">
      <!-- ① Cabecera del módulo -->
      <div class="cot-page-header">
        <div class="cot-module-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            width="22"
            height="22"
          >
            <path
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div>
          <h2 class="cot-module-title">Generador de Cotizaciones</h2>
          <p class="cot-module-sub">Crea cotizaciones profesionales con ítems, descuentos e IVA</p>
        </div>
      </div>

      <!-- ② Banner informativo -->
      <div class="cot-info-banner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="15"
          height="15"
          class="cot-banner-icon"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span
          >Completa los datos del <strong>emisor, cliente e ítems</strong>, luego previsualiza el
          documento antes de guardar.</span
        >
      </div>

      <!-- ③ Tabs -->
      <div class="cot-tabs">
        <button
          class="cot-tab"
          [class.cot-tab--active]="tab() === 'formulario'"
          (click)="tab.set('formulario')"
        >
          Formulario
        </button>
        <button
          class="cot-tab"
          [class.cot-tab--active]="tab() === 'preview'"
          (click)="tab.set('preview')"
        >
          Vista previa
        </button>
      </div>

      <!-- ④ Tab Formulario -->
      @if (tab() === 'formulario') {
        <div class="cot-form-body">
          <!-- Número -->
          <div class="cot-field" style="max-width:180px">
            <label class="cot-label">Número de cotización</label>
            <input class="cot-input" [(ngModel)]="numeroCotizacion" placeholder="001" />
          </div>

          <!-- Emisor -->
          <div class="cot-section-label">Datos del Emisor</div>
          <div class="cot-row-4">
            <div class="cot-field">
              <label class="cot-label">Nombre / Empresa</label>
              <input class="cot-input" [(ngModel)]="emisorNombre" placeholder="Tu empresa" />
            </div>
            <div class="cot-field">
              <label class="cot-label">NIT</label>
              <input class="cot-input" [(ngModel)]="emisorNit" placeholder="900.000.000-0" />
            </div>
            <div class="cot-field">
              <label class="cot-label">Dirección</label>
              <input
                class="cot-input"
                [(ngModel)]="emisorDireccion"
                placeholder="Calle 10 #20-30"
              />
            </div>
            <div class="cot-field">
              <label class="cot-label">Teléfono</label>
              <input
                class="cot-input"
                [(ngModel)]="emisorTelefono"
                placeholder="+57 300 000 0000"
              />
            </div>
          </div>

          <!-- Cliente -->
          <div class="cot-section-label">Datos del Cliente</div>
          <div class="cot-row-3">
            <div class="cot-field">
              <label class="cot-label">Nombre</label>
              <input class="cot-input" [(ngModel)]="clienteNombre" placeholder="Cliente" />
            </div>
            <div class="cot-field">
              <label class="cot-label">NIT</label>
              <input class="cot-input" [(ngModel)]="clienteNit" placeholder="800.000.000-1" />
            </div>
            <div class="cot-field">
              <label class="cot-label">Dirección</label>
              <input
                class="cot-input"
                [(ngModel)]="clienteDireccion"
                placeholder="Dirección cliente"
              />
            </div>
          </div>

          <!-- Ítems -->
          <div class="cot-items-header">
            <span class="cot-section-label" style="margin:0">Ítems</span>
            <button class="cot-btn-add-item" (click)="agregarItem()">+ Agregar ítem</button>
          </div>

          <div class="cot-items-head">
            <span style="flex:1">Descripción</span>
            <span style="width:70px;text-align:right">Cant.</span>
            <span style="width:120px;text-align:right">Precio unit.</span>
            <span style="width:80px;text-align:right">Desc %</span>
            <span style="width:32px"></span>
          </div>

          @for (item of items(); track $index; let i = $index) {
            <div class="cot-item-row">
              <div class="cot-field" style="flex:1">
                <input class="cot-input" [(ngModel)]="item.descripcion" placeholder="Descripción" />
              </div>
              <div class="cot-field" style="width:70px">
                <input
                  class="cot-input"
                  [(ngModel)]="item.cantidad"
                  type="number"
                  min="1"
                  style="text-align:right"
                />
              </div>
              <div class="cot-field" style="width:120px">
                <input
                  class="cot-input"
                  [(ngModel)]="item.precioUnitario"
                  type="number"
                  min="0"
                  style="text-align:right"
                />
              </div>
              <div class="cot-field" style="width:80px">
                <input
                  class="cot-input"
                  [(ngModel)]="item.descuento"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0"
                  style="text-align:right"
                />
              </div>
              <button class="cot-btn-del" (click)="eliminarItem(i)">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  width="13"
                  height="13"
                >
                  <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round" />
                </svg>
              </button>
            </div>
          }

          <!-- Totales globales -->
          <div class="cot-row-2" style="max-width:400px">
            <div class="cot-field">
              <label class="cot-label">IVA global (%)</label>
              <input class="cot-input" [(ngModel)]="iva" type="number" min="0" placeholder="19" />
            </div>
          </div>

          <!-- Condiciones -->
          <div class="cot-section-label">Condiciones</div>
          <div class="cot-field">
            <textarea
              class="cot-input cot-textarea"
              [(ngModel)]="condiciones"
              placeholder="Ej: Válida por 30 días. Forma de pago: 50% anticipado, 50% contra entrega."
            ></textarea>
          </div>

          <button class="cot-btn-calc" (click)="tab.set('preview')">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              width="16"
              height="16"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Ver vista previa
          </button>
        </div>
      }

      <!-- ⑤ Tab Vista previa -->
      @if (tab() === 'preview') {
        <div class="cot-preview-doc">
          <!-- Header documento -->
          <div class="cot-doc-header">
            <div>
              <div class="cot-doc-empresa">{{ emisorNombre || 'Mi Empresa' }}</div>
              @if (emisorNit) {
                <div class="cot-doc-meta">NIT: {{ emisorNit }}</div>
              }
              @if (emisorDireccion) {
                <div class="cot-doc-meta">{{ emisorDireccion }}</div>
              }
              @if (emisorTelefono) {
                <div class="cot-doc-meta">{{ emisorTelefono }}</div>
              }
            </div>
            <div style="text-align:right">
              <div class="cot-doc-label">COTIZACIÓN</div>
              <div class="cot-doc-num">#{{ numeroCotizacion || '001' }}</div>
            </div>
          </div>

          <!-- Cliente -->
          <div class="cot-doc-cliente">
            <span class="cot-doc-meta">Para: </span>
            <strong>{{ clienteNombre || 'Cliente' }}</strong>
            @if (clienteNit) {
              <span class="cot-doc-meta"> · NIT {{ clienteNit }}</span>
            }
            @if (clienteDireccion) {
              <span class="cot-doc-meta"> · {{ clienteDireccion }}</span>
            }
          </div>

          <!-- Tabla de ítems -->
          <table class="cot-doc-table">
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Cant.</th>
                <th>P. Unit.</th>
                <th>Desc.</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              @for (item of items(); track $index) {
                <tr>
                  <td>{{ item.descripcion || '—' }}</td>
                  <td>{{ item.cantidad }}</td>
                  <td>{{ item.precioUnitario | currency: '$' : 'symbol' : '1.0-0' }}</td>
                  <td>{{ item.descuento > 0 ? item.descuento + '%' : '—' }}</td>
                  <td>{{ itemTotal(item) | currency: '$' : 'symbol' : '1.0-0' }}</td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Totales -->
          <div class="cot-doc-totales">
            <div class="cot-tot-row">
              <span>Subtotal</span
              ><span>{{ subtotal() | currency: '$' : 'symbol' : '1.0-2' }}</span>
            </div>
            @if (totalDescuento() > 0) {
              <div class="cot-tot-row cot-tot-row--neg">
                <span>Descuentos</span
                ><span>− {{ totalDescuento() | currency: '$' : 'symbol' : '1.0-2' }}</span>
              </div>
            }
            <div class="cot-tot-row">
              <span>Base IVA</span><span>{{ baseIva() | currency: '$' : 'symbol' : '1.0-2' }}</span>
            </div>
            @if (+iva > 0) {
              <div class="cot-tot-row">
                <span>IVA ({{ iva }}%)</span
                ><span>{{ montoIva() | currency: '$' : 'symbol' : '1.0-2' }}</span>
              </div>
            }
            <div class="cot-tot-row cot-tot-row--total">
              <span>Total</span><span>{{ total() | currency: '$' : 'symbol' : '1.0-2' }}</span>
            </div>
          </div>

          <!-- Condiciones -->
          @if (condiciones) {
            <div class="cot-doc-condiciones">
              <div class="cot-doc-cond-title">Condiciones</div>
              <div class="cot-doc-cond-body">{{ condiciones }}</div>
            </div>
          }

          <button class="cot-btn-back" (click)="tab.set('formulario')">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              width="14"
              height="14"
            >
              <path d="M15 18l-6-6 6-6" stroke-linecap="round" />
            </svg>
            Volver al formulario
          </button>

          <!-- Acciones guardar / PDF -->
          <div class="cot-actions">
            <button class="cot-btn-save" (click)="guardar()">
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
                    : 'Guardar cotización'
              }}
            </button>
            <button class="cot-btn-pdf" (click)="exportarPdf()">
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
                <polyline points="14 2 14 8 20 8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Exportar PDF
            </button>
          </div>
        </div>
      }

      <!-- Historial de cotizaciones guardadas -->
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
      .cot-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
        margin: 0 auto;
        padding: 24px 0;
      }

      /* Cabecera */
      .cot-page-header {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .cot-module-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        flex-shrink: 0;
        background: rgba(168, 85, 247, 0.12);
        border: 1px solid rgba(168, 85, 247, 0.25);
        color: #a855f7;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .cot-module-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .cot-module-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
        line-height: 1.5;
      }

      /* Banner */
      .cot-info-banner {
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
      .cot-banner-icon {
        color: var(--hb-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* Tabs */
      .cot-tabs {
        display: flex;
        gap: 4px;
        padding: 4px;
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-border);
        border-radius: 12px;
        width: fit-content;
      }
      .cot-tab {
        padding: 8px 18px;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: var(--hb-e-text-muted);
        font-size: 13px;
        font-weight: 500;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: all 0.15s;
        &--active {
          background: #a855f7;
          color: #fff;
          font-weight: 600;
        }
        &:not(.cot-tab--active):hover {
          color: var(--hb-e-text);
        }
      }

      /* Formulario */
      .cot-form-body {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 22px 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .cot-section-label {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
        padding-top: 4px;
        border-top: 1px solid var(--hb-e-border);
      }
      .cot-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .cot-row-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 12px;
      }
      .cot-row-4 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr;
        gap: 12px;
      }
      .cot-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .cot-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--hb-e-text-muted);
      }
      .cot-input {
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
          border-color: rgba(168, 85, 247, 0.5);
          box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.08);
        }
        &::placeholder {
          color: var(--hb-e-text-muted);
        }
      }
      .cot-textarea {
        resize: vertical;
        min-height: 72px;
      }

      .cot-items-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .cot-items-head {
        display: flex;
        gap: 10px;
        padding: 0 0 6px;
        border-bottom: 1px solid var(--hb-e-border);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--hb-e-text-muted);
      }
      .cot-item-row {
        display: flex;
        align-items: flex-end;
        gap: 10px;
      }
      .cot-btn-add-item {
        padding: 5px 12px;
        border-radius: 8px;
        border: 1px solid rgba(168, 85, 247, 0.3);
        background: rgba(168, 85, 247, 0.1);
        color: #a855f7;
        font-size: 12px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        &:hover {
          background: rgba(168, 85, 247, 0.18);
        }
      }
      .cot-btn-del {
        padding: 7px;
        border-radius: 8px;
        border: 1px solid var(--hb-e-border);
        flex-shrink: 0;
        background: transparent;
        color: var(--hb-e-danger);
        cursor: pointer;
        display: flex;
        align-items: center;
        &:hover {
          background: var(--hb-e-danger-dim);
        }
      }
      .cot-btn-calc {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 4px;
        padding: 12px 20px;
        border-radius: 10px;
        background: linear-gradient(135deg, #a855f7, #9333ea);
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

      /* Vista previa */
      .cot-preview-doc {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 14px;
        padding: 28px 32px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        max-width: 680px;
      }
      .cot-doc-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 16px;
        border-bottom: 1px solid var(--hb-e-border);
      }
      .cot-doc-empresa {
        font-size: 20px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin-bottom: 4px;
      }
      .cot-doc-meta {
        font-size: 12px;
        color: var(--hb-e-text-muted);
        line-height: 1.6;
      }
      .cot-doc-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.1em;
        color: #a855f7;
      }
      .cot-doc-num {
        font-size: 20px;
        font-weight: 700;
        color: var(--hb-e-text);
      }
      .cot-doc-cliente {
        font-size: 13px;
        color: var(--hb-e-text-sec);
        strong {
          color: var(--hb-e-text);
        }
      }
      .cot-doc-table {
        width: 100%;
        border-collapse: collapse;
        th,
        td {
          padding: 9px 10px;
          text-align: right;
          font-size: 12px;
          font-family: 'Inter', sans-serif;
        }
        th {
          border-bottom: 1px solid var(--hb-e-border);
          color: var(--hb-e-text-muted);
          font-weight: 600;
        }
        td {
          color: var(--hb-e-text-sec);
          border-bottom: 1px solid var(--hb-e-border);
        }
        th:first-child,
        td:first-child {
          text-align: left;
        }
      }
      .cot-doc-totales {
        border-top: 1px solid var(--hb-e-border);
        padding-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .cot-tot-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: var(--hb-e-text-sec);
        &--neg {
          color: var(--hb-e-danger);
        }
        &--total {
          font-size: 16px;
          font-weight: 700;
          color: #a855f7;
          padding-top: 8px;
          border-top: 1px solid var(--hb-e-border);
          margin-top: 4px;
        }
      }
      .cot-doc-condiciones {
        padding: 14px;
        background: var(--hb-e-bg);
        border: 1px solid var(--hb-e-border);
        border-radius: 10px;
      }
      .cot-doc-cond-title {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: var(--hb-e-text-muted);
        margin-bottom: 6px;
      }
      .cot-doc-cond-body {
        font-size: 13px;
        color: var(--hb-e-text-sec);
        line-height: 1.6;
        white-space: pre-wrap;
      }
      .cot-btn-back {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 9px 16px;
        border-radius: 9px;
        border: 1px solid var(--hb-e-border);
        background: transparent;
        color: var(--hb-e-text-sec);
        font-size: 13px;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        width: fit-content;
        &:hover {
          background: var(--hb-e-surface-active);
          color: var(--hb-e-text);
        }
      }

      /* Acciones guardar / PDF */
      .cot-actions {
        display: flex;
        gap: 10px;
      }
      .cot-btn-save {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 9px;
        border: 1px solid rgba(168, 85, 247, 0.35);
        background: rgba(168, 85, 247, 0.1);
        color: #a855f7;
        font-size: 13px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        transition: background 0.15s;
        &:hover {
          background: rgba(168, 85, 247, 0.18);
        }
      }
      .cot-btn-pdf {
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
        .cot-row-4,
        .cot-row-3,
        .cot-row-2 {
          grid-template-columns: 1fr;
        }
        .cot-actions {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class CotizacionEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);
  private cfg = inject(EmpresaConfigService);

  tab = signal<CotTab>('formulario');
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  numeroCotizacion = '001';
  emisorNombre = '';
  emisorNit = '';
  emisorDireccion = '';
  emisorTelefono = '';
  clienteNombre = '';
  clienteNit = '';
  clienteDireccion = '';
  condiciones = '';
  iva = 19;

  items = signal<ItemCotizacion[]>([
    { descripcion: '', cantidad: 1, precioUnitario: 0, descuento: 0 },
  ]);

  itemTotal(item: ItemCotizacion): number {
    const bruto = item.cantidad * item.precioUnitario;
    return bruto * (1 - (item.descuento || 0) / 100);
  }

  readonly subtotal = computed(() =>
    this.items().reduce((s, i) => s + i.cantidad * i.precioUnitario, 0),
  );
  readonly totalDescuento = computed(() =>
    this.items().reduce(
      (s, i) => s + (i.cantidad * i.precioUnitario * (i.descuento || 0)) / 100,
      0,
    ),
  );
  readonly baseIva = computed(() => this.subtotal() - this.totalDescuento());
  readonly montoIva = computed(() => (this.baseIva() * (+this.iva || 0)) / 100);
  readonly total = computed(() => this.baseIva() + this.montoIva());

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-cotizacion'));
    this.entornoStorage
      .obtenerRegistros$('emp-cotizacion')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  agregarItem() {
    this.items.update((list) => [
      ...list,
      { descripcion: '', cantidad: 1, precioUnitario: 0, descuento: 0 },
    ]);
  }
  eliminarItem(i: number) {
    this.items.update((list) => list.filter((_, idx) => idx !== i));
  }

  guardar(): void {
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Cotización #${this.numeroCotizacion || '001'}`,
      subtitulo: `${this.emisorNombre || 'Emisor'} → ${this.clienteNombre || 'Cliente'}`,
      valorPrincipal: this.cfg.formatMonto(this.total()),
      etiqueta: 'Cotización',
      datos: {
        numeroCotizacion: this.numeroCotizacion,
        emisorNombre: this.emisorNombre,
        emisorNit: this.emisorNit,
        emisorDireccion: this.emisorDireccion,
        emisorTelefono: this.emisorTelefono,
        clienteNombre: this.clienteNombre,
        clienteNit: this.clienteNit,
        clienteDireccion: this.clienteDireccion,
        condiciones: this.condiciones,
        iva: this.iva,
        items: this.items(),
        resultado: {
          subtotal: this.subtotal(),
          totalDescuento: this.totalDescuento(),
          baseIva: this.baseIva(),
          montoIva: this.montoIva(),
          total: this.total(),
        },
      },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-cotizacion', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-cotizacion', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos;
    this.numeroCotizacion = (d['numeroCotizacion'] as string) ?? '001';
    this.emisorNombre = (d['emisorNombre'] as string) ?? '';
    this.emisorNit = (d['emisorNit'] as string) ?? '';
    this.emisorDireccion = (d['emisorDireccion'] as string) ?? '';
    this.emisorTelefono = (d['emisorTelefono'] as string) ?? '';
    this.clienteNombre = (d['clienteNombre'] as string) ?? '';
    this.clienteNit = (d['clienteNit'] as string) ?? '';
    this.clienteDireccion = (d['clienteDireccion'] as string) ?? '';
    this.condiciones = (d['condiciones'] as string) ?? '';
    this.iva = (d['iva'] as number) ?? 19;
    this.items.set((d['items'] as ItemCotizacion[]) ?? []);
    this.editandoId.set(registro.id);
    this.tab.set('formulario');
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-cotizacion', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-cotizacion');
  }

  async exportarPdf(dados?: Record<string, unknown>): Promise<void> {
    const d = dados ?? null;
    const items: ItemCotizacion[] = d ? (d['items'] as ItemCotizacion[]) : this.items();
    const res = d
      ? (d['resultado'] as Record<string, number>)
      : {
          subtotal: this.subtotal(),
          totalDescuento: this.totalDescuento(),
          baseIva: this.baseIva(),
          montoIva: this.montoIva(),
          total: this.total(),
        };
    const emisorNombre = d ? (d['emisorNombre'] as string) : this.emisorNombre;
    const clienteNombre = d ? (d['clienteNombre'] as string) : this.clienteNombre;
    const clienteNit = d ? (d['clienteNit'] as string) : this.clienteNit;
    const numeroCotizacion = d ? (d['numeroCotizacion'] as string) : this.numeroCotizacion;
    const ivaVal = d ? (d['iva'] as number) : this.iva;

    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: `Cotización #${numeroCotizacion || '001'}`,
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `Emisor: ${emisorNombre || 'Mi Empresa'} · Cliente: ${clienteNombre || '—'}${clienteNit ? ' · NIT ' + clienteNit : ''}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            { label: 'Subtotal', value: this.cfg.formatMonto(res['subtotal']), highlight: false },
            { label: 'Descuentos', value: this.cfg.formatMonto(res['totalDescuento']) },
            { label: 'Total', value: this.cfg.formatMonto(res['total']), highlight: true },
          ],
        },
      },
      { type: 'divider', data: { label: 'Ítems' } },
      {
        type: 'table',
        data: {
          headers: ['Descripción', 'Cant.', 'P. Unit.', 'Desc.', 'Total'],
          rows: items.map((i) => [
            i.descripcion || '—',
            String(i.cantidad),
            this.cfg.formatMonto(i.precioUnitario),
            i.descuento > 0 ? i.descuento + '%' : '—',
            this.cfg.formatMonto(i.cantidad * i.precioUnitario * (1 - (i.descuento || 0) / 100)),
          ]),
          columnWidths: [40, 10, 20, 10, 20],
        },
      },
      {
        type: 'summary-box',
        data: {
          label: 'Total Cotización',
          value: this.cfg.formatMonto(res['total']),
          variant: 'positive',
          description: `Base IVA: ${this.cfg.formatMonto(res['baseIva'])} · IVA (${ivaVal}%): ${this.cfg.formatMonto(res['montoIva'])}`,
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-cotizacion', sections);
  }
}
