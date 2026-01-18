import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';

@Component({
  selector: 'app-apply-changes-to-uses-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]" (click)="closeModal()">
    <div [@fadeScale]="closing() ? 'out' : 'in'" class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-lg shadow-2xl border border-[#FFD8A9]/20 max-h-[80vh] flex flex-col" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6 flex-shrink-0">
        <div>
          <h2 class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent mb-1">Aplicar cambios a usos existentes</h2>
          <p class="text-sm text-gray-400">Selecciona los usos donde quieres aplicar los cambios de la plantilla</p>
        </div>
        <button
          (click)="closeModal()"
          class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
          type="button">
          x
        </button>
      </div>

      <!-- Content -->
      <div class="relative px-6 overflow-y-auto flex-1">
        @if (template()?.uses && template()!.uses.length > 0) {
          <!-- Seleccionar todos -->
          <div class="mb-4 p-3 rounded-xl bg-[#FFD8A9]/5 border border-[#FFD8A9]/20">
            <label class="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                class="w-5 h-5 rounded border-[#FFD8A9]/30 bg-[#0F0F0F]/50 text-[#FFD8A9] focus:ring-[#FFD8A9]/50"
                [checked]="allSelected()"
                [indeterminate]="someSelected()"
                (change)="toggleAll()"
              />
              <span class="text-white font-medium">Seleccionar todos los usos ({{ template()!.uses.length }})</span>
            </label>
          </div>

          <!-- Lista de usos -->
          <div class="space-y-2 mb-4">
            @for (use of template()!.uses; track use.id) {
              <div class="p-3 rounded-xl bg-[#0F0F0F]/50 border border-white/10 hover:border-[#FFD8A9]/20 transition-all">
                <label class="flex items-start gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    class="w-5 h-5 mt-0.5 rounded border-[#FFD8A9]/30 bg-[#0F0F0F]/50 text-[#FFD8A9] focus:ring-[#FFD8A9]/50"
                    [checked]="isSelected(use.id)"
                    (change)="toggleUse(use.id)"
                  />
                  <div class="flex-1">
                    <p class="text-white font-medium text-sm">{{ use.data['Nombre'] || 'Sin nombre' }}</p>
                    <p class="text-gray-400 text-xs mt-0.5">{{ use.data['Categoría'] || 'Sin categoría' }} • {{ formatDate(use.createdAt) }}</p>
                  </div>
                </label>
              </div>
            }
          </div>
        } @else {
          <div class="text-center py-8">
            <div class="w-16 h-16 rounded-2xl mx-auto mb-4 bg-white/[0.03] border border-white/[0.05] flex items-center justify-center">
              <svg class="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
            </div>
            <p class="text-gray-400">No hay usos existentes en esta plantilla</p>
          </div>
        }
      </div>

      <!-- Footer -->
      <div class="relative flex flex-col gap-3 p-6 border-t border-white/10 flex-shrink-0">
        @if (selectedUseIds().length > 0) {
          <div class="text-sm text-gray-400 text-center">
            Se aplicarán los cambios a {{ selectedUseIds().length }} {{ selectedUseIds().length === 1 ? 'uso' : 'usos' }}
          </div>
        }
        <div class="flex items-center justify-end gap-3">
          <button 
            class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-all duration-200 font-medium"
            (click)="closeModal()">
            Cancelar
          </button>
          <button 
            class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 transition-all duration-300"
            (click)="applyChanges()">
            {{ selectedUseIds().length > 0 ? 'Aplicar cambios' : 'Continuar sin aplicar' }}
          </button>
        </div>
      </div>
    </div>
  </div>
  `,
})
export class ApplyChangesToUsesModalComponent {
  template = input<CustomTemplate | null>(null);
  close = output<void>();
  apply = output<number[]>();

  selectedUseIds = signal<number[]>([]);
  closing = signal(false);

  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.close.emit(), 400);
  }

  allSelected(): boolean {
    const uses = this.template()?.uses || [];
    return uses.length > 0 && this.selectedUseIds().length === uses.length;
  }

  someSelected(): boolean {
    const selectedCount = this.selectedUseIds().length;
    const totalCount = this.template()?.uses?.length || 0;
    return selectedCount > 0 && selectedCount < totalCount;
  }

  toggleAll(): void {
    const uses = this.template()?.uses || [];
    if (this.allSelected()) {
      this.selectedUseIds.set([]);
    } else {
      this.selectedUseIds.set(uses.map(u => u.id));
    }
  }

  isSelected(useId: number): boolean {
    return this.selectedUseIds().includes(useId);
  }

  toggleUse(useId: number): void {
    const current = this.selectedUseIds();
    if (current.includes(useId)) {
      this.selectedUseIds.set(current.filter(id => id !== useId));
    } else {
      this.selectedUseIds.set([...current, useId]);
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  applyChanges(): void {
    const ids = this.selectedUseIds();
    console.log('Applying changes to', ids.length, 'uses:', ids);
    this.apply.emit(ids);
  }
}
