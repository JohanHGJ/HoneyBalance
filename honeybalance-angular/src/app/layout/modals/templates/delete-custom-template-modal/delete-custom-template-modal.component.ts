import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomTemplate } from '../../../../core/models/template.models';

@Component({
  selector: 'app-delete-custom-template-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="close.emit()">
    <div class="bg-[#1a1a1a] rounded-2xl w-full max-w-md shadow-2xl border border-white/5" (click)="$event.stopPropagation()">
      <!-- Header -->
      <div class="flex items-center justify-between p-6 border-b border-white/10 bg-gradient-to-b from-white/[0.02] to-transparent">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
          </div>
          <div>
            <h2 class="text-white text-xl font-medium">Eliminar plantilla</h2>
          </div>
        </div>
        <button
          (click)="close.emit()"
          class="w-9 h-9 rounded-xl hover:bg-white/5 active:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all duration-200 hover:rotate-90"
          type="button">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Content -->
      <div class="p-6">
        <p class="text-gray-300 mb-2">
          ¿Estás seguro de que deseas eliminar la plantilla 
          <span class="text-white font-semibold">"{{ template()?.name }}"</span>?
        </p>
        <p class="text-gray-400 text-sm">
          Esta acción eliminará la plantilla y todos sus usos asociados. Esta acción no se puede deshacer.
        </p>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-end gap-3 p-6 border-t border-white/10 bg-gradient-to-t from-white/[0.02] to-transparent">
        <button 
          class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium" 
          (click)="close.emit()">
          Cancelar
        </button>
        <button 
          class="px-6 py-3 rounded-xl bg-red-500/20 text-red-300 hover:bg-red-500/30 hover:shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all duration-200 font-medium border border-red-500/30" 
          (click)="confirm.emit()">
          Eliminar plantilla
        </button>
      </div>
    </div>
  </div>
  `,
})
export class DeleteCustomTemplateModalComponent {
  template = input<CustomTemplate | null>(null);
  close = output<void>();
  confirm = output<void>();
}
