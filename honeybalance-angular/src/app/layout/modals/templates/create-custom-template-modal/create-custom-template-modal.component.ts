import { Component, signal, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomField, CustomTemplate } from '../../../../core/models/template.models';

interface ExtendedCustomField extends CustomField {
  options?: string; // Para campos tipo "options", las opciones separadas por coma
}

@Component({
  selector: 'app-create-custom-template-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl w-full max-w-xl" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>

      <!-- Header -->
      <div class="relative flex items-center justify-between p-6">
        <h2 class="text-lg font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Crear Plantilla Personalizada</h2>
        <button class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center" (click)="close.emit()">
          x
        </button>
      </div>

      <!-- Content -->
      <div class="relative p-6 space-y-5 max-h-[70vh] overflow-y-auto">
        <!-- Nombre de la plantilla -->
        <div>
          <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nombre de la plantilla</label>
          <input 
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm" 
            placeholder="Ej: Formulario de gastos de viaje" 
            [(ngModel)]="name" 
          />
        </div>

        <!-- Descripción -->
        <div>
          <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Descripción (opcional)</label>
          <textarea 
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm resize-none" 
            placeholder="Describe para qué usarás esta plantilla"
            rows="2"
            [(ngModel)]="description"
          ></textarea>
        </div>

        <!-- Color de identificación -->
        <div>
          <label class="block text-sm font-medium mb-3 text-[#FFD8A9]/90">Color de identificación</label>
          <div class="flex items-center gap-3">
            @for (color of colors; track color) {
              <button 
                type="button"
                class="w-12 h-12 rounded-xl border-2 transition-all hover:scale-105"
                [style.backgroundColor]="color"
                [class.border-white]="selectedColor === color"
                [class.border-transparent]="selectedColor !== color"
                [class.ring-2]="selectedColor === color"
                [class.ring-white/30]="selectedColor === color"
                (click)="selectedColor = color"
              ></button>
            }
          </div>
        </div>

        <!-- Campos de la plantilla -->
        <div>
          <div class="flex items-center justify-between mb-3">
            <label class="block text-sm font-medium text-[#FFD8A9]/90">Campos de la plantilla</label>
            <button 
              type="button" 
              class="px-3 py-1.5 rounded-lg bg-[#FFD8A9]/10 text-[#FFD8A9] text-sm hover:bg-[#FFD8A9]/20 transition-colors flex items-center gap-1.5"
              (click)="addField()"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
              Agregar campo
            </button>
          </div>

          <div class="space-y-3">
            @for (field of fields; track field.id; let i = $index) {
              <div class="p-4 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20">
                <div class="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label class="block text-xs text-[#F9F9F9]/60 mb-1.5">Nombre del campo {{ i + 1 }}</label>
                    <input 
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      [(ngModel)]="field.name"
                      [disabled]="isDefault(field)"
                      placeholder="Nombre"
                    />
                  </div>
                  <div>
                    <label class="block text-xs text-[#F9F9F9]/60 mb-1.5">Tipo de dato</label>
                    <select 
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      [(ngModel)]="field.type"
                      [disabled]="isDefault(field)"
                    >
                      <option value="text">Texto</option>
                      <option value="number">Número</option>
                      <option value="date">Fecha</option>
                      <option value="options">Opciones</option>
                    </select>
                  </div>
                </div>

                <!-- Input para opciones cuando el tipo es "options" -->
                @if (field.type === 'options') {
                  <div class="mb-3">
                    <label class="block text-xs text-[#F9F9F9]/60 mb-1.5">Opciones (separadas por coma)</label>
                    <input 
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      [(ngModel)]="field.options"
                      [disabled]="isDefault(field)"
                      placeholder="Ej: Mañana, Tarde, Noche"
                    />
                    @if (field.options && field.options.trim()) {
                      <div class="mt-2 flex flex-wrap gap-1.5">
                        @for (opt of field.options.split(','); track opt) {
                          @if (opt.trim()) {
                            <span class="px-2 py-1 rounded-md bg-[#FFD8A9]/10 text-[#FFD8A9] text-xs">{{ opt.trim() }}</span>
                          }
                        }
                      </div>
                    }
                  </div>
                }

                <div class="flex items-center justify-between">
                  <label class="flex items-center gap-2 text-sm text-[#F9F9F9]/60 cursor-pointer">
                    <input 
                      type="checkbox" 
                      class="w-4 h-4 rounded border-[#FFD8A9]/20 bg-[#0F0F0F]/50 text-[#FFD8A9] focus:ring-[#FFD8A9]/50 disabled:opacity-50 disabled:cursor-not-allowed"
                      [(ngModel)]="field.required" 
                      [disabled]="isDefault(field)"
                    />
                    <span [class.text-[#F9F9F9]/30]="isDefault(field)">Campo obligatorio @if (isDefault(field)) {<span class="text-xs">(predeterminado)</span>}</span>
                  </label>
                  
                  @if (!isDefault(field)) {
                    <button 
                      type="button" 
                      class="text-red-400 text-sm hover:text-red-300 transition-colors"
                      (click)="removeField(i)"
                    >
                      Eliminar
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="relative flex items-center justify-end gap-3 p-6">
        <button 
          class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
          (click)="close.emit()"
        >
          Cancelar
        </button>
        <button 
          class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
          [disabled]="!isFormValid()"
          (click)="onCreate()"
        >
          Crear Plantilla
        </button>
      </div>
    </div>
  </div>
  `,
})
export class CreateCustomTemplateModalComponent {
  close = output<void>();
  create = output<Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'>>();

  name = '';
  description = '';
  selectedColor = '#FFD8A9';
  colors = ['#FFD8A9', '#FF9B9B', '#A8E6CF', '#87CEEB', '#DDA0DD', '#FFB347'];

  fields: ExtendedCustomField[] = [
    { id: 'default-name', name: 'Nombre', type: 'text', required: true },
    { id: 'default-category', name: 'Categoría', type: 'text', required: true },
    { id: 'default-type', name: 'Tipo', type: 'options', required: true, options: 'Ingreso, Gasto' },
  ];

  isDefault(field: ExtendedCustomField): boolean { 
    return field.id === 'default-name' || field.id === 'default-category' || field.id === 'default-type'; 
  }

  addField(): void { 
    this.fields.push({ 
      id: crypto.randomUUID(), 
      name: '', 
      type: 'text', 
      required: false 
    }); 
  }

  removeField(index: number): void { 
    this.fields.splice(index, 1); 
  }

  isFormValid(): boolean {
    // Debe tener nombre
    if (!this.name.trim()) return false;
    
    // Debe tener color
    if (!this.selectedColor) return false;
    
    // Debe tener al menos un campo adicional (además de los 3 predeterminados)
    const additionalFields = this.fields.filter(f => !this.isDefault(f) && f.name.trim());
    if (additionalFields.length < 1) return false;

    // Los campos tipo "options" deben tener opciones definidas
    const invalidOptionsFields = this.fields.filter(f => 
      f.type === 'options' && 
      !this.isDefault(f) && 
      (!f.options || !f.options.trim())
    );
    if (invalidOptionsFields.length > 0) return false;
    
    return true;
  }

  onCreate(): void {
    if (!this.isFormValid()) return;
    
    const payload: Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'> = {
      name: this.name.trim(),
      description: this.description.trim(),
      color: this.selectedColor,
      fields: this.fields
        .filter(f => f.name.trim())
        .map(f => {
          const baseField: CustomField = {
            id: f.id,
            name: f.name.trim(),
            type: f.type,
            required: f.required
          };
          
          // Si es tipo options, guardamos las opciones en defaultValue como array
          if (f.type === 'options' && f.options) {
            baseField.defaultValue = f.options.split(',').map(o => o.trim()).filter(o => o);
          }
          
          return baseField;
        }),
    };
    this.create.emit(payload);
  }
}

