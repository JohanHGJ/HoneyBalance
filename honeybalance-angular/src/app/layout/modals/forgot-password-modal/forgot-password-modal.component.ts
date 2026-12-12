import { Component, inject, signal, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { Router } from '@angular/router';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-forgot-password-modal',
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
        <!-- Paso 1: Solicitar Email -->
        <div *ngIf="!showTokenInput()">
          <h2
            class="text-xl font-bold mb-2 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
          >
            Recuperar Contraseña
          </h2>
          <p class="text-[#F9F9F9]/60 mb-6 text-sm">
            Ingresa tu email para recibir un código de recuperación
          </p>

          <form [formGroup]="emailForm" (ngSubmit)="onRequestToken()" class="space-y-5">
            <div>
              <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Email</label>
              <input
                type="email"
                formControlName="email"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
                placeholder="tu@email.com"
              />
              <p
                *ngIf="email?.invalid && (email?.dirty || email?.touched)"
                class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
              >
                <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                Ingresa un email válido
              </p>
            </div>

            <button
              type="submit"
              [disabled]="emailForm.invalid || loading"
              class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2"
            >
              <span *ngIf="!loading">Enviar Código</span>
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
                Enviando...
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

        <!-- Paso 2: Ingresar Token y Nueva Contraseña -->
        <div *ngIf="showTokenInput()">
          <h2
            class="text-xl font-bold mb-2 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
          >
            Restablecer Contraseña
          </h2>
          <p class="text-[#F9F9F9]/60 mb-6 text-sm">
            Ingresa el código que recibiste por email y tu nueva contraseña
          </p>

          <form [formGroup]="resetForm" (ngSubmit)="onResetPassword()" class="space-y-5">
            <!-- Token de 6 dígitos -->
            <div>
              <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
                >Código de Verificación</label
              >
              <input
                type="text"
                formControlName="token"
                maxlength="6"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm text-center text-2xl tracking-widest"
                placeholder="000000"
              />
              <p
                *ngIf="token?.invalid && (token?.dirty || token?.touched)"
                class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
              >
                <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                Código de 6 dígitos requerido
              </p>
            </div>

            <!-- Nueva Contraseña -->
            <div>
              <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
                >Nueva Contraseña</label
              >
              <div class="relative">
                <input
                  [type]="showPassword ? 'text' : 'password'"
                  formControlName="newPassword"
                  class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm pr-12"
                  placeholder="Mínimo 6 caracteres"
                />
                <button
                  type="button"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-[#F9F9F9]/50 hover:text-[#FFD8A9] transition-colors text-xs font-medium"
                  (click)="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
              <p
                *ngIf="newPassword?.invalid && (newPassword?.dirty || newPassword?.touched)"
                class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
              >
                <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                Mínimo 6 caracteres
              </p>
            </div>

            <!-- Confirmar Contraseña -->
            <div>
              <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
                >Confirmar Contraseña</label
              >
              <input
                [type]="showPassword ? 'text' : 'password'"
                formControlName="confirmPassword"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
                placeholder="Repite la contraseña"
              />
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
              [disabled]="resetForm.invalid || passwordsDontMatch || loading"
              class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2"
            >
              <span *ngIf="!loading">Restablecer Contraseña</span>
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
                Restableciendo...
              </span>
            </button>

            <button
              type="button"
              (click)="goBack()"
              class="w-full text-[#F9F9F9]/60 hover:text-[#F9F9F9] py-2 text-sm transition-colors"
            >
              Volver
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ForgotPasswordModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ForgotPasswordModalComponent>);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  // Formulario para solicitar código
  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  // Formulario para restablecer contraseña
  resetForm = this.fb.group({
    token: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]],
  });

  loading = false;
  showPassword = false;
  closing = false;
  showTokenInput = signal(false);

  get email() {
    return this.emailForm.get('email');
  }

  get token() {
    return this.resetForm.get('token');
  }

  get newPassword() {
    return this.resetForm.get('newPassword');
  }

  get confirmPassword() {
    return this.resetForm.get('confirmPassword');
  }

  get passwordsDontMatch() {
    const nueva = this.newPassword?.value;
    const confirma = this.confirmPassword?.value;
    return nueva && confirma && nueva !== confirma;
  }

  // Paso 1: Solicitar token
  onRequestToken() {
    if (this.emailForm.valid) {
      this.loading = true;
      const email = this.email?.value as string;

      this.authService
        .forgotPassword(email)
        .pipe(
          finalize(() => {
            this.loading = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: (response) => {
            this.toastService.info(
              response.message || 'Si el email existe, recibirás un código de recuperación'
            );
            this.showTokenInput.set(true);
          },
          error: (err: any) => {
            console.error('[ForgotPasswordModal] Error al solicitar token de recuperación:', err?.status ?? err);
            this.toastService.error('Error al procesar solicitud');
          },
        });
    } else {
      this.toastService.error('Ingresa un email válido');
      this.emailForm.markAllAsTouched();
    }
  }

  // Paso 2: Restablecer contraseña
  onResetPassword() {
    if (this.resetForm.valid && !this.passwordsDontMatch) {
      this.loading = true;

      const request = {
        token: this.token?.value as string,
        newPassword: this.newPassword?.value as string,
      };

      this.authService
        .resetPassword(request)
        .pipe(
          finalize(() => {
            this.loading = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: () => {
            this.toastService.success('Contraseña restablecida exitosamente');
            this.dialogRef.close(true);

            // Redirigir a login
            setTimeout(() => {
              this.toastService.info('Inicia sesión con tu nueva contraseña');
              this.router.navigate(['/']);
            }, 1500);
          },
          error: (error: any) => {
            console.error('[ForgotPasswordModal] Error al restablecer contraseña:', error?.status ?? error);
            if (error.status === 400) {
              this.toastService.error('Token inválido o expirado');
            } else {
              this.toastService.error('Error al restablecer contraseña');
            }
          },
        });
    } else {
      this.toastService.error('Por favor completa todos los campos correctamente');
      this.resetForm.markAllAsTouched();
    }
  }

  goBack() {
    this.showTokenInput.set(false);
    this.resetForm.reset();
  }

  close() {
    this.closing = true;
    setTimeout(() => {
      this.dialogRef.close();
    }, 600);
  }
}
