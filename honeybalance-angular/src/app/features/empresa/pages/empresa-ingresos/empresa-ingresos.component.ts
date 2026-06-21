import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';
import { Ingreso, EstadoIngreso } from '../../models/empresa.models';

type IngresoForm = { fecha: string; cliente: string; concepto: string; monto: string; estado: EstadoIngreso; cuentaId: string };
const EMPTY_FORM: IngresoForm = { fecha: '', cliente: '', concepto: '', monto: '', estado: 'cobrado', cuentaId: '' };
const ESTADOS: EstadoIngreso[] = ['cobrado', 'pendiente', 'cancelado'];

function formatDate(iso: string): string {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}
function badgeVariant(estado: EstadoIngreso): BadgeVariant {
  return estado === 'cobrado' ? 'success' : estado === 'pendiente' ? 'warning' : 'muted';
}

@Component({
  selector: 'app-empresa-ingresos',
  standalone: true,
  imports: [CommonModule, FormsModule, EmpresaSectionCardComponent, EmpresaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="eingresos" style="font-family:'Inter',sans-serif">
      <!-- Header -->
      <div class="eingresos__header">
        <div>
          <h1 class="eingresos__title">Ingresos</h1>
          <p class="eingresos__sub">Registra y gestiona tus cobros y entradas de dinero</p>
        </div>
        <button class="eingresos__add-btn" (click)="openModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Agregar Ingreso
        </button>
      </div>

      <!-- Summary cards -->
      <div class="eingresos__summary-grid">
        @for (card of summaryCards(); track card.label; let i = $index) {
          <div class="eingresos__summary-card">
            <div class="eingresos__card-icon" [style.background]="card.iconBg" [style.color]="card.color">
              @switch (i) {
                @case (0) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (1) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (2) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (3) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
              }
            </div>
            <div class="eingresos__card-info">
              <div class="eingresos__summary-label">{{ card.label }}</div>
              <div class="eingresos__summary-value" [style.color]="card.color">{{ card.value }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Tabla -->
      <app-empresa-section-card [title]="'Lista de Ingresos'" [subtitle]="filtered().length + ' registro' + (filtered().length !== 1 ? 's' : '')">
        <div slot="action">
          <div class="eingresos__filters">
            <div class="eingresos__search-wrap">
              <svg class="eingresos__search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" stroke-linecap="round"/></svg>
              <input [(ngModel)]="search" placeholder="Buscar..." class="eingresos__search"/>
            </div>
            <select [(ngModel)]="filterEstado" class="eingresos__select">
              <option value="">Todos los estados</option>
              @for (e of estados; track e) { <option [value]="e">{{ e | titlecase }}</option> }
            </select>
          </div>
        </div>

        <!-- Table header: Fecha | Cliente | Concepto | Monto | Estado | Acciones -->
        <div class="eingresos__table-head">
          @for (h of ['Fecha','Cliente','Concepto','Monto','Estado','']; track h) {
            <div>{{ h }}</div>
          }
        </div>

        @if (filtered().length === 0) {
          <div class="eingresos__empty">
            @if (store.ingresos().length === 0) {
              <div class="eingresos__empty-illustration">
                <svg viewBox="0 0 80 80" fill="none" width="80" height="80">
                  <circle cx="40" cy="40" r="40" fill="rgba(16,185,129,0.08)"/>
                  <circle cx="40" cy="40" r="28" fill="rgba(16,185,129,0.10)"/>
                  <path d="M40 26v14l8 4" stroke="rgba(16,185,129,0.7)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M28 52l4-4m16 0l4 4" stroke="rgba(16,185,129,0.4)" stroke-width="2" stroke-linecap="round"/>
                  <circle cx="40" cy="36" r="2" fill="rgba(16,185,129,0.7)"/>
                </svg>
              </div>
              <div class="eingresos__empty-title">Aún no hay ingresos registrados</div>
              <div class="eingresos__empty-sub">Presiona <strong>"Agregar Ingreso"</strong> para registrar tu primer cobro</div>
            } @else {
              <div class="eingresos__empty-title">Sin resultados para este filtro</div>
              <div class="eingresos__empty-sub">Intenta con otros términos o cambia el estado</div>
            }
          </div>
        } @else {
          @for (row of filtered(); track row.id) {
            <div class="eingresos__table-row">
              <div class="eingresos__table-date">{{ formatDate(row.fecha) }}</div>
              <div class="eingresos__table-cliente">{{ row.cliente }}</div>
              <div class="eingresos__table-concepto">{{ row.concepto }}</div>
              <div class="eingresos__table-monto">+{{ cfg.formatMonto(row.monto) }}</div>
              <div>
                <app-empresa-badge [variant]="badgeVariant(row.estado)">{{ row.estado }}</app-empresa-badge>
              </div>
              <div class="eingresos__table-btns">
                <button class="eingresos__icon-btn" (click)="openEdit(row)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button class="eingresos__icon-btn eingresos__icon-btn--danger" (click)="confirmDelete(row.id)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
              </div>
            </div>
          }
        }
      </app-empresa-section-card>

      <!-- Modal -->
      @if (showModal()) {
        <div class="eingresos__backdrop" (click)="closeModal()">
          <div class="eingresos__modal" (click)="$event.stopPropagation()">
            <div class="eingresos__modal-header">
              <h2>{{ editId() ? 'Editar Ingreso' : 'Agregar Ingreso' }}</h2>
              <button class="eingresos__modal-close" (click)="closeModal()">×</button>
            </div>
            <div class="eingresos__modal-body">
              <div class="eingresos__field"><label>¿Quién te pagó?</label><input [(ngModel)]="form().cliente" placeholder="Nombre del cliente" class="eingresos__input"/></div>
              <div class="eingresos__field"><label>¿Por qué concepto?</label><input [(ngModel)]="form().concepto" placeholder="Ej: Servicio, Venta, Consultoría..." class="eingresos__input"/></div>
              <div class="eingresos__field"><label>¿Cuánto recibiste?</label><input [(ngModel)]="form().monto" type="number" placeholder="0.00" class="eingresos__input"/></div>
              <div class="eingresos__field"><label>Fecha</label><input [(ngModel)]="form().fecha" type="date" class="eingresos__input"/></div>
              <div class="eingresos__field">
                <label>Estado</label>
                <select [(ngModel)]="form().estado" class="eingresos__input">
                  @for (e of estados; track e) { <option [value]="e">{{ e | titlecase }}</option> }
                </select>
              </div>
              @if (store.cuentas().length > 0) {
                <div class="eingresos__field">
                  <label>Cuenta destino</label>
                  <select [(ngModel)]="form().cuentaId" class="eingresos__input">
                    <option value="">Sin asignar a cuenta</option>
                    @for (c of store.cuentas(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
                  </select>
                </div>
              }
              <div class="eingresos__modal-actions">
                <button class="eingresos__btn-sec" (click)="closeModal()">Cancelar</button>
                <button class="eingresos__btn-success" (click)="save()">{{ editId() ? 'Guardar Cambios' : 'Guardar Ingreso' }}</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Delete confirm -->
      @if (deleteTarget()) {
        <div class="eingresos__backdrop" (click)="deleteTarget.set(null)">
          <div class="eingresos__modal" style="max-width:380px" (click)="$event.stopPropagation()">
            <div class="eingresos__modal-header">
              <h2>Eliminar Ingreso</h2>
              <button class="eingresos__modal-close" (click)="deleteTarget.set(null)">×</button>
            </div>
            <div class="eingresos__modal-body">
              <p style="color:var(--hb-e-text-sec);font-size:14px;margin:0 0 18px">¿Estás seguro? Esta acción no se puede deshacer.</p>
              <div class="eingresos__modal-actions">
                <button class="eingresos__btn-sec" (click)="deleteTarget.set(null)">Cancelar</button>
                <button class="eingresos__btn-danger" (click)="doDelete()">Sí, eliminar</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .eingresos { display: flex; flex-direction: column; gap: 24px; font-family: 'Inter', sans-serif; }
    .eingresos__header { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; }
    .eingresos__title  { color:var(--hb-e-text); font-size:26px; font-weight:700; margin:0; letter-spacing:-0.02em; }
    .eingresos__sub    { color:var(--hb-e-text-sec); font-size:14px; margin:4px 0 0; }

    .eingresos__add-btn {
      display:inline-flex; align-items:center; gap:8px;
      background:rgba(245,158,11,0.10); border:1px solid rgba(245,158,11,0.30);
      border-radius:12px; padding:11px 20px; cursor:pointer;
      color:#f59e0b; font-size:14px; font-weight:600; font-family:'Inter',sans-serif;
      transition: background 0.15s;
      &:hover { background:rgba(245,158,11,0.16); }
    }

    /* Summary cards con icon badge */
    .eingresos__summary-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:14px; }
    .eingresos__summary-card {
      display:flex; align-items:center; gap:14px;
      border:1px solid var(--hb-e-card-border); border-radius:16px; padding:18px 20px;
      background:var(--hb-e-surface);
    }
    .eingresos__card-icon {
      width:40px; height:40px; border-radius:12px; flex-shrink:0;
      display:flex; align-items:center; justify-content:center;
    }
    .eingresos__card-info { display:flex; flex-direction:column; gap:3px; min-width:0; }
    .eingresos__summary-label { color:var(--hb-e-text-muted); font-size:12px; font-family:'Inter',sans-serif; white-space:nowrap; }
    .eingresos__summary-value { font-weight:700; font-size:20px; font-family:'Inter',sans-serif; }

    .eingresos__filters { display:flex; gap:10px; flex-wrap:wrap; }
    .eingresos__search-wrap { position:relative; }
    .eingresos__search-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--hb-e-text-muted); }
    .eingresos__search { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:9px; padding:7px 12px 7px 28px; color:var(--hb-e-text); font-size:13px; outline:none; width:180px; font-family:'Inter',sans-serif; }
    .eingresos__select { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:9px; padding:7px 12px; color:var(--hb-e-text); font-size:13px; cursor:pointer; outline:none; font-family:'Inter',sans-serif; }

    /* Columnas: Fecha | Cliente | Concepto | Monto | Estado | Acciones */
    .eingresos__table-head {
      display:grid; grid-template-columns:120px 1fr 1fr 120px 100px 80px;
      padding:10px 24px; background:rgba(255,255,255,0.02); border-bottom:1px solid var(--hb-e-border);
      color:var(--hb-e-text-muted); font-size:11px; font-weight:600; letter-spacing:0.06em; text-transform:uppercase; font-family:'Inter',sans-serif;
    }

    .eingresos__table-row {
      display:grid; grid-template-columns:120px 1fr 1fr 120px 100px 80px;
      padding:13px 24px; border-bottom:1px solid var(--hb-e-border); align-items:center;
      transition:background 0.15s;
      &:hover { background:rgba(255,255,255,0.02); }
      &:last-child { border-bottom:none; }
    }

    .eingresos__table-date    { color:var(--hb-e-text-sec); font-size:13px; font-family:'Inter',sans-serif; }
    .eingresos__table-cliente  { color:var(--hb-e-text); font-size:14px; font-weight:500; font-family:'Inter',sans-serif; }
    .eingresos__table-concepto { color:var(--hb-e-text-sec); font-size:13px; font-family:'Inter',sans-serif; }
    .eingresos__table-monto    { color:var(--hb-e-success); font-size:15px; font-weight:700; font-family:'Inter',sans-serif; }
    .eingresos__table-btns     { display:flex; gap:6px; }

    .eingresos__icon-btn { background:transparent; border:1px solid var(--hb-e-border); border-radius:7px; padding:5px 8px; cursor:pointer; color:var(--hb-e-text-sec); display:flex; align-items:center; justify-content:center;
      &--danger { border-color:rgba(244,63,94,0.20); color:var(--hb-e-danger); }
    }

    /* Empty state mejorado */
    .eingresos__empty { padding:48px 24px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px; }
    .eingresos__empty-illustration { margin-bottom:8px; }
    .eingresos__empty-title { color:var(--hb-e-text); font-weight:600; font-size:16px; font-family:'Inter',sans-serif; }
    .eingresos__empty-sub   { color:var(--hb-e-text-muted); font-size:13px; font-family:'Inter',sans-serif; strong { color:var(--hb-e-text-sec); } }

    .eingresos__backdrop { position:fixed; inset:0; z-index:1000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:24px; }
    .eingresos__modal { background:var(--hb-e-modal-bg); border:1px solid var(--hb-e-card-border); border-radius:20px; width:100%; max-width:480px; max-height:90vh; overflow:auto; box-shadow:0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(var(--hb-e-primary-rgb),0.20); }
    .eingresos__modal-header { display:flex; justify-content:space-between; align-items:center; padding:24px 28px 20px; border-bottom:1px solid var(--hb-e-border);
      h2 { color:var(--hb-e-text); margin:0; font-size:18px; font-family:'Inter',sans-serif; }
    }
    .eingresos__modal-close { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:8px; cursor:pointer; color:var(--hb-e-text-sec); width:32px; height:32px; display:flex; align-items:center; justify-content:center; font-size:20px; }
    .eingresos__modal-body { padding:28px; display:flex; flex-direction:column; gap:16px; }
    .eingresos__field { display:flex; flex-direction:column; gap:6px;
      label { color:var(--hb-e-text-sec); font-size:13px; font-weight:500; font-family:'Inter',sans-serif; }
    }
    .eingresos__input { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:10px; padding:10px 14px; color:var(--hb-e-text); font-size:14px; outline:none; width:100%; box-sizing:border-box; font-family:'Inter',sans-serif;
      &:focus { border-color:rgba(var(--hb-e-primary-rgb),0.40); }
    }
    .eingresos__modal-actions { display:flex; gap:10px; margin-top:4px; }
    .eingresos__btn-sec     { flex:1; background:transparent; border:1px solid var(--hb-e-card-border-action); border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-text); font-size:14px; font-weight:600; font-family:'Inter',sans-serif; }
    .eingresos__btn-success { flex:2; background:var(--hb-e-success-dim); border:1px solid rgba(16,185,129,0.30); border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-success); font-size:14px; font-weight:600; font-family:'Inter',sans-serif; }
    .eingresos__btn-danger  { flex:2; background:var(--hb-e-danger-dim); border:1px solid rgba(244,63,94,0.30); border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-danger); font-size:14px; font-weight:600; font-family:'Inter',sans-serif; }
  `],
})
export class EmpresaIngresosComponent {
  store        = inject(EmpresaStoreService);
  cfg          = inject(EmpresaConfigService);
  showModal    = signal(false);
  editId       = signal<string | null>(null);
  deleteTarget = signal<string | null>(null);
  search       = '';
  filterEstado = '';
  form         = signal<IngresoForm>({ ...EMPTY_FORM });
  estados      = ESTADOS;
  formatDate   = formatDate;
  badgeVariant = badgeVariant;

  summaryCards = computed(() => {
    const all = this.store.ingresos();
    const cobradosMonto  = all.filter(i => i.estado === 'cobrado').reduce((s, i) => s + i.monto, 0);
    const pendientesMonto = all.filter(i => i.estado === 'pendiente').reduce((s, i) => s + i.monto, 0);
    const clientesUnicos = new Set(all.map(i => i.cliente.trim().toLowerCase())).size;
    return [
      { label: 'Total cobrado',   value: this.cfg.formatMonto(cobradosMonto),   color: 'var(--hb-e-success)', iconBg: 'rgba(16,185,129,0.12)' },
      { label: 'Por cobrar',      value: this.cfg.formatMonto(pendientesMonto), color: '#f59e0b',              iconBg: 'rgba(245,158,11,0.12)' },
      { label: 'Clientes únicos', value: String(clientesUnicos),          color: 'var(--hb-e-primary)',  iconBg: 'rgba(var(--hb-e-primary-rgb),0.12)' },
      { label: 'Transacciones',   value: String(all.length),              color: '#a855f7',              iconBg: 'rgba(168,85,247,0.12)' },
    ];
  });

  filtered = computed(() => {
    const q = this.search.toLowerCase();
    return this.store.ingresos().filter(i => {
      const matchQ = !q || i.cliente.toLowerCase().includes(q) || i.concepto.toLowerCase().includes(q);
      const matchE = !this.filterEstado || i.estado === this.filterEstado;
      return matchQ && matchE;
    });
  });

  openModal(): void { this.editId.set(null); this.form.set({ ...EMPTY_FORM }); this.showModal.set(true); }

  openEdit(i: Ingreso): void {
    this.editId.set(i.id);
    this.form.set({ fecha: i.fecha, cliente: i.cliente, concepto: i.concepto, monto: String(i.monto), estado: i.estado, cuentaId: i.cuentaId });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    if (!f.cliente.trim() || !f.concepto.trim() || !f.monto || !f.fecha) return;
    const data = { fecha: f.fecha, cliente: f.cliente, concepto: f.concepto, monto: parseFloat(f.monto), estado: f.estado, cuentaId: f.cuentaId };
    if (this.editId()) { this.store.updateIngreso(this.editId()!, data); }
    else               { this.store.addIngreso(data); }
    this.closeModal();
  }

  confirmDelete(id: string): void { this.deleteTarget.set(id); }

  doDelete(): void {
    if (this.deleteTarget()) { this.store.deleteIngreso(this.deleteTarget()!); this.deleteTarget.set(null); }
  }
}
