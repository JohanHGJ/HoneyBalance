import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MontoEmpresaDirective } from '../../directives/monto-empresa.directive';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaStatCardComponent } from '../../components/empresa-stat-card/empresa-stat-card.component';
import { Cuenta, TipoCuenta } from '../../models/empresa.models';

type CuentaForm = { nombre: string; banco: string; saldo: number | null; tipo: TipoCuenta };
const EMPTY_FORM: CuentaForm = { nombre: '', banco: '', saldo: null, tipo: 'corriente' };
const TIPOS: TipoCuenta[] = ['corriente', 'ahorro', 'efectivo', 'otro'];
const ICON_WALLET = 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z';

@Component({
  selector: 'app-empresa-cuentas',
  standalone: true,
  imports: [CommonModule, FormsModule, MontoEmpresaDirective, EmpresaSectionCardComponent, EmpresaStatCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-cuentas.component.html',
  styleUrl: './empresa-cuentas.component.scss',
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
    this.form.set({ nombre: c.nombre, banco: c.banco, saldo: c.saldo, tipo: c.tipo });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    if (!f.nombre.trim() || !f.banco.trim() || f.saldo == null) return;
    const data = { nombre: f.nombre, banco: f.banco, saldo: Number(f.saldo), tipo: f.tipo };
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
