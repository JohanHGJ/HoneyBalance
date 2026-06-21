import {
  Component, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';
import { Factura, FacturaEstado } from '../../models/empresa.models';

type FiltroTab = 'todas' | FacturaEstado;

@Component({
  selector: 'app-empresa-facturacion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, EmpresaBadgeComponent],
  template: `
    <div class="facturacion-page">

      <!-- Header -->
      <div class="fac-header">
        <div>
          <h1 class="fac-title">Facturación</h1>
          <p class="fac-sub">Emite, controla y cobra tus facturas</p>
        </div>
        <button class="fac-btn-add" (click)="abrirModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
          </svg>
          Nueva Factura
        </button>
      </div>

      <!-- KPI Cards -->
      <div class="fac-kpis">
        <div class="fac-kpi fac-kpi--primary">
          <div class="fac-kpi__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="22" height="22">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fac-kpi__body">
            <span class="fac-kpi__label">Total Facturado</span>
            <span class="fac-kpi__value">{{ cfg.formatMonto(store.totalFacturado()) }}</span>
            <span class="fac-kpi__count">{{ store.facturas().length }} {{ store.facturas().length === 1 ? 'factura' : 'facturas' }}</span>
          </div>
        </div>

        <div class="fac-kpi fac-kpi--success">
          <div class="fac-kpi__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="22" height="22">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fac-kpi__body">
            <span class="fac-kpi__label">Cobradas</span>
            <span class="fac-kpi__value">{{ cfg.formatMonto(totalPagadas()) }}</span>
            <span class="fac-kpi__count">{{ store.facturasPagadas().length }} {{ store.facturasPagadas().length === 1 ? 'factura' : 'facturas' }}</span>
          </div>
        </div>

        <div class="fac-kpi fac-kpi--warning">
          <div class="fac-kpi__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="22" height="22">
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fac-kpi__body">
            <span class="fac-kpi__label">Pendientes</span>
            <span class="fac-kpi__value">{{ cfg.formatMonto(totalPendientes()) }}</span>
            <span class="fac-kpi__count">{{ store.facturasPendientes().length }} {{ store.facturasPendientes().length === 1 ? 'factura' : 'facturas' }}</span>
          </div>
        </div>

        <div class="fac-kpi fac-kpi--danger">
          <div class="fac-kpi__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="22" height="22">
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="fac-kpi__body">
            <span class="fac-kpi__label">Vencidas</span>
            <span class="fac-kpi__value">{{ cfg.formatMonto(totalVencidas()) }}</span>
            <span class="fac-kpi__count">{{ store.facturasVencidas().length }} {{ store.facturasVencidas().length === 1 ? 'factura' : 'facturas' }}</span>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="fac-filters">
        <div class="fac-tabs">
          @for (tab of tabs; track tab.key) {
            <button class="fac-tab" [class.fac-tab--active]="filtroActivo() === tab.key"
                    (click)="filtroActivo.set(tab.key)">
              {{ tab.label }}{{ tab.count() > 0 ? ' (' + tab.count() + ')' : '' }}
            </button>
          }
        </div>
        <input class="fac-search" type="text" placeholder="Buscar factura..."
               [(ngModel)]="busqueda" />
      </div>

      <!-- Table -->
      @if (facturasFiltradas().length > 0) {
        <div class="fac-table-wrap">
          <table class="fac-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Cliente</th>
                <th>Concepto</th>
                <th>Monto</th>
                <th>Emisión</th>
                <th>Vencimiento</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (f of facturasFiltradas(); track f.id) {
                <tr [class.fac-row--vencida]="f.estado === 'vencida'">
                  <td class="fac-col-num">{{ f.numero }}</td>
                  <td class="fac-col-cliente">{{ f.cliente }}</td>
                  <td class="fac-col-concepto">{{ f.concepto }}</td>
                  <td class="fac-col-monto">{{ cfg.formatMonto(f.monto) }}</td>
                  <td class="fac-col-fecha">{{ f.fecha }}</td>
                  <td class="fac-col-fecha">{{ f.vencimiento }}</td>
                  <td>
                    <app-empresa-badge [variant]="badgeVariant(f.estado)">
                      {{ estadoLabel(f.estado) }}
                    </app-empresa-badge>
                  </td>
                  <td class="fac-col-actions">
                    @if (f.estado !== 'pagada') {
                      <button class="fac-action fac-action--cobro" title="Registrar cobro"
                              (click)="abrirCobro(f)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="15" height="15">
                          <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                      </button>
                    }
                    <button class="fac-action fac-action--edit" title="Editar"
                            (click)="abrirModal(f)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="15" height="15">
                        <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </button>
                    <button class="fac-action fac-action--del" title="Eliminar"
                            (click)="abrirEliminar(f)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="15" height="15">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="fac-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <p>No hay facturas{{ filtroActivo() !== 'todas' ? ' ' + filtroActivo() + 's' : '' }}</p>
          @if (filtroActivo() === 'todas') {
            <button class="fac-btn-add" (click)="abrirModal()">Crear primera factura</button>
          }
        </div>
      }
    </div>

    <!-- ── Modal Add/Edit ────────────────────────────────────── -->
    @if (modalVisible()) {
      <div class="fac-overlay" (click)="cerrarModal()">
        <div class="fac-modal" (click)="$event.stopPropagation()">
          <div class="fac-modal__head">
            <h2>{{ editando() ? 'Editar Factura' : 'Nueva Factura' }}</h2>
            <button class="fac-modal__close" (click)="cerrarModal()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
          <div class="fac-modal__body">
            <div class="fac-field">
              <label>Cliente</label>
              <input [(ngModel)]="form.cliente" placeholder="Nombre del cliente" />
            </div>
            <div class="fac-field">
              <label>Concepto</label>
              <input [(ngModel)]="form.concepto" placeholder="Descripción del servicio" />
            </div>
            <div class="fac-field">
              <label>Monto</label>
              <input [(ngModel)]="form.monto" type="number" min="0" placeholder="0.00" />
            </div>
            <div class="fac-field-row">
              <div class="fac-field">
                <label>Fecha de emisión</label>
                <input [(ngModel)]="form.fecha" type="date" />
              </div>
              <div class="fac-field">
                <label>Fecha de vencimiento</label>
                <input [(ngModel)]="form.vencimiento" type="date" />
              </div>
            </div>
            <div class="fac-field">
              <label>Estado</label>
              <select [(ngModel)]="form.estado">
                <option value="pendiente">Pendiente</option>
                <option value="pagada">Pagada</option>
                <option value="vencida">Vencida</option>
              </select>
            </div>
          </div>
          <div class="fac-modal__foot">
            <button class="fac-btn-sec" (click)="cerrarModal()">Cancelar</button>
            <button class="fac-btn-add" (click)="guardar()" [disabled]="!formularioValido()">
              {{ editando() ? 'Guardar cambios' : 'Crear factura' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ── Modal Registrar Cobro ─────────────────────────────── -->
    @if (cobroVisible()) {
      <div class="fac-overlay" (click)="cerrarCobro()">
        <div class="fac-modal fac-modal--sm" (click)="$event.stopPropagation()">
          <div class="fac-modal__head">
            <h2>Registrar Cobro</h2>
            <button class="fac-modal__close" (click)="cerrarCobro()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
          <div class="fac-modal__body">
            @if (facturaSeleccionada(); as f) {
              <div class="fac-cobro-info">
                <div class="fac-cobro-row">
                  <span>Factura</span><strong>{{ f.numero }}</strong>
                </div>
                <div class="fac-cobro-row">
                  <span>Cliente</span><strong>{{ f.cliente }}</strong>
                </div>
                <div class="fac-cobro-row">
                  <span>Monto</span>
                  <strong class="fac-cobro-monto">{{ cfg.formatMonto(f.monto) }}</strong>
                </div>
              </div>
            }
            <div class="fac-field">
              <label>Acreditar en cuenta</label>
              <select [(ngModel)]="cuentaCobroId">
                <option value="">— Sin acreditar —</option>
                @for (c of store.cuentas(); track c.id) {
                  <option [value]="c.id">{{ c.nombre }} ({{ c.banco }})</option>
                }
              </select>
            </div>
          </div>
          <div class="fac-modal__foot">
            <button class="fac-btn-sec" (click)="cerrarCobro()">Cancelar</button>
            <button class="fac-btn-success" (click)="confirmarCobro()">
              Confirmar cobro
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ── Modal Eliminar ────────────────────────────────────── -->
    @if (eliminarVisible()) {
      <div class="fac-overlay" (click)="cerrarEliminar()">
        <div class="fac-modal fac-modal--sm" (click)="$event.stopPropagation()">
          <div class="fac-modal__head">
            <h2>Eliminar Factura</h2>
            <button class="fac-modal__close" (click)="cerrarEliminar()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
          <div class="fac-modal__body">
            <p class="fac-del-txt">
              ¿Eliminar la factura <strong>{{ facturaSeleccionada()?.numero }}</strong>
              de <strong>{{ facturaSeleccionada()?.cliente }}</strong>?
              Esta acción no se puede deshacer.
            </p>
          </div>
          <div class="fac-modal__foot">
            <button class="fac-btn-sec" (click)="cerrarEliminar()">Cancelar</button>
            <button class="fac-btn-danger" (click)="confirmarEliminar()">Eliminar</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }

    .facturacion-page {
      max-width: 1200px;
      font-family: 'Inter', sans-serif;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* Header */
    .fac-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .fac-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--hb-e-text);
      margin: 0 0 4px;
    }
    .fac-sub { font-size: 14px; color: var(--hb-e-text-muted); margin: 0; }

    /* KPIs */
    .fac-kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .fac-kpi {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 20px;
      border-radius: 14px;
      border: 1px solid var(--hb-e-card-border);
      background: var(--hb-e-surface);
    }
    .fac-kpi__icon {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .fac-kpi--primary .fac-kpi__icon { background: var(--hb-e-primary-dim); color: var(--hb-e-primary); }
    .fac-kpi--success .fac-kpi__icon { background: var(--hb-e-success-dim); color: var(--hb-e-success); }
    .fac-kpi--warning .fac-kpi__icon { background: var(--hb-e-warning-dim); color: var(--hb-e-warning); }
    .fac-kpi--danger  .fac-kpi__icon { background: var(--hb-e-danger-dim);  color: var(--hb-e-danger); }

    .fac-kpi__body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .fac-kpi__label { font-size: 12px; color: var(--hb-e-text-muted); font-weight: 500; }
    .fac-kpi__value { font-size: 20px; font-weight: 700; color: var(--hb-e-text); }
    .fac-kpi__count { font-size: 11px; color: var(--hb-e-text-muted); }

    /* Filters */
    .fac-filters {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 16px;
    }
    .fac-tabs { display: flex; gap: 4px; }
    .fac-tab {
      padding: 7px 14px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--hb-e-text-muted);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      transition: all 0.15s;
      white-space: nowrap;
      &:hover { background: var(--hb-e-surface-active); color: var(--hb-e-text-sec); }
      &--active {
        background: var(--hb-e-primary-dim);
        border-color: rgba(var(--hb-e-primary-rgb), 0.25);
        color: var(--hb-e-primary);
      }
    }
    .fac-search {
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid var(--hb-e-border);
      background: var(--hb-e-surface);
      color: var(--hb-e-text);
      font-size: 13px;
      font-family: 'Inter', sans-serif;
      width: 220px;
      outline: none;
      &:focus { border-color: var(--hb-e-primary); }
      &::placeholder { color: var(--hb-e-text-muted); }
    }

    /* Table */
    .fac-table-wrap {
      border: 1px solid var(--hb-e-card-border);
      border-radius: 14px;
      overflow: hidden;
    }
    .fac-table {
      width: 100%;
      border-collapse: collapse;
      th, td { padding: 12px 16px; text-align: left; font-family: 'Inter', sans-serif; }
      th {
        font-size: 11px;
        font-weight: 600;
        color: var(--hb-e-text-muted);
        letter-spacing: 0.06em;
        text-transform: uppercase;
        background: var(--hb-e-surface);
        border-bottom: 1px solid var(--hb-e-border);
      }
      td {
        font-size: 13px;
        color: var(--hb-e-text-sec);
        border-bottom: 1px solid var(--hb-e-border);
        vertical-align: middle;
      }
      tr:last-child td { border-bottom: none; }
      tr td { background: var(--hb-e-bg); transition: background 0.1s; }
      tr:hover td { background: var(--hb-e-surface); }
    }
    .fac-row--vencida td { border-left: 2px solid var(--hb-e-danger); }
    .fac-col-num { color: var(--hb-e-primary) !important; font-weight: 600 !important; width: 90px; }
    .fac-col-monto { font-weight: 600 !important; color: var(--hb-e-text) !important; width: 110px; }
    .fac-col-fecha { width: 130px; }
    .fac-col-cliente { font-weight: 500 !important; color: var(--hb-e-text) !important; }
    .fac-col-concepto { color: var(--hb-e-text-muted) !important; }
    .fac-col-actions { width: 110px; }

    /* Actions */
    .fac-action {
      background: transparent;
      border: 1px solid var(--hb-e-border);
      border-radius: 8px;
      padding: 5px 7px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s;
      margin-right: 4px;
      &:last-child { margin-right: 0; }
      &--cobro { color: var(--hb-e-success); &:hover { background: var(--hb-e-success-dim); border-color: var(--hb-e-success); } }
      &--edit  { color: var(--hb-e-text-muted); &:hover { background: var(--hb-e-surface-active); color: var(--hb-e-text); } }
      &--del   { color: var(--hb-e-danger); &:hover { background: var(--hb-e-danger-dim); border-color: var(--hb-e-danger); } }
    }

    /* Empty */
    .fac-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 60px 20px;
      color: var(--hb-e-text-muted);
      p { margin: 0; font-size: 15px; }
    }

    /* Buttons */
    .fac-btn-add {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 18px;
      border-radius: 10px;
      background: var(--hb-e-primary);
      color: #000;
      font-size: 14px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      border: none;
      cursor: pointer;
      transition: opacity 0.15s;
      &:hover { opacity: 0.85; }
      &:disabled { opacity: 0.4; cursor: not-allowed; }
    }
    .fac-btn-sec {
      padding: 9px 18px;
      border-radius: 10px;
      background: transparent;
      color: var(--hb-e-text-sec);
      font-size: 14px;
      font-family: 'Inter', sans-serif;
      border: 1px solid var(--hb-e-border);
      cursor: pointer;
      &:hover { background: var(--hb-e-surface-active); }
    }
    .fac-btn-success {
      padding: 9px 18px;
      border-radius: 10px;
      background: var(--hb-e-success);
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      border: none;
      cursor: pointer;
      &:hover { opacity: 0.85; }
    }
    .fac-btn-danger {
      padding: 9px 18px;
      border-radius: 10px;
      background: var(--hb-e-danger);
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      border: none;
      cursor: pointer;
      &:hover { opacity: 0.85; }
    }

    /* Modal overlay */
    .fac-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.55);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(4px);
    }
    .fac-modal {
      width: 560px;
      max-width: 95vw;
      background: var(--hb-e-surface);
      border: 1px solid var(--hb-e-card-border);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(0,0,0,0.35);
      &--sm { width: 400px; }
    }
    .fac-modal__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px 16px;
      border-bottom: 1px solid var(--hb-e-border);
      h2 { margin: 0; font-size: 17px; font-weight: 700; color: var(--hb-e-text); font-family: 'Inter', sans-serif; }
    }
    .fac-modal__close {
      background: transparent;
      border: none;
      color: var(--hb-e-text-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      &:hover { color: var(--hb-e-text); }
    }
    .fac-modal__body { padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
    .fac-modal__foot {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 16px 24px 20px;
      border-top: 1px solid var(--hb-e-border);
    }

    /* Fields */
    .fac-field { display: flex; flex-direction: column; gap: 6px; }
    .fac-field label { font-size: 12px; font-weight: 600; color: var(--hb-e-text-muted); font-family: 'Inter', sans-serif; }
    .fac-field input, .fac-field select {
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid var(--hb-e-border);
      background: var(--hb-e-bg);
      color: var(--hb-e-text);
      font-size: 14px;
      font-family: 'Inter', sans-serif;
      outline: none;
      &:focus { border-color: var(--hb-e-primary); }
    }
    .fac-field select option { background: var(--hb-e-surface); }
    .fac-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

    /* Cobro info */
    .fac-cobro-info {
      background: var(--hb-e-bg);
      border: 1px solid var(--hb-e-border);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .fac-cobro-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      span { color: var(--hb-e-text-muted); }
      strong { color: var(--hb-e-text); }
    }
    .fac-cobro-monto { color: var(--hb-e-success) !important; font-size: 16px; }

    /* Delete text */
    .fac-del-txt {
      font-size: 14px;
      color: var(--hb-e-text-sec);
      line-height: 1.6;
      margin: 0;
      font-family: 'Inter', sans-serif;
    }
  `],
})
export class EmpresaFacturacionComponent {
  readonly store = inject(EmpresaStoreService);
  readonly cfg   = inject(EmpresaConfigService);

  filtroActivo = signal<FiltroTab>('todas');
  busqueda     = '';

  modalVisible    = signal(false);
  cobroVisible    = signal(false);
  eliminarVisible = signal(false);
  editando        = signal<Factura | null>(null);
  facturaSeleccionada = signal<Factura | null>(null);
  cuentaCobroId   = '';

  form = {
    cliente:     '',
    concepto:    '',
    monto:       0,
    fecha:       new Date().toISOString().split('T')[0],
    vencimiento: '',
    estado:      'pendiente' as FacturaEstado,
  };

  readonly totalPagadas = computed(() =>
    this.store.facturasPagadas().reduce((s, f) => s + f.monto, 0),
  );
  readonly totalPendientes = computed(() =>
    this.store.facturasPendientes().reduce((s, f) => s + f.monto, 0),
  );
  readonly totalVencidas = computed(() =>
    this.store.facturasVencidas().reduce((s, f) => s + f.monto, 0),
  );

  readonly tabs = [
    { key: 'todas'     as FiltroTab, label: 'Todas',     count: computed(() => this.store.facturas().length) },
    { key: 'pendiente' as FiltroTab, label: 'Pendientes', count: computed(() => this.store.facturasPendientes().length) },
    { key: 'pagada'    as FiltroTab, label: 'Pagadas',    count: computed(() => this.store.facturasPagadas().length) },
    { key: 'vencida'   as FiltroTab, label: 'Vencidas',   count: computed(() => this.store.facturasVencidas().length) },
  ];

  readonly facturasFiltradas = computed(() => {
    let list = this.store.facturas();
    if (this.filtroActivo() !== 'todas') {
      list = list.filter(f => f.estado === this.filtroActivo());
    }
    const q = this.busqueda.toLowerCase().trim();
    if (q) {
      list = list.filter(f =>
        f.cliente.toLowerCase().includes(q) ||
        f.concepto.toLowerCase().includes(q) ||
        f.numero.toLowerCase().includes(q),
      );
    }
    return list;
  });

  formularioValido() {
    return this.form.cliente.trim() && this.form.concepto.trim() &&
           this.form.monto > 0 && this.form.fecha && this.form.vencimiento;
  }

  badgeVariant(estado: FacturaEstado): BadgeVariant {
    const map: Record<FacturaEstado, BadgeVariant> = {
      pagada:    'success',
      pendiente: 'warning',
      vencida:   'danger',
    };
    return map[estado];
  }

  estadoLabel(estado: FacturaEstado): string {
    const map: Record<FacturaEstado, string> = {
      pagada:    'Pagada',
      pendiente: 'Pendiente',
      vencida:   'Vencida',
    };
    return map[estado];
  }

  abrirModal(factura?: Factura) {
    if (factura) {
      this.editando.set(factura);
      this.form = {
        cliente:     factura.cliente,
        concepto:    factura.concepto,
        monto:       factura.monto,
        fecha:       factura.fecha,
        vencimiento: factura.vencimiento,
        estado:      factura.estado,
      };
    } else {
      this.editando.set(null);
      this.form = {
        cliente:     '',
        concepto:    '',
        monto:       0,
        fecha:       new Date().toISOString().split('T')[0],
        vencimiento: '',
        estado:      'pendiente',
      };
    }
    this.modalVisible.set(true);
  }

  cerrarModal() { this.modalVisible.set(false); }

  guardar() {
    if (!this.formularioValido()) return;
    const data = {
      cliente:     this.form.cliente.trim(),
      concepto:    this.form.concepto.trim(),
      monto:       +this.form.monto,
      fecha:       this.form.fecha,
      vencimiento: this.form.vencimiento,
      estado:      this.form.estado,
    };
    const editando = this.editando();
    if (editando) {
      this.store.updateFactura(editando.id, data);
    } else {
      this.store.addFactura(data);
    }
    this.cerrarModal();
  }

  abrirCobro(factura: Factura) {
    this.facturaSeleccionada.set(factura);
    this.cuentaCobroId = this.store.cuentas()[0]?.id ?? '';
    this.cobroVisible.set(true);
  }

  cerrarCobro() { this.cobroVisible.set(false); this.facturaSeleccionada.set(null); }

  confirmarCobro() {
    const f = this.facturaSeleccionada();
    if (!f) return;
    this.store.marcarFacturaPagada(f.id, this.cuentaCobroId);
    this.cerrarCobro();
  }

  abrirEliminar(factura: Factura) {
    this.facturaSeleccionada.set(factura);
    this.eliminarVisible.set(true);
  }

  cerrarEliminar() { this.eliminarVisible.set(false); this.facturaSeleccionada.set(null); }

  confirmarEliminar() {
    const f = this.facturaSeleccionada();
    if (!f) return;
    this.store.deleteFactura(f.id);
    this.cerrarEliminar();
  }
}
