import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomTemplate } from '../../../../core/models/template.models';

@Component({
  selector: 'app-edit-custom-template-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-xl shadow-2xl border border-[#FFD8A9]/20" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6">
        <div>
          <h2 class="text-lg font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Editar plantilla</h2>
        </div>
        <button
          (click)="close.emit()"
          class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
          type="button">
          ×
        </button>
      </div>

      <!-- Content -->
      <form (ngSubmit)="onSubmit()" class="relative p-6 space-y-5">
        <!-- Nombre -->
        <div>
          <label class="block text-sm mb-2 text-[#FFD8A9]/90 font-medium">Nombre de la plantilla</label>
          <input 
            [(ngModel)]="name" 
            name="name" 
            placeholder="Ej: Gastos mensuales"
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all" 
            required />
        </div>

        <!-- Descripción -->
        <div>
          <label class="block text-sm mb-2 text-[#FFD8A9]/90 font-medium">Descripción (opcional)</label>
          <textarea 
            [(ngModel)]="description" 
            name="description" 
            placeholder="Describe para qué usarás esta plantilla..."
            rows="3"
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all resize-none"></textarea>
        </div>

        <!-- Color -->
        <div>
          <label class="block text-sm mb-2 text-[#FFD8A9]/90 font-medium">Color identificador</label>
          
          <!-- Colores predefinidos -->
          <div class="flex items-center gap-2 mb-3">
            @for (c of colors; track c) {
              <button 
                type="button"
                class="w-12 h-12 rounded-xl border-2 transition-all hover:scale-105"
                [style.backgroundColor]="c"
                [class.border-white]="color === c"
                [class.border-transparent]="color !== c"
                [class.ring-2]="color === c"
                [class.ring-white/30]="color === c"
                (click)="color = c"
              ></button>
            }
            
            <!-- Botón para abrir selector de color nativo del navegador -->
            <input
              type="color"
              [(ngModel)]="color"
              name="colorPicker"
              class="hidden"
              #colorPicker
            />
            <button 
              type="button"
              class="w-12 h-12 rounded-xl border-2 border-dashed border-white/20 hover:border-white/40 transition-all flex items-center justify-center text-white/40 hover:text-white/60"
              (click)="colorPicker.click()"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
            </button>
          </div>

          <!-- Input manual de color hexadecimal -->
          <div>
            <label class="block text-xs text-[#F9F9F9]/60 mb-2">O ingresa un código hexadecimal</label>bel>
            <div class="flex items-center gap-3">
              <input 
                [(ngModel)]="color" 
                name="colorHex" 
                type="text"
                placeholder="#FFD8A9"
                maxlength="7"
                class="flex-1 px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-base placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all" 
              />
              <div 
                class="w-12 h-12 rounded-xl border-2 border-white/10"
                [style.backgroundColor]="color"
              ></div>
            </div>
          </div>
        </div>

        <!-- Botones -->
        <div class="flex items-center justify-end gap-3 pt-2">
          <button 
            type="button" 
            class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
            (click)="close.emit()">
            Cancelar
          </button>
          <button 
            type="submit" 
            class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
            [disabled]="!name.trim() || !hasChanges()">
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  </div>
  `,
})
export class EditCustomTemplateModalComponent {
  template = input<CustomTemplate | null>(null);
  close = output<void>();
  submit = output<{ name: string; description: string; color: string }>();

  name = '';
  description = '';
  color = '#FFD8A9';

  // Valores originales para comparar
  originalName = '';
  originalDescription = '';
  originalColor = '#FFD8A9';

  // Colores predefinidos (mismos que en crear plantilla)
  colors = ['#FFD8A9', '#FF9B9B', '#A8E6CF', '#87CEEB', '#DDA0DD', '#FFB347'];

  ngOnInit() {
    const t = this.template();
    if (t) { 
      this.name = t.name;
      this.description = t.description || '';
      this.color = t.color || '#FFD8A9';
      
      // Guardar valores originales
      this.originalName = t.name;
      this.originalDescription = t.description || '';
      this.originalColor = t.color || '#FFD8A9';
    }
  }

  hasChanges(): boolean {
    return this.name.trim() !== this.originalName ||
           this.description.trim() !== this.originalDescription ||
           this.color !== this.originalColor;
  }

  onSubmit() {
    this.submit.emit({ name: this.name.trim(), description: this.description.trim(), color: this.color });
  }
}
