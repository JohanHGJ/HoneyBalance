import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-4 text-[#FFD8A9]">Crear Cuenta</h2>

      <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Nombre</label>
          <input
            type="text"
            formControlName="name"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="Tu nombre"
          />
          <p *ngIf="name?.invalid && (name?.dirty || name?.touched)" class="text-red-400 text-xs mt-1">
            El nombre es obligatorio.
          </p>
        </div>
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
        </div>
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Confirmar contraseña</label>
          <input
            type="password"
            formControlName="confirm"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="••••••••"
          />
          <p *ngIf="passwordsDontMatch" class="text-red-400 text-xs mt-1">
            Las contraseñas no coinciden.
          </p>
        </div>

        <button
          type="submit"
          [disabled]="registerForm.invalid || passwordsDontMatch"
          class="w-full bg-[#FFD8A9] text-[#0F0F0F] py-2 rounded-lg hover:bg-[#EBA94E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Crear cuenta
        </button>
      </form>
    </div>
  `,
})
export class RegisterModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RegisterModalComponent>);
  private toastService = inject(ToastService);

  registerForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirm: ['', [Validators.required, Validators.minLength(6)]],
  });

  get name() {
    return this.registerForm.get('name');
  }
  get email() {
    return this.registerForm.get('email');
  }
  get password() {
    return this.registerForm.get('password');
  }
  get confirm() {
    return this.registerForm.get('confirm');
  }

  get passwordsDontMatch() {
    const p = this.password?.value;
    const c = this.confirm?.value;
    return p && c && p !== c;
  }

  onSubmit() {
    if (this.registerForm.valid && !this.passwordsDontMatch) {
      this.toastService.success('Registro exitoso');
      this.dialogRef.close(true);
    } else {
      this.toastService.error('Revisa los datos del formulario');
      this.registerForm.markAllAsTouched();
    }
  }
}
