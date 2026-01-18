import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CustomTemplate } from '../../../../core/models/template.models';

@Component({
  selector: 'app-delete-custom-template-modal',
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
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="closeModal()">
    <div 
      [@fadeScale]="closing ? 'out' : 'in'"
      class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-md shadow-2xl border border-[#FFD8A9]/20" 
      (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </div>
          <div>
            <h2 class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Eliminar plantilla</h2>
          </div>
        </div>
        <button
          (click)="closeModal()"
          class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
          type="button">
          ×
        </button>
      </div>

      <!-- Content -->
      <div class="relative p-6">
        <p class="text-gray-300 mb-2">
          ¿Estás seguro de que deseas eliminar la plantilla 
          <span class="text-white font-semibold">"{{ template()?.name }}"</span>?
        </p>
        <p class="text-gray-400 text-sm">
          Esta acción eliminará la plantilla y todos sus usos asociados. Esta acción no se puede deshacer.
        </p>
      </div>

      <!-- Footer -->
      <div class="relative flex items-center justify-end gap-3 p-6">
        <button 
          class="px-6 py-3 rounded-xl bg-[#2A2A2A] text-[#F9F9F9]/70 hover:bg-[#333333] transition-all duration-200 font-medium" 
          (click)="closeModal()">
          Cancelar
        </button>
        <button 
          class="px-6 py-3 rounded-xl bg-red-500/20 text-red-300 hover:bg-red-500/30 hover:shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all duration-200 font-medium border border-red-500/30" 
          (click)="onConfirm()">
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

  closing = false;

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.close.emit(), 400);
  }

  onConfirm(): void {
    this.confirm.emit();
    this.closeModal();
  }
}
