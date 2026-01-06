import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CustomTemplate,
  CustomTemplateUse,
  CustomField,
} from '../../../../core/models/template.models';

@Component({
  selector: 'app-edit-custom-template-use-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-xl shadow-2xl max-h-[85vh] overflow-y-auto border border-[#FFD8A9]/20" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6 sticky top-0 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl z-10">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center"
               [style.backgroundColor]="(template()?.color || '#FFD8A9') + '20'"
               [style.borderWidth]="'1px'"
               [style.borderStyle]="'solid'"
               [style.borderColor]="(template()?.color || '#FFD8A9') + '30'">
            <svg class="w-5 h-5" [style.color]="template()?.color || '#FFD8A9'" fill="currentColor" viewBox="0 0 16 16">
              <circle cx="8" cy="8" r="6"></circle>
            </svg>
          </div>
          <h2 class="text-lg font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Editar: {{ template()?.name || 'Plantilla' }}</h2>
        </div>
        <button class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center" (click)="close.emit()">
          ×
        </button>
      </div>

      <!-- Content -->
      <form (ngSubmit)="onSubmit()" class="relative p-6 space-y-5 overflow-x-hidden">
        @for (field of template()?.fields || []; track field.id) {
          <div class="w-full overflow-hidden">
            <label class="block text-sm text-[#FFD8A9]/90 mb-2 font-medium">
              {{ field.name }}
              @if (field.required) {
                <span class="text-red-400 ml-1">*</span>
              }
            </label>

            <!-- Campo tipo category (selector de categorías con iconos) -->
            @if (field.type === 'category') {
              <div class="grid grid-cols-4 gap-2 w-full">
                @for (category of categories; track category.value) {
                  <button type="button"
                          class="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-[#252525] border-2 transition-all duration-200 min-w-0"
                          [class.border-[#9b87f5]]="form[field.name] === category.value"
                          [class.bg-[#9b87f5]/10]="form[field.name] === category.value"
                          [class.border-transparent]="form[field.name] !== category.value"
                          (click)="setValue(field.name, category.value)">
                    <div class="w-6 h-6 flex-shrink-0"
                         [class.text-gray-400]="form[field.name] !== category.value"
                         [class.text-[#9b87f5]]="form[field.name] === category.value">
                      @switch (category.value) {
                        @case ('Alimentos') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                        }
                        @case ('Vivienda') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
                        }
                        @case ('Transporte') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg>
                        }
                        @case ('Restaurantes') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                        }
                        @case ('Salud') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
                        }
                        @case ('Entretenimiento') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        }
                        @case ('Ropa') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                        }
                        @case ('Educación') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"></path></svg>
                        }
                        @case ('Viajes') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                        }
                        @case ('Regalos') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"></path></svg>
                        }
                        @case ('Cafetería') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
                        }
                        @case ('Servicios') {
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        }
                      }
                    </div>
                    <span class="text-[10px] text-center leading-tight truncate w-full"
                          [class.text-gray-400]="form[field.name] !== category.value"
                          [class.text-[#9b87f5]]="form[field.name] === category.value">
                      {{ category.label }}
                    </span>
                  </button>
                }
              </div>
            }

            <!-- Campo tipo texto -->
            @if (field.type === 'text') {
              <input type="text" 
                     class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                     [(ngModel)]="form[field.name]" 
                     [name]="field.id" 
                     [required]="field.required"
                     placeholder="Ingresa {{ field.name.toLowerCase() }}" />
            }

            <!-- Campo tipo número -->
            @else if (field.type === 'number') {
              <input type="number" 
                     step="0.01"
                     class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                     [(ngModel)]="form[field.name]" 
                     [name]="field.id" 
                     [required]="field.required"
                     placeholder="Ingresa {{ field.name.toLowerCase() }}" />
            }

            <!-- Campo tipo fecha -->
            @else if (field.type === 'date') {
              <input type="date" 
                     class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                     [(ngModel)]="form[field.name]" 
                     [name]="field.id" 
                     [required]="field.required" />
            }

            <!-- Campo tipo opciones -->
            @else if (field.type === 'options') {
              @if (field.name === 'Tipo') {
                <!-- Botones de Ingreso/Gasto -->
                <div class="grid grid-cols-2 gap-3">
                  <button type="button"
                          class="flex items-center justify-center gap-3 p-4 rounded-xl bg-[#252525] border-2 transition-all duration-200"
                          [class.border-[#9b87f5]]="form[field.name] === 'Ingreso'"
                          [class.bg-[#9b87f5]/10]="form[field.name] === 'Ingreso'"
                          [class.border-transparent]="form[field.name] !== 'Ingreso'"
                          (click)="setValue(field.name, 'Ingreso')">
                    <svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path>
                    </svg>
                    <span class="text-white font-medium">Ingreso</span>
                  </button>
                  <button type="button"
                          class="flex items-center justify-center gap-3 p-4 rounded-xl bg-[#252525] border-2 transition-all duration-200"
                          [class.border-[#9b87f5]]="form[field.name] === 'Gasto'"
                          [class.bg-[#9b87f5]/10]="form[field.name] === 'Gasto'"
                          [class.border-transparent]="form[field.name] !== 'Gasto'"
                          (click)="setValue(field.name, 'Gasto')">
                    <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
                    </svg>
                    <span class="text-white font-medium">Gasto</span>
                  </button>
                </div>
              } @else {
                <select class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                        [(ngModel)]="form[field.name]" 
                        [name]="field.id" 
                        [required]="field.required">
                  <option value="">Selecciona una opción</option>
                  @for (option of getOptionsArray(field); track option) {
                    <option [value]="option">{{ option }}</option>
                  }
                </select>
              }
            }

            <!-- Campo tipo booleano -->
            @else if (field.type === 'boolean') {
              <label class="flex items-center gap-3 p-3 rounded-xl bg-[#252525] cursor-pointer">
                <input type="checkbox" 
                       class="w-5 h-5 rounded border-gray-600 text-[#9b87f5] focus:ring-[#9b87f5] focus:ring-offset-0 bg-[#1a1a1a]"
                       [(ngModel)]="form[field.name]" 
                       [name]="field.id" />
                <span class="text-white">{{ form[field.name] ? 'Sí' : 'No' }}</span>
              </label>
            }
          </div>
        }

        <!-- Footer -->
        <div class="relative flex items-center justify-end gap-3 pt-4">
          <button type="button" 
                  class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
                  (click)="close.emit()">
            Cancelar
          </button>
          <button type="submit" 
                  class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
                  [disabled]="!isFormValid() || !hasChanges()">
            Actualizar
          </button>
        </div>
      </form>
    </div>
  </div>
  `,
})
export class EditCustomTemplateUseModalComponent {
  template = input<CustomTemplate | null>(null);
  use = input<CustomTemplateUse | null>(null);
  close = output<void>();
  submit = output<Record<string, any>>();

  form: Record<string, any> = {};
  originalForm: Record<string, any> = {};

  categories = [
    { value: 'Alimentos', label: 'Alimentos' },
    { value: 'Vivienda', label: 'Vivienda' },
    { value: 'Transporte', label: 'Transporte' },
    { value: 'Restaurantes', label: 'Restaurantes' },
    { value: 'Salud', label: 'Salud' },
    { value: 'Entretenimiento', label: 'Entretenimiento' },
    { value: 'Ropa', label: 'Ropa' },
    { value: 'Educación', label: 'Educación' },
    { value: 'Viajes', label: 'Viajes' },
    { value: 'Regalos', label: 'Regalos' },
    { value: 'Cafetería', label: 'Cafetería' },
    { value: 'Servicios', label: 'Servicios' },
  ];

  ngOnInit() {
    const u = this.use();
    if (u) {
      this.form = { ...u.data };
      this.originalForm = { ...u.data };
    }
  }

  setValue(key: string, value: any) {
    this.form[key] = value;
  }

  getOptionsArray(field: CustomField): string[] {
    if (Array.isArray(field.defaultValue)) {
      return field.defaultValue;
    }
    if (typeof field.defaultValue === 'string') {
      return field.defaultValue.split(',').map((s) => s.trim());
    }
    return [];
  }

  isFormValid(): boolean {
    const t = this.template();
    if (!t) return false;

    for (const f of t.fields) {
      if (
        f.required &&
        (this.form[f.name] === undefined || this.form[f.name] === '' || this.form[f.name] === null)
      ) {
        return false;
      }
    }
    return true;
  }

  hasChanges(): boolean {
    // Comparar los valores del form actual con el original
    const keys = Object.keys(this.form);
    for (const key of keys) {
      if (this.form[key] !== this.originalForm[key]) {
        return true;
      }
    }
    return false;
  }

  onSubmit(): void {
    if (!this.isFormValid() || !this.hasChanges()) return;
    this.submit.emit(this.form);
  }
}
