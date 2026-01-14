import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Meta } from '../../models/meta.model';

@Component({
  selector: 'app-delete-meta-modal',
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
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-md shadow-2xl border border-[#EF4444]/30"
        (click)="$event.stopPropagation()"
      >
        <!-- Decorative glow effects -->
        <div
          class="absolute -top-20 -right-20 w-40 h-40 bg-[#EF4444]/10 rounded-full blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#DC2626]/10 rounded-full blur-3xl pointer-events-none"
        ></div>

        <!-- Close (X) button -->
        <button
          type="button"
          (click)="closeModal()"
          aria-label="Cerrar"
          class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#EF4444] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
        >
          x
        </button>

        <!-- Content -->
        <div class="relative p-6">
          <!-- Icon Warning -->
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
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                ></path>
              </svg>
            </div>
          </div>

          <h2
            class="text-2xl font-bold mb-2 text-center bg-gradient-to-r from-[#EF4444] to-[#DC2626] bg-clip-text text-transparent"
          >
            ¿Eliminar Meta?
          </h2>
          <p class="text-[#F9F9F9]/60 mb-6 text-sm text-center">
            Esta acción no se puede deshacer
          </p>

          <!-- Meta Info -->
          <div
            class="bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 rounded-xl p-4 mb-6"
          >
            <div class="space-y-2">
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Nombre:</span>
                <span class="text-[#F9F9F9] font-semibold text-right">{{
                  meta().nombre
                }}</span>
              </div>
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Monto Actual:</span>
                <span class="text-[#FFD8A9] text-sm">{{
                  formatCurrency(meta().montoActual)
                }}</span>
              </div>
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Monto Objetivo:</span>
                <span class="text-[#F9F9F9] font-semibold">{{
                  formatCurrency(meta().montoObjetivo)
                }}</span>
              </div>
              <div class="flex justify-between items-start">
                <span class="text-[#F9F9F9]/60 text-sm">Progreso:</span>
                <span class="text-[#FFD8A9] font-semibold"
                  >{{ getProgreso() | number : '1.0-0' }}%</span
                >
              </div>
            </div>
          </div>

          <!-- Botones -->
          <div class="flex gap-3">
            <button
              type="button"
              (click)="closeModal()"
              class="flex-1 px-6 py-3 rounded-xl border border-[#FFD8A9]/30 text-[#F9F9F9] hover:bg-[#FFD8A9]/10 transition-all font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              (click)="confirmed.emit()"
              class="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white font-semibold hover:shadow-lg hover:shadow-[#EF4444]/30 transition-all"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DeleteMetaModalComponent {
  meta = input.required<Meta>();
  closed = output<void>();
  confirmed = output<void>();

  closing = false;

  getProgreso(): number {
    const progreso = (this.meta().montoActual / this.meta().montoObjetivo) * 100;
    return Math.min(progreso, 100);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
  }
}
