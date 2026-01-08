import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-delete-field-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-sm shadow-2xl border border-[#FFD8A9]/20" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-5">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
          </div>
          <h2 class="text-base font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Eliminar campo</h2>
        </div>
      </div>

      <!-- Content -->
      <div class="relative px-5 pb-5">
        <p class="text-gray-300 text-sm mb-2">
          ¿Estás seguro de que deseas eliminar el campo <span class="text-white font-semibold">"{{ fieldName() }}"</span>?
        </p>
        <p class="text-gray-400 text-xs">
          Esta acción no se puede deshacer.
        </p>
      </div>

      <!-- Footer -->
      <div class="relative flex items-center justify-end gap-3 px-5 pb-5">
        <button 
          class="px-4 py-2 rounded-lg bg-white/5 text-gray-400 text-sm hover:bg-white/10 hover:text-white transition-all duration-200" 
          (click)="close.emit()">
          Cancelar
        </button>
        <button 
          class="px-4 py-2 rounded-lg bg-red-500/20 text-red-300 text-sm hover:bg-red-500/30 border border-red-500/30 transition-all duration-200" 
          (click)="confirm.emit()">
          Eliminar
        </button>
      </div>
    </div>
  </div>
  `,
})
export class ConfirmDeleteFieldModalComponent {
  fieldName = input<string>('');
  close = output<void>();
  confirm = output<void>();
}
