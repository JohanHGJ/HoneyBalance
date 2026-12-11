import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

// Mismas reglas que EsPasswordSeguro en la API.
const PASSWORD_SEGURA = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{}|;':",./<>?]).{8,100}$/;

@Component({
  selector: 'app-cambiar-password-dialog',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cambiar-password-dialog.component.html',
  styleUrl: './settings-dialog.scss',
})
export class CambiarPasswordDialogComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private dialogRef = inject(MatDialogRef<CambiarPasswordDialogComponent>);

  readonly visible = signal(false);
  readonly guardando = signal(false);

  readonly form = this.fb.nonNullable.group({
    actual: ['', Validators.required],
    nueva: ['', [Validators.required, Validators.pattern(PASSWORD_SEGURA)]],
    confirmar: ['', Validators.required],
  });

  noCoinciden(): boolean {
    const { nueva, confirmar } = this.form.getRawValue();
    return !!confirmar && nueva !== confirmar;
  }

  guardar(): void {
    if (this.form.invalid || this.noCoinciden()) {
      this.form.markAllAsTouched();
      return;
    }

    const { actual, nueva, confirmar } = this.form.getRawValue();
    this.guardando.set(true);
    this.auth
      .changePassword({ passwordActual: actual, passwordNueva: nueva, confirmarPasswordNueva: confirmar })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Tu contraseña se actualizó');
          this.dialogRef.close(true);
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar la contraseña'),
      });
  }

  cerrar(): void {
    this.dialogRef.close(false);
  }
}
