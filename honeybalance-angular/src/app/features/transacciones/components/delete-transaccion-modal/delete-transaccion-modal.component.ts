import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Transaccion } from '../../models/transaccion.model';

@Component({
  selector: 'app-delete-transaccion-modal',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out')
      ]),
      transition('in => out', [
        animate('400ms ease-in-out', style({ opacity: 0, transform: 'scale(0.92)' }))
      ])
    ])
  ],
  template: `
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] modal-overlay"
      (click)="closeModal()"
    >
      <div
        [@fadeScale]="closing ? 'out' : 'in'"
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-sm shadow-2xl border border-[#FFD8A9]/20"
        (click)="$event.stopPropagation()"
      >
        <!-- Decorative glow effects -->
        <div
          class="absolute -top-16 -right-16 w-32 h-32 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-16 -left-16 w-32 h-32 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
        ></div>

        <!-- Close (X) button -->
        <button
          type="button"
          (click)="closeModal(); $event.stopPropagation()"
          aria-label="Cerrar"
          class="absolute top-3 right-3 w-7 h-7 rounded-lg text-[#F9F9F9]/70 hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center z-10"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>

        <!-- Content -->
        <div class="relative p-6 pt-8">
          <!-- Icon -->
          <div class="flex justify-center mb-5">
            <div
              class="w-14 h-14 rounded-full bg-[#EF4444]/15 flex items-center justify-center border border-[#EF4444]/25"
            >
              <svg
                class="w-7 h-7 text-[#EF4444]"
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
            class="text-xl font-bold mb-2 text-center bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
          >
            Eliminar Transacción
          </h2>
          <p class="text-[#F9F9F9]/50 mb-5 text-sm text-center">
            ¿Estás seguro de eliminar esta transacción?
          </p>

          <!-- Transaccion Info -->
          <div
            class="bg-[#0F0F0F]/40 border border-[#FFD8A9]/15 rounded-xl p-4 mb-5"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1 min-w-0">
                <h4 class="text-[#F9F9F9] font-medium text-sm truncate">{{ transaccion().nombre }}</h4>
                <span class="text-[#F9F9F9]/40 text-xs">{{ formatDate(transaccion().fecha) }}</span>
              </div>
              <span 
                class="font-semibold text-sm ml-3"
                [class.text-[#4ade80]]="transaccion().tipo === 'ingreso'"
                [class.text-[#ef4444]]="transaccion().tipo === 'gasto'"
              >
                {{ transaccion().tipo === 'ingreso' ? '+' : '-' }}{{ formatCurrency(transaccion().monto) }}
              </span>
            </div>
          </div>

          <!-- Botones -->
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
export class DeleteTransaccionModalComponent {
  transaccion = input.required<Transaccion>();
  closed = output<void>();
  confirmed = output<void>();

  closing = false;

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
  }

  onConfirm(): void {
    this.confirmed.emit();
    this.closeModal();
  }
}
