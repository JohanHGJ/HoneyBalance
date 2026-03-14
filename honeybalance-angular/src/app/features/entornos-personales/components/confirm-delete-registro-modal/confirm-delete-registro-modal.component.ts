import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { RegistroGuardado } from '../../models/registro-guardado.model';

/**
 * Modal de confirmacion para eliminar un registro del historial.
 * Sigue el patron visual de DeleteMetaModalComponent (metas feature).
 */
@Component({
  selector: 'app-confirm-delete-registro-modal',
  standalone: true,
  imports: [DatePipe],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [
        animate('400ms ease-in-out', style({ opacity: 0, transform: 'scale(0.92)' })),
      ]),
    ]),
  ],
  template: `
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] modal-overlay"
      (click)="closeModal()"
    >
      <div
        [@fadeScale]="closing ? 'out' : 'in'"
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-md shadow-2xl border border-[#FFD8A9]/20"
        (click)="$event.stopPropagation()"
      >
        <!-- Decorative glow -->
        <div
          class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
        ></div>

        <!-- Close button -->
        <button
          type="button"
          (click)="closeModal(); $event.stopPropagation()"
          aria-label="Cerrar"
          class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center z-10"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            ></path>
          </svg>
        </button>

        <!-- Content -->
        <div class="relative p-6">
          <!-- Trash icon -->
          <div class="flex justify-center mb-4">
            <div
              class="w-16 h-16 rounded-full bg-[#EF4444]/20 flex items-center justify-center border border-[#EF4444]/30"
            >
              <svg
                class="w-8 h-8 text-[#EF4444]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                ></path>
              </svg>
            </div>
          </div>

          <h2
            class="text-2xl font-bold mb-2 text-center bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
          >
            Eliminar Registro
          </h2>
          <p class="text-[#F9F9F9]/60 mb-6 text-sm text-center">
            Esta acci&oacute;n no se puede deshacer
          </p>

          <!-- Record info -->
          <div class="bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 rounded-xl p-4 mb-6">
            <div class="space-y-2">
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Nombre:</span>
                <span class="text-[#F9F9F9] font-semibold text-right">{{ registro().titulo }}</span>
              </div>
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Valor:</span>
                <span class="text-[#FFD8A9] font-semibold">{{ registro().valorPrincipal }}</span>
              </div>
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Fecha:</span>
                <span class="text-[#F9F9F9]/80 text-sm">{{
                  registro().fecha | date: 'dd/MM/yyyy HH:mm'
                }}</span>
              </div>
              @if (registro().etiqueta) {
                <div class="flex justify-between items-start">
                  <span class="text-[#F9F9F9]/60 text-sm">Estado:</span>
                  <span class="text-[#FFD8A9] text-sm">{{ registro().etiqueta }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Buttons -->
          <div class="flex gap-3">
            <button
              type="button"
              (click)="closeModal()"
              class="flex-1 px-6 py-3 rounded-xl bg-[#2A2A2A] text-[#F9F9F9]/70 hover:text-[#fdfdfd] hover:bg-[#333333] transition-all font-medium text-sm"
            >
              Cancelar
            </button>
            <button
              type="button"
              (click)="onConfirm()"
              class="flex-1 px-6 py-3 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444] font-medium hover:bg-[#EF4444]/20 transition-all text-sm"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmDeleteRegistroModalComponent {
  registro = input.required<RegistroGuardado>();
  confirmed = output<void>();
  closed = output<void>();

  closing = false;

  onConfirm(): void {
    this.confirmed.emit();
    this.closeModal();
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
  }
}
