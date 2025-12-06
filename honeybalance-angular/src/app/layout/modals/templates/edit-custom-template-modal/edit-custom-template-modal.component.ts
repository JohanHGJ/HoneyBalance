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
    <div class="bg-[#1a1a1a] rounded-2xl w-full max-w-xl shadow-2xl border border-white/5" (click)="$event.stopPropagation()">
      <!-- Header -->
      <div class="flex items-center justify-between p-6 border-b border-white/10 bg-gradient-to-b from-white/[0.02] to-transparent">
        <div>
          <h2 class="text-white text-xl font-medium">Editar plantilla</h2>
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
      <form (ngSubmit)="onSubmit()" class="p-6 space-y-5">
        <!-- Nombre -->
        <div>
          <label class="block text-sm mb-2 text-gray-400">Nombre de la plantilla</label>
          <input 
            [(ngModel)]="name" 
            name="name" 
            placeholder="Ej: Gastos mensuales"
            class="w-full px-4 py-3 rounded-xl bg-[#252525] border border-transparent text-white placeholder-gray-500 focus:outline-none focus:border-[#9b87f5]/50 transition-colors" 
            required />
        </div>

        <!-- Descripción -->
        <div>
          <label class="block text-sm mb-2 text-gray-400">Descripción (opcional)</label>
          <textarea 
            [(ngModel)]="description" 
            name="description" 
            placeholder="Describe para qué usarás esta plantilla..."
            rows="3"
            class="w-full px-4 py-3 rounded-xl bg-[#252525] border border-transparent text-white placeholder-gray-500 focus:outline-none focus:border-[#9b87f5]/50 transition-colors resize-none"></textarea>
        </div>

        <!-- Color -->
        <div>
          <label class="block text-sm mb-2 text-gray-400">Color identificador</label>
          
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
            <label class="block text-xs text-gray-400 mb-2">O ingresa un código hexadecimal</label>
            <div class="flex items-center gap-3">
              <input 
                [(ngModel)]="color" 
                name="colorHex" 
                type="text"
                placeholder="#FFD8A9"
                maxlength="7"
                class="flex-1 px-4 py-3 rounded-xl bg-[#252525] border border-transparent text-white text-base placeholder-gray-500 focus:outline-none focus:border-[#9b87f5]/50 transition-colors" 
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
            class="px-6 py-3 rounded-xl text-white font-medium hover:shadow-lg active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
            [style.background-color]="'#C4935D'"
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
