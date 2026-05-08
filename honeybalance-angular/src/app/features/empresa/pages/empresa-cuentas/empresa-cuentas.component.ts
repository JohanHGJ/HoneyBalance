import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaStatCardComponent } from '../../components/empresa-stat-card/empresa-stat-card.component';
import { Cuenta, TipoCuenta } from '../../models/empresa.models';

type CuentaForm = { nombre: string; banco: string; saldo: string; tipo: TipoCuenta };
const EMPTY_FORM: CuentaForm = { nombre: '', banco: '', saldo: '', tipo: 'corriente' };
const TIPOS: TipoCuenta[] = ['corriente', 'ahorro', 'efectivo', 'otro'];
const ICON_WALLET = 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z';

@Component({
  selector: 'app-empresa-cuentas',
  standalone: true,
  imports: [CommonModule, FormsModule, EmpresaSectionCardComponent, EmpresaStatCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ecuentas" style="font-family:'Inter',sans-serif">
      <!-- Header -->
      <div class="ecuentas__header">
        <div>
          <h1 class="ecuentas__title">Cuentas</h1>
          <p class="ecuentas__sub">Gestiona tus cuentas bancarias y efectivo</p>
        </div>
        <button class="ecuentas__add-btn" (click)="openModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Nueva Cuenta
        </button>
      </div>

      <!-- Summary stat -->
      <div class="ecuentas__kpi-row">
        <app-empresa-stat-card
          label="Saldo Total Disponible"
          [value]="cfg.formatMonto(store.totalDisponible())"
          [iconPath]="ICON_WALLET"
          [change]="store.cuentas().length + ' cuenta' + (store.cuentas().length !== 1 ? 's' : '') + ' registrada' + (store.cuentas().length !== 1 ? 's' : '')"
          [positive]="true"
        />
      </div>

      <!-- Grid de cuentas -->
      @if (store.cuentas().length > 0) {
        <div class="ecuentas__grid">
          @for (cuenta of store.cuentas(); track cuenta.id) {
            <div class="ecuentas__card">
              <div class="ecuentas__card-top">
                <div class="ecuentas__card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="18" height="18"><path [attr.d]="ICON_WALLET" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </div>
                <div class="ecuentas__card-actions">
                  <button class="ecuentas__icon-btn" (click)="openEdit(cuenta)" title="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                  <button class="ecuentas__icon-btn ecuentas__icon-btn--danger" (click)="confirmDelete(cuenta.id)" title="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                </div>
              </div>
              <div class="ecuentas__card-nombre">{{ cuenta.nombre }}</div>
              <div class="ecuentas__card-banco">{{ cuenta.banco }}</div>
              <div class="ecuentas__card-saldo" [class.ecuentas__card-saldo--neg]="cuenta.saldo < 0">{{ cfg.formatMonto(cuenta.saldo) }}</div>
              <div class="ecuentas__card-tipo">{{ cuenta.tipo }}</div>
            </div>
          }
        </div>
      } @else {
        <app-empresa-section-card>
          <div class="ecuentas__empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48" style="color:var(--hb-e-text-muted);margin-bottom:12px">
              <path d="M6 22V4a2 2 0 012-2h8a2 2 0 012 2v18zM6 12H4a2 2 0 00-2 2v6a2 2 0 002 2h2M22 12h-2a2 2 0 00-2 2v6a2 2 0 002 2h2M10 6h4M10 10h4M10 14h4M10 18h4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div class="ecuentas__empty-title">Sin cuentas registradas</div>
            <div class="ecuentas__empty-sub">Agrega tu primera cuenta para comenzar a gestionar tus finanzas</div>
            <button class="ecuentas__add-btn" style="margin-top:16px" (click)="openModal()">+ Nueva Cuenta</button>
          </div>
        </app-empresa-section-card>
      }

      <!-- Modal -->
      @if (showModal()) {
        <div class="ecuentas__backdrop" (click)="closeModal()">
          <div class="ecuentas__modal" (click)="$event.stopPropagation()">
            <div class="ecuentas__modal-header">
              <h2>{{ editId() ? 'Editar Cuenta' : 'Nueva Cuenta' }}</h2>
              <button class="ecuentas__modal-close" (click)="closeModal()">×</button>
            </div>
            <div class="ecuentas__modal-body">
              <div class="ecuentas__field">
                <label>Nombre de la cuenta</label>
                <input [(ngModel)]="form().nombre" placeholder="Ej: Cuenta BBVA, Caja" class="ecuentas__input"/>
              </div>
              <div class="ecuentas__field">
                <label>Banco / Institución</label>
                <input [(ngModel)]="form().banco" placeholder="Ej: BBVA, Banamex, Efectivo" class="ecuentas__input"/>
              </div>
              <div class="ecuentas__field">
                <label>Saldo actual</label>
                <input [(ngModel)]="form().saldo" type="number" placeholder="0.00" class="ecuentas__input"/>
              </div>
              <div class="ecuentas__field">
                <label>Tipo de cuenta</label>
                <select [(ngModel)]="form().tipo" class="ecuentas__input">
                  @for (t of tipos; track t) {
                    <option [value]="t">{{ t | titlecase }}</option>
                  }
                </select>
              </div>
              <div class="ecuentas__modal-actions">
                <button class="ecuentas__btn-sec" (click)="closeModal()">Cancelar</button>
                <button class="ecuentas__btn-primary" (click)="save()">{{ editId() ? 'Guardar cambios' : 'Crear Cuenta' }}</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Delete confirm -->
      @if (deleteTarget()) {
        <div class="ecuentas__backdrop" (click)="deleteTarget.set(null)">
          <div class="ecuentas__modal ecuentas__modal--sm" (click)="$event.stopPropagation()">
            <div class="ecuentas__modal-header">
              <h2>Eliminar Cuenta</h2>
              <button class="ecuentas__modal-close" (click)="deleteTarget.set(null)">×</button>
            </div>
            <div class="ecuentas__modal-body">
              <p style="color:var(--hb-e-text-sec);font-size:14px;margin:0 0 18px">¿Estás seguro de que deseas eliminar esta cuenta? Esta acción no se puede deshacer.</p>
              <div class="ecuentas__modal-actions">
                <button class="ecuentas__btn-sec" (click)="deleteTarget.set(null)">Cancelar</button>
                <button class="ecuentas__btn-danger" (click)="doDelete()">Sí, eliminar</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .ecuentas { display: flex; flex-direction: column; gap: 24px; font-family: 'Inter', sans-serif; }
    .ecuentas__header { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; }
    .ecuentas__title  { color:var(--hb-e-text); font-size:26px; font-weight:700; margin:0; letter-spacing:-0.02em; }
    .ecuentas__sub    { color:var(--hb-e-text-sec); font-size:14px; margin:4px 0 0; }
    .ecuentas__kpi-row { max-width:280px; }

    .ecuentas__add-btn {
      display:inline-flex; align-items:center; gap:8px;
      background:var(--hb-e-primary-dim); border:1px solid var(--hb-e-card-border-action);
      border-radius:12px; padding:11px 20px; cursor:pointer;
      color:var(--hb-e-primary); font-size:14px; font-weight:600;
      transition:all 0.15s; font-family:'Inter',sans-serif;
      &:hover { background:var(--hb-e-primary-dim-hover); border-color:var(--hb-e-card-border-hover); }
    }

    .ecuentas__grid {
      display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px;
    }

    .ecuentas__card {
      background:var(--hb-e-surface); border:1px solid var(--hb-e-card-border);
      border-radius:20px; padding:24px;
      box-shadow:inset 0 1px 0 rgba(var(--hb-e-primary-rgb),0.12);
      transition:all 0.2s;
      &:hover { border-color:var(--hb-e-card-border-hover); background:rgba(var(--hb-e-primary-rgb),0.04); }
    }

    .ecuentas__card-top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px; }

    .ecuentas__card-icon {
      width:40px; height:40px; border-radius:12px;
      background:var(--hb-e-primary-dim); display:flex; align-items:center; justify-content:center;
      color:var(--hb-e-primary);
    }

    .ecuentas__card-actions { display:flex; gap:6px; }

    .ecuentas__icon-btn {
      background:transparent; border:1px solid var(--hb-e-border);
      border-radius:7px; padding:5px 8px; cursor:pointer; color:var(--hb-e-text-sec);
      display:flex; align-items:center; justify-content:center;
      &--danger { border-color:rgba(244,63,94,0.2); color:var(--hb-e-danger); }
    }

    .ecuentas__card-nombre { color:var(--hb-e-text); font-size:16px; font-weight:600; margin-bottom:2px; }
    .ecuentas__card-banco  { color:var(--hb-e-text-sec); font-size:13px; margin-bottom:16px; }
    .ecuentas__card-saldo  {
      color:var(--hb-e-text); font-size:28px; font-weight:700; letter-spacing:-0.02em; line-height:1;
      &--neg { color:var(--hb-e-danger); }
    }
    .ecuentas__card-tipo {
      margin-top:8px; display:inline-block;
      background:var(--hb-e-primary-dim); color:var(--hb-e-primary);
      border-radius:6px; padding:3px 10px; font-size:11px; font-weight:600; text-transform:capitalize;
    }

    /* Empty */
    .ecuentas__empty { padding:48px; text-align:center; }
    .ecuentas__empty-title { color:var(--hb-e-text); font-weight:600; font-size:16px; }
    .ecuentas__empty-sub   { color:var(--hb-e-text-muted); font-size:13px; margin-top:4px; }

    /* Modal */
    .ecuentas__backdrop {
      position:fixed; inset:0; z-index:1000;
      background:rgba(0,0,0,0.75); backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; padding:24px;
    }
    .ecuentas__modal {
      background:var(--hb-e-modal-bg); border:1px solid var(--hb-e-card-border);
      border-radius:20px; width:100%; max-width:480px; max-height:90vh; overflow:auto;
      box-shadow:0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(var(--hb-e-primary-rgb),0.20);
      &--sm { max-width:380px; }
    }
    .ecuentas__modal-header {
      display:flex; justify-content:space-between; align-items:center;
      padding:24px 28px 20px; border-bottom:1px solid var(--hb-e-border);
      h2 { color:var(--hb-e-text); margin:0; font-size:18px; font-family:'Inter',sans-serif; }
    }
    .ecuentas__modal-close {
      background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border);
      border-radius:8px; cursor:pointer; color:var(--hb-e-text-sec);
      width:32px; height:32px; display:flex; align-items:center; justify-content:center; font-size:20px;
    }
    .ecuentas__modal-body { padding:28px; display:flex; flex-direction:column; gap:16px; }
    .ecuentas__field { display:flex; flex-direction:column; gap:6px;
      label { color:var(--hb-e-text-sec); font-size:13px; font-weight:500; font-family:'Inter',sans-serif; }
    }
    .ecuentas__input {
      background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border);
      border-radius:10px; padding:10px 14px; color:var(--hb-e-text);
      font-size:14px; outline:none; width:100%; box-sizing:border-box;
      font-family:'Inter',sans-serif;
      &:focus { border-color:rgba(var(--hb-e-primary-rgb),0.40); }
    }
    .ecuentas__modal-actions { display:flex; gap:10px; margin-top:4px; }
    .ecuentas__btn-sec {
      flex:1; background:transparent; border:1px solid var(--hb-e-card-border-action);
      border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-text);
      font-size:14px; font-weight:600; font-family:'Inter',sans-serif;
    }
    .ecuentas__btn-primary {
      flex:2; background:var(--hb-e-primary-dim); border:1px solid var(--hb-e-card-border-action);
      border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-primary);
      font-size:14px; font-weight:600; font-family:'Inter',sans-serif;
    }
    .ecuentas__btn-danger {
      flex:2; background:var(--hb-e-danger-dim); border:1px solid rgba(244,63,94,0.30);
      border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-danger);
      font-size:14px; font-weight:600; font-family:'Inter',sans-serif;
    }
  `],
})
export class EmpresaCuentasComponent {
  store      = inject(EmpresaStoreService);
  cfg        = inject(EmpresaConfigService);
  showModal  = signal(false);
  editId     = signal<string | null>(null);
  deleteTarget = signal<string | null>(null);
  form       = signal<CuentaForm>({ ...EMPTY_FORM });
  tipos      = TIPOS;
  ICON_WALLET = ICON_WALLET;

  openModal(): void {
    this.editId.set(null);
    this.form.set({ ...EMPTY_FORM });
    this.showModal.set(true);
  }

  openEdit(c: Cuenta): void {
    this.editId.set(c.id);
    this.form.set({ nombre: c.nombre, banco: c.banco, saldo: String(c.saldo), tipo: c.tipo });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    if (!f.nombre.trim() || !f.banco.trim() || !f.saldo) return;
    const data = { nombre: f.nombre, banco: f.banco, saldo: parseFloat(f.saldo), tipo: f.tipo };
    if (this.editId()) {
      this.store.updateCuenta(this.editId()!, data);
    } else {
      this.store.addCuenta(data);
    }
    this.closeModal();
  }

  confirmDelete(id: string): void { this.deleteTarget.set(id); }

  doDelete(): void {
    if (this.deleteTarget()) {
      this.store.deleteCuenta(this.deleteTarget()!);
      this.deleteTarget.set(null);
    }
  }
}
