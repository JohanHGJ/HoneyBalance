import { Component, inject } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TextFieldModule } from '@angular/cdk/text-field';
import { ToastService } from '../../../core/services/toast.service';
import { MensajesContactoService } from '../../../core/services/mensajes-contacto.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-contact-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, TextFieldModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [animate('400ms ease-in-out')]),
    ]),
  ],
  template: `
    <div
      [@fadeScale]="'in'"
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl"
    >
      <!-- Close (X) button - mismo estilo que Login -->
      <button
        type="button"
        (click)="close()"
        aria-label="Cerrar"
        class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
      >
        x
      </button>
      <!-- Decorative glow effects -->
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
          Contacto
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">Cuéntanos en qué podemos ayudarte</p>

        <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nombre</label>
            <input
              type="text"
              formControlName="name"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
              placeholder="Tu nombre"
            />
            <p
              *ngIf="name?.invalid && (name?.dirty || name?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              El nombre es obligatorio
            </p>
          </div>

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

          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Mensaje</label>
            <textarea
              cdkAutosizeMinRows="3"
              cdkAutosizeMaxRows="10"
              formControlName="message"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm resize-none"
              placeholder="¿Cómo podemos ayudarte?"
            ></textarea>
            <p
              *ngIf="message?.invalid && (message?.dirty || message?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              El mensaje debe tener al menos 10 caracteres
            </p>
          </div>

          <button
            type="submit"
            [disabled]="contactForm.invalid || loading"
            class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2 mt-6"
          >
            <span *ngIf="!loading">Enviar</span>
            <span *ngIf="loading" class="inline-flex items-center gap-2">
              <span
                class="inline-block w-4 h-4 border-2 border-[#0F0F0F]/30 border-t-[#0F0F0F] rounded-full animate-spin"
              ></span>
              Enviando...
            </span>
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ContactModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ContactModalComponent>);
  private toastService = inject(ToastService);
  private mensajesContactoService = inject(MensajesContactoService);

  contactForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
  });

  loading = false;

  get name() {
    return this.contactForm.get('name');
  }
  get email() {
    return this.contactForm.get('email');
  }
  get message() {
    return this.contactForm.get('message');
  }

  onSubmit() {
    // Validar campos individuales con mensajes específicos
    if (this.contactForm.invalid) {
      if (this.name?.invalid) {
        this.toastService.error('Por favor ingresa tu nombre');
      } else if (this.email?.invalid) {
        if (this.email.errors?.['required']) {
          this.toastService.error('Por favor ingresa tu email');
        } else if (this.email.errors?.['email']) {
          this.toastService.error('Por favor ingresa un email válido');
        }
      } else if (this.message?.invalid) {
        if (this.message.errors?.['minlength']) {
          this.toastService.error('El mensaje debe tener al menos 10 caracteres');
        } else {
          this.toastService.error('Por favor escribe tu mensaje');
        }
      } else {
        this.toastService.error('Por favor completa todos los campos correctamente');
      }
      this.contactForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.mensajesContactoService
      .crear({
        nombre: (this.contactForm.get('name')?.value as string) ?? '',
        email: (this.contactForm.get('email')?.value as string) ?? '',
        mensaje: (this.contactForm.get('message')?.value as string) ?? '',
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.toastService.success('¡Mensaje enviado! Te responderemos pronto');
          this.contactForm.reset();
          this.dialogRef.close(true);
        },
        error: (err) => {
          // Extraer mensaje específico del backend
          let errorMessage = 'Error al enviar el mensaje';

          if (err.status === 400) {
            errorMessage = err.error?.mensaje || 'Datos del mensaje inválidos';
          } else if (err.status === 500) {
            errorMessage = 'Error del servidor. Por favor, intenta más tarde';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }

          this.toastService.error(errorMessage);
          console.error('Error al enviar mensaje:', err);
          this.contactForm.markAllAsTouched();
        },
      });
  }

  // Cerrar modal (utilizado por el botón X)
  close() {
    this.dialogRef.close();
  }
}
