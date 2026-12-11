import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

export interface EliminarCuentaDialogData {
  tienePassword: boolean;
}

@Component({
  selector: 'app-eliminar-cuenta-dialog',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './eliminar-cuenta-dialog.component.html',
  styleUrl: './settings-dialog.scss',
})
export class EliminarCuentaDialogComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private dialogRef = inject(MatDialogRef<EliminarCuentaDialogComponent>);
  readonly data = inject<EliminarCuentaDialogData>(MAT_DIALOG_DATA);

  readonly eliminando = signal(false);

  readonly form = this.fb.nonNullable.group({
    password: [''],
    confirmacion: [''],
  });

  private readonly valores = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  puedeEliminar(): boolean {
    const { password, confirmacion } = this.valores();
    const passwordOk = !this.data.tienePassword || !!password;
    return passwordOk && confirmacion?.trim().toUpperCase() === 'ELIMINAR';
  }

  eliminar(): void {
    if (!this.puedeEliminar()) return;

    this.eliminando.set(true);
    const password = this.data.tienePassword ? this.form.getRawValue().password : undefined;
    this.auth
      .eliminarCuenta(password)
      .pipe(finalize(() => this.eliminando.set(false)))
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (err: Error) => this.toast.error(err.message || 'No se pudo eliminar la cuenta'),
      });
  }

  cerrar(): void {
    this.dialogRef.close(false);
  }
}
