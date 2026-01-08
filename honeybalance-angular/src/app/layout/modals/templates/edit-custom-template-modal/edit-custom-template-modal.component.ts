import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomTemplate, CustomField } from '../../../../core/models/template.models';
import { ConfirmDeleteFieldModalComponent } from '../confirm-delete-field-modal/confirm-delete-field-modal.component';

interface ExtendedCustomField extends CustomField {
  options?: string; // Para campos tipo "options", las opciones separadas por coma
}

@Component({
  selector: 'app-edit-custom-template-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDeleteFieldModalComponent],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-xl shadow-2xl border border-[#FFD8A9]/20 max-h-[85vh] flex flex-col" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6 flex-shrink-0">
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
      <div class="relative px-6 pb-6 space-y-5 overflow-y-auto flex-1">
        <!-- Nombre -->
        <div>
          <label class="block text-sm mb-2 text-[#FFD8A9]/90 font-medium">Nombre de la plantilla</label>
          <input 
            [(ngModel)]="name" 
            name="name" 
            placeholder="Ej: Gastos mensuales"
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:ring-2 backdrop-blur-sm transition-all"
            [class.border-[#FFD8A9]/20]="!nameError"
            [class.focus:border-[#FFD8A9]/60]="!nameError"
            [class.focus:ring-[#FFD8A9]/20]="!nameError"
            [class.border-red-500/50]="nameError"
            [class.focus:border-red-500]="nameError"
            [class.focus:ring-red-500/20]="nameError"
            (ngModelChange)="validateTemplateName()"
            (blur)="validateTemplateName()"
            required />
          @if (nameError) {
            <p class="text-red-400 text-xs mt-1 flex items-center gap-1">
              <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
              </svg>
              {{ nameError }}
            </p>
          }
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
            <label class="block text-xs text-[#F9F9F9]/60 mb-2"><br/>O ingresa un código hexadecimal</label>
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

        <!-- Campos de la plantilla -->
        <div class="pt-5">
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
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      [class.border-[#FFD8A9]/20]="!hasFieldError('field-name-' + i)"
                      [class.focus:border-[#FFD8A9]/60]="!hasFieldError('field-name-' + i)"
                      [class.focus:ring-[#FFD8A9]/20]="!hasFieldError('field-name-' + i)"
                      [class.border-red-500/50]="hasFieldError('field-name-' + i)"
                      [class.focus:border-red-500]="hasFieldError('field-name-' + i)"
                      [class.focus:ring-red-500/20]="hasFieldError('field-name-' + i)"
                      [(ngModel)]="field.name"
                      [name]="'field-name-' + i"
                      [disabled]="isDefault(field)"
                      (ngModelChange)="validateFieldName(i)"
                      (blur)="validateFieldName(i)"
                      placeholder="Nombre"
                    />
                    @if (hasFieldError('field-name-' + i)) {
                      <p class="text-red-400 text-xs mt-1 flex items-center gap-1">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                        </svg>
                        {{ getFieldError('field-name-' + i) }}
                      </p>
                    }
                  </div>
                  <div>
                    <label class="block text-xs text-[#F9F9F9]/60 mb-1.5">Tipo de dato</label>
                    <select 
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      [(ngModel)]="field.type"
                      [name]="'field-type-' + i"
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
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      [class.border-[#FFD8A9]/20]="!hasFieldError('field-options-' + i)"
                      [class.focus:border-[#FFD8A9]/60]="!hasFieldError('field-options-' + i)"
                      [class.focus:ring-[#FFD8A9]/20]="!hasFieldError('field-options-' + i)"
                      [class.border-red-500/50]="hasFieldError('field-options-' + i)"
                      [class.focus:border-red-500]="hasFieldError('field-options-' + i)"
                      [class.focus:ring-red-500/20]="hasFieldError('field-options-' + i)"
                      [(ngModel)]="field.options"
                      [name]="'field-options-' + i"
                      [disabled]="isDefault(field)"
                      (ngModelChange)="validateFieldOptions(i)"
                      (blur)="validateFieldOptions(i)"
                      placeholder="Ej: Mañana, Tarde, Noche"
                    />
                    @if (hasFieldError('field-options-' + i)) {
                      <p class="text-red-400 text-xs mt-1 flex items-center gap-1">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                        </svg>
                        {{ getFieldError('field-options-' + i) }}
                      </p>
                    }
                    @if (field.options && field.options.trim() && !hasFieldError('field-options-' + i)) {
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
                      [name]="'field-required-' + i"
                      [disabled]="isDefault(field)"
                    />
                    <span [class.text-[#F9F9F9]/30]="isDefault(field)">Campo obligatorio @if (isDefault(field)) {<span class="text-xs">(predeterminado)</span>}</span>
                  </label>
                  
                  @if (!isDefault(field)) {
                    <button 
                      type="button" 
                      class="text-red-400 text-sm hover:text-red-300 transition-colors"
                      (click)="openDeleteFieldConfirm(i, field.name)"
                    >
                      Eliminar
                    </button>
                  }
                </div>
              </div>
            }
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
            type="button" 
            class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
            [disabled]="!isFormValid() || !hasChanges()"
            (click)="onSubmit()">
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  </div>

  @if (showDeleteFieldConfirm()) {
    <app-confirm-delete-field-modal
      [fieldName]="fieldToDeleteName()"
      (close)="closeDeleteFieldConfirm()"
      (confirm)="confirmDeleteField()"
    ></app-confirm-delete-field-modal>
  }
  `,
})
export class EditCustomTemplateModalComponent {
  template = input<CustomTemplate | null>(null);
  close = output<void>();
  submit = output<{ name: string; description: string; color: string; fields: CustomField[] }>();
  updateMetadata = output<{ name: string; description: string; color: string }>();

  name = '';
  description = '';
  color = '#FFD8A9';
  fields: ExtendedCustomField[] = [];

  // Valores originales para comparar
  originalName = '';
  originalDescription = '';
  originalColor = '#FFD8A9';
  originalFields: ExtendedCustomField[] = [];

  // Colores predefinidos (mismos que en crear plantilla)
  colors = ['#FFD8A9', '#FF9B9B', '#A8E6CF', '#87CEEB', '#DDA0DD', '#FFB347'];

  // Control de modal de confirmación de eliminación
  showDeleteFieldConfirm = signal<boolean>(false);
  fieldToDeleteIndex = signal<number>(-1);
  fieldToDeleteName = signal<string>('');

  // Validaciones
  nameError = '';
  fieldErrors = new Map<string, string>();

  ngOnInit() {
    const t = this.template();
    if (t) { 
      this.name = t.name;
      this.description = t.description || '';
      this.color = t.color || '#FFD8A9';
      
      // Convertir los campos a ExtendedCustomField
      this.fields = t.fields.map(f => {
        const extended: ExtendedCustomField = { ...f };
        // Si es tipo options y tiene defaultValue, convertirlo a string
        if (f.type === 'options' && Array.isArray(f.defaultValue)) {
          extended.options = f.defaultValue.join(', ');
        }
        return extended;
      });
      
      // Guardar valores originales
      this.originalName = t.name;
      this.originalDescription = t.description || '';
      this.originalColor = t.color || '#FFD8A9';
      this.originalFields = JSON.parse(JSON.stringify(this.fields));
    }
  }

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

  openDeleteFieldConfirm(index: number, fieldName: string): void {
    this.fieldToDeleteIndex.set(index);
    this.fieldToDeleteName.set(fieldName);
    this.showDeleteFieldConfirm.set(true);
  }

  closeDeleteFieldConfirm(): void {
    this.showDeleteFieldConfirm.set(false);
    this.fieldToDeleteIndex.set(-1);
    this.fieldToDeleteName.set('');
  }

  confirmDeleteField(): void {
    const index = this.fieldToDeleteIndex();
    if (index >= 0) {
      this.fields.splice(index, 1);
    }
    this.closeDeleteFieldConfirm();
  }

  removeField(index: number): void { 
    this.fields.splice(index, 1); 
  }

  hasChanges(): boolean {
    if (this.name.trim() !== this.originalName) return true;
    if (this.description.trim() !== this.originalDescription) return true;
    if (this.color !== this.originalColor) return true;
    
    // Comparar campos
    if (this.fields.length !== this.originalFields.length) return true;
    
    for (let i = 0; i < this.fields.length; i++) {
      const current = this.fields[i];
      const original = this.originalFields[i];
      
      if (current.name !== original.name) return true;
      if (current.type !== original.type) return true;
      if (current.required !== original.required) return true;
      if (current.options !== original.options) return true;
    }
    
    return false;
  }

  hasFieldChanges(): boolean {
    // Comparar campos
    if (this.fields.length !== this.originalFields.length) return true;
    
    for (let i = 0; i < this.fields.length; i++) {
      const current = this.fields[i];
      const original = this.originalFields[i];
      
      if (current.name !== original.name) return true;
      if (current.type !== original.type) return true;
      if (current.required !== original.required) return true;
      if (current.options !== original.options) return true;
    }
    
    return false;
  }

  isFormValid(): boolean {
    // Validar nombre de plantilla
    if (this.nameError || !this.name.trim()) return false;
    
    // Validar que no haya errores de campos
    if (this.fieldErrors.size > 0) return false;
    
    // Todos los campos deben tener nombre
    for (const field of this.fields) {
      if (!field.name.trim()) return false;
      
      // Los campos tipo "options" deben tener opciones definidas
      if (field.type === 'options' && (!field.options || !field.options.trim())) {
        return false;
      }
    }
    
    return true;
  }

  onSubmit() {
    if (!this.isFormValid() || !this.hasChanges()) return;
    
    const hasFieldsChanged = this.hasFieldChanges();
    
    // Si solo cambiaron nombre, descripción o color (sin cambios en campos)
    if (!hasFieldsChanged) {
      this.updateMetadata.emit({
        name: this.name.trim(),
        description: this.description.trim(),
        color: this.color
      });
      return;
    }
    
    // Si hay cambios en los campos, procesar y emitir para abrir modal de selección
    const processedFields: CustomField[] = this.fields.map(f => {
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
    });
    
    this.submit.emit({ 
      name: this.name.trim(), 
      description: this.description.trim(), 
      color: this.color,
      fields: processedFields
    });
  }

  // Métodos de validación
  validateTemplateName(): void {
    const name = this.name.trim();
    const regex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.,;:¿?¡!\-]+$/;
    
    if (!name) {
      this.nameError = 'El nombre es requerido';
    } else if (name.length < 3) {
      this.nameError = 'Mínimo 3 caracteres';
    } else if (name.length > 30) {
      this.nameError = 'Máximo 30 caracteres';
    } else if (!regex.test(name)) {
      this.nameError = 'Solo letras, números y signos básicos';
    } else {
      this.nameError = '';
    }
  }

  validateFieldName(index: number): void {
    const fieldName = this.fields[index]?.name.trim() || '';
    const key = 'field-name-' + index;
    const regex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.,;:¿?¡!\-]+$/;
    
    if (!fieldName) {
      this.fieldErrors.set(key, 'El nombre es requerido');
    } else if (fieldName.length < 3) {
      this.fieldErrors.set(key, 'Mínimo 3 caracteres');
    } else if (fieldName.length > 30) {
      this.fieldErrors.set(key, 'Máximo 30 caracteres');
    } else if (!regex.test(fieldName)) {
      this.fieldErrors.set(key, 'Solo letras, números y signos básicos');
    } else {
      this.fieldErrors.delete(key);
    }
  }

  validateFieldOptions(index: number): void {
    const field = this.fields[index];
    const key = 'field-options-' + index;
    
    if (field.type !== 'options') {
      this.fieldErrors.delete(key);
      return;
    }
    
    const options = (field.options || '').trim();
    const regex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.,;:¿?¡!\-]+$/;
    
    if (!options) {
      this.fieldErrors.set(key, 'Las opciones son requeridas');
      return;
    }
    
    const optionsList = options.split(',').map(o => o.trim()).filter(o => o);
    
    if (optionsList.length < 2) {
      this.fieldErrors.set(key, 'Mínimo 2 opciones');
    } else if (optionsList.length > 15) {
      this.fieldErrors.set(key, 'Máximo 15 opciones');
    } else if (optionsList.some(opt => !regex.test(opt))) {
      this.fieldErrors.set(key, 'Solo letras, números y signos básicos en opciones');
    } else {
      // Verificar duplicados
      const uniqueOptions = new Set(optionsList.map(o => o.toLowerCase()));
      if (uniqueOptions.size !== optionsList.length) {
        this.fieldErrors.set(key, 'No puede haber opciones duplicadas');
      } else {
        this.fieldErrors.delete(key);
      }
    }
  }

  hasFieldError(key: string): boolean {
    return this.fieldErrors.has(key);
  }

  getFieldError(key: string): string {
    return this.fieldErrors.get(key) || '';
  }
}
