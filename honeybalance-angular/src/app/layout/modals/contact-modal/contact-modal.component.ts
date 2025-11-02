import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-contact-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-4 text-[#FFD8A9]">Contacto</h2>

      <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Nombre</label>
          <input
            type="text"
            formControlName="name"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="Tu nombre"
          />
        </div>
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Email</label>
          <input
            type="email"
            formControlName="email"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="tu@email.com"
          />
        </div>
        <div>
          <label class="block text-sm font-medium mb-2 text-[#F9F9F9]">Mensaje</label>
          <textarea
            rows="4"
            formControlName="message"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] text-[#F9F9F9] placeholder-white/40 border border-[#F9F9F9]/10 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/40"
            placeholder="¿Cómo podemos ayudarte?"
          ></textarea>
        </div>

        <button
          type="submit"
          [disabled]="contactForm.invalid"
          class="w-full bg-[#FFD8A9] text-[#0F0F0F] py-2 rounded-lg hover:bg-[#EBA94E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Enviar
        </button>
      </form>
    </div>
  `,
})
export class ContactModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ContactModalComponent>);
  private toastService = inject(ToastService);

  contactForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  onSubmit() {
    if (this.contactForm.valid) {
      this.toastService.success('Mensaje enviado');
      this.dialogRef.close(true);
    } else {
      this.toastService.error('Revisa los datos del formulario');
      this.contactForm.markAllAsTouched();
    }
  }
}
