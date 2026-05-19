import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-change-password-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div
      class="relative bg-gradient-to-br from-[#1A1A1A] via-[#0F0F0F] to-[#0A0A0A] rounded-2xl p-8 max-w-md w-full mx-auto border border-[#FFD8A9]/10 shadow-2xl overflow-hidden"
      [class.opacity-0]="closing"
      [class.scale-95]="closing"
      [class.translate-y-4]="closing"
      style="transition: all 600ms cubic-bezier(0.4, 0, 0.2, 1);"
    >
      <!-- Background Effects -->
      <div
        class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <div class="relative">
        <h2
          class="text-3xl font-bold mb-2 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
        >
          Cambiar Contraseña
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">Actualiza tu contraseña de acceso</p>

        <form [formGroup]="changePasswordForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <!-- Contraseña Actual -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
              >Contraseña Actual</label
            >
            <div class="relative">
              <input
                [type]="showCurrentPassword ? 'text' : 'password'"
                formControlName="passwordActual"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm pr-12"
                placeholder="Tu contraseña actual"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[#F9F9F9]/50 hover:text-[#FFD8A9] transition-colors text-xs font-medium"
                (click)="showCurrentPassword = !showCurrentPassword"
              >
                {{ showCurrentPassword ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            <p
              *ngIf="passwordActual?.invalid && (passwordActual?.dirty || passwordActual?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              La contraseña actual es obligatoria
            </p>
          </div>

          <!-- Nueva Contraseña -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nueva Contraseña</label>
            <div class="relative">
              <input
                [type]="showNewPassword ? 'text' : 'password'"
                formControlName="passwordNueva"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm pr-12"
                placeholder="Mínimo 6 caracteres"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[#F9F9F9]/50 hover:text-[#FFD8A9] transition-colors text-xs font-medium"
                (click)="showNewPassword = !showNewPassword"
              >
                {{ showNewPassword ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            <p
              *ngIf="passwordNueva?.invalid && (passwordNueva?.dirty || passwordNueva?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Mínimo 6 caracteres
            </p>
          </div>

          <!-- Confirmar Nueva Contraseña -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
              >Confirmar Nueva Contraseña</label
            >
            <div class="relative">
              <input
                [type]="showNewPassword ? 'text' : 'password'"
                formControlName="confirmPasswordNueva"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
                placeholder="Repite la nueva contraseña"
              />
            </div>
            <p
              *ngIf="passwordsDontMatch"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Las contraseñas no coinciden
            </p>
          </div>

          <button
            type="submit"
            [disabled]="changePasswordForm.invalid || passwordsDontMatch || loading"
            class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2 mt-6"
          >
            <span *ngIf="!loading">Cambiar Contraseña</span>
            <span *ngIf="loading" class="flex items-center gap-2">
              <svg
                class="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                ></circle>
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Cambiando...
            </span>
          </button>

          <button
            type="button"
            (click)="close()"
            class="w-full text-[#F9F9F9]/60 hover:text-[#F9F9F9] py-2 text-sm transition-colors"
          >
            Cancelar
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ChangePasswordModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ChangePasswordModalComponent>);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  changePasswordForm = this.fb.group(
    {
      passwordActual: ['', [Validators.required]],
      passwordNueva: ['', [Validators.required, Validators.minLength(6)]],
      confirmPasswordNueva: ['', [Validators.required]],
    },
    { validators: this.passwordMatchValidator }
  );

  loading = false;
  showCurrentPassword = false;
  showNewPassword = false;
  closing = false;

  get passwordActual() {
    return this.changePasswordForm.get('passwordActual');
  }

  get passwordNueva() {
    return this.changePasswordForm.get('passwordNueva');
  }

  get confirmPasswordNueva() {
    return this.changePasswordForm.get('confirmPasswordNueva');
  }

  get passwordsDontMatch() {
    const nueva = this.passwordNueva?.value;
    const confirma = this.confirmPasswordNueva?.value;
    return nueva && confirma && nueva !== confirma;
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const passwordNueva = control.get('passwordNueva');
    const confirmPasswordNueva = control.get('confirmPasswordNueva');

    if (!passwordNueva || !confirmPasswordNueva) {
      return null;
    }

    return passwordNueva.value === confirmPasswordNueva.value ? null : { passwordMismatch: true };
  }

  onSubmit() {
    if (this.changePasswordForm.valid && !this.passwordsDontMatch) {
      this.loading = true;

      const request = {
        passwordActual: this.passwordActual?.value as string,
        passwordNueva: this.passwordNueva?.value as string,
      };

      this.authService
        .changePassword(request)
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: () => {
            this.toastService.success('Contraseña actualizada exitosamente');
            this.dialogRef.close(true);

            // Opcional: Cerrar sesión y pedir re-login por seguridad
            setTimeout(() => {
              this.toastService.info('Por seguridad, vuelve a iniciar sesión');
              this.authService.logout();
              this.router.navigate(['/']);
            }, 1500);
          },
          error: (error: any) => {
            console.error('[ChangePasswordModal] Error al cambiar contraseña:', error?.status ?? error);
            if (error.status === 400) {
              this.toastService.error('La contraseña actual es incorrecta');
            } else {
              this.toastService.error('Error al cambiar contraseña');
            }
          },
        });
    } else {
      this.toastService.error('Por favor completa todos los campos correctamente');
      this.changePasswordForm.markAllAsTouched();
    }
  }

  close() {
    this.closing = true;
    setTimeout(() => {
      this.dialogRef.close();
    }, 600);
  }
}
