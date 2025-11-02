import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-4 text-[#FFD8A9]">Iniciar Sesión</h2>

      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Email</label>
          <input
            type="email"
            formControlName="email"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="tu@email.com"
          />
          <p *ngIf="email?.invalid && (email?.dirty || email?.touched)" class="text-red-400 text-xs mt-1">
            Ingresa un email válido.
          </p>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Contraseña</label>
          <input
            type="password"
            formControlName="password"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="••••••••"
          />
          <p *ngIf="password?.invalid && (password?.dirty || password?.touched)" class="text-red-400 text-xs mt-1">
            La contraseña es obligatoria.
          </p>
        </div>

        <button
          type="submit"
          [disabled]="loginForm.invalid"
          class="w-full bg-[#FFD8A9] text-[#0F0F0F] py-2 rounded-lg hover:bg-[#EBA94E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Entrar
        </button>
      </form>
    </div>
  `,
})
export class LoginModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<LoginModalComponent>);
  private toastService = inject(ToastService);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  get email() {
    return this.loginForm.get('email');
  }
  get password() {
    return this.loginForm.get('password');
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.toastService.success('Login exitoso');
      this.dialogRef.close(true);
    } else {
      this.toastService.error('Revisa los datos del formulario');
      this.loginForm.markAllAsTouched();
    }
  }
}
