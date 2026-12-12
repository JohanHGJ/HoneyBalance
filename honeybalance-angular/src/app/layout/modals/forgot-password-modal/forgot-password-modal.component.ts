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
  templateUrl: './forgot-password-modal.component.html',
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
          error: (err: { status?: number }) => {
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
          error: (error: { status?: number }) => {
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
