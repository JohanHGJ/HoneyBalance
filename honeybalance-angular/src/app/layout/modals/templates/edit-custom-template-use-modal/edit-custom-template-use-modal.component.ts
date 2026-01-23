import { Component, input, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { MatSelectModule } from '@angular/material/select';
import {
  CustomTemplate,
  CustomTemplateUse,
  CustomField,
} from '../../../../core/models/template.models';
import { AddCustomCategoryModalComponent } from '../add-custom-category-modal/add-custom-category-modal.component';
import { NumbersOnlyDirective } from '../../../../shared/directives/numbers-only.directive';
import { UserStorageService } from '../../../../core/services/user-storage.service';

@Component({
  selector: 'app-edit-custom-template-use-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    AddCustomCategoryModalComponent,
    NumbersOnlyDirective,
  ],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [
        animate('400ms ease-in-out', style({ opacity: 0, transform: 'scale(0.92)' })),
      ]),
    ]),
  ],
  template: `
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      (click)="closeModal()"
    >
      <div
        [@fadeScale]="closing ? 'out' : 'in'"
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-xl shadow-2xl max-h-[85vh] border border-[#FFD8A9]/20 flex flex-col"
        (click)="$event.stopPropagation()"
      >
        <!-- Decorative glow effects -->
        <div
          class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
        ></div>

        <!-- Header -->
        <div class="relative flex items-center justify-between p-6 flex-shrink-0">
          <h2
            class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
          >
            Editar: {{ template()?.name || 'Plantilla' }}
          </h2>
          <button
            class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
            (click)="closeModal()"
          >
            x
          </button>
        </div>

        <!-- Content -->
        <form (ngSubmit)="onSubmit()" class="relative px-6 pb-6 space-y-5 overflow-y-auto flex-1">
          @for (field of getUseFields(); track field.id) {
            <div class="w-full overflow-hidden">
              <label class="block text-sm text-[#FFD8A9]/90 mb-2 font-medium">
                {{ field.name }}
                @if (field.required) {
                  <span class="text-[#EBA94E] ml-1">*</span>
                }
              </label>

              <!-- Campo tipo category (selector de categorías con iconos) -->
              @if (field.type === 'category') {
                <div class="grid grid-cols-4 gap-3 w-full">
                  @for (category of categories(); track category.value) {
                    <button
                      type="button"
                      class="relative flex flex-col items-center justify-center gap-2.5 p-4 rounded-xl border transition-all min-w-0 group"
                      [class.border-white/10]="form[field.name] !== category.value"
                      [class.bg-black/40]="form[field.name] !== category.value"
                      [class.border-[#9b87f5]]="form[field.name] === category.value"
                      [class.bg-[#9b87f5]/10]="form[field.name] === category.value"
                      (click)="setValue(field.name, category.value)"
                    >
                      <svg
                        class="w-8 h-8 flex-shrink-0"
                        [class.text-gray-400]="form[field.name] !== category.value"
                        [class.text-[#9b87f5]]="form[field.name] === category.value"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        stroke-width="1.5"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          [attr.d]="category.iconPath"
                        />
                      </svg>
                      <span
                        class="text-xs text-center leading-tight truncate w-full"
                        [class.text-gray-400]="form[field.name] !== category.value"
                        [class.text-[#9b87f5]]="form[field.name] === category.value"
                      >
                        {{ category.label }}
                      </span>

                      @if (isCustomCategory(category.value)) {
                        <button
                          type="button"
                          (click)="deleteCustomCategory(category.value, $event)"
                          class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
                          title="Eliminar categoría"
                        >
                          <svg
                            class="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      }
                    </button>
                  }

                  <!-- Botón para agregar categoría personalizada -->
                  <button
                    type="button"
                    class="flex flex-col items-center justify-center gap-2.5 p-4 rounded-xl border border-dashed border-white/20 transition-all min-w-0 hover:border-[#FFD8A9]/50 hover:bg-[#FFD8A9]/5"
                    (click)="openAddCategoryModal(field.name)"
                  >
                    <svg
                      class="w-8 h-8 flex-shrink-0 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      stroke-width="1.5"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 4v16m8-8H4"
                      ></path>
                    </svg>
                    <span class="text-xs text-center leading-tight truncate w-full text-gray-400"
                      >Agregar</span
                    >
                  </button>
                </div>
              }

              <!-- Campo tipo texto -->
              @else if (field.type === 'text') {
                <input
                  type="text"
                  class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                  [(ngModel)]="form[field.name]"
                  [name]="field.id"
                  [required]="field.required"
                  (ngModelChange)="validateTextField(field.name, form[field.name], field.required)"
                  (blur)="validateTextField(field.name, form[field.name], field.required)"
                  placeholder="Ingresa {{ field.name.toLowerCase() }}"
                />
                @if (hasFieldError(field.name)) {
                  <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                    <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                    {{ getFieldError(field.name) }}
                  </p>
                }
              }

              <!-- Campo tipo número -->
              @else if (field.type === 'number') {
                <div class="hb-number-wrapper">
                  <input
                    type="number"
                    inputmode="numeric"
                    appNumbersOnly
                    step="0.01"
                    min="0"
                    class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                    [(ngModel)]="form[field.name]"
                    [name]="field.id"
                    [required]="field.required"
                    (ngModelChange)="
                      validateNumberField(field.name, form[field.name], field.required)
                    "
                    (blur)="validateNumberField(field.name, form[field.name], field.required)"
                    placeholder="Ingresa {{ field.name.toLowerCase() }}"
                    #numberInput
                  />
                  <div class="hb-number-arrows">
                    <button
                      type="button"
                      (click)="incrementNumber(field.name, numberInput)"
                      tabindex="-1"
                    >
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      (click)="decrementNumber(field.name, numberInput)"
                      tabindex="-1"
                    >
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
                @if (hasFieldError(field.name)) {
                  <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                    <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                    {{ getFieldError(field.name) }}
                  </p>
                }
              }

              <!-- Campo tipo fecha -->
              @else if (field.type === 'date') {
                <input
                  type="date"
                  class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 backdrop-blur-sm transition-all"
                  [(ngModel)]="form[field.name]"
                  [name]="field.id"
                  [required]="field.required"
                  (ngModelChange)="validateDateField(field.name, form[field.name], field.required)"
                  (blur)="validateDateField(field.name, form[field.name], field.required)"
                />
                @if (hasFieldError(field.name)) {
                  <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                    <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                    {{ getFieldError(field.name) }}
                  </p>
                }
              }

              <!-- Campo tipo opciones -->
              @else if (field.type === 'options') {
                @if (field.name === 'Tipo') {
                  <!-- Botones de Ingreso/Gastos -->
                  <div class="grid grid-cols-2 gap-3">
                    @for (option of getOptionsArray(field); track option) {
                      <button
                        type="button"
                        class="flex items-center justify-center gap-2 px-4 py-6 rounded-xl border transition-all"
                        [class.border-white/10]="form[field.name] !== option"
                        [class.bg-white/[0.02]]="form[field.name] !== option"
                        [class.border-[#9b87f5]]="form[field.name] === option"
                        [class.bg-[#9b87f5]/10]="form[field.name] === option"
                        (click)="setValueAndValidate(field.name, option, field.required)"
                      >
                        @if (option === 'Ingreso') {
                          <svg
                            class="w-6 h-6"
                            [class.text-gray-400]="form[field.name] !== option"
                            [class.text-[#9b87f5]]="form[field.name] === option"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                            ></path>
                          </svg>
                        } @else {
                          <svg
                            class="w-6 h-6"
                            [class.text-gray-400]="form[field.name] !== option"
                            [class.text-[#9b87f5]]="form[field.name] === option"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                            ></path>
                          </svg>
                        }
                        <span
                          class="text-base"
                          [class.text-gray-400]="form[field.name] !== option"
                          [class.text-[#9b87f5]]="form[field.name] === option"
                        >
                          {{ option }}
                        </span>
                      </button>
                    }
                  </div>
                } @else {
                  <mat-select
                    class="hb-select-trigger w-full"
                    [panelClass]="'hb-select-panel'"
                    [(ngModel)]="form[field.name]"
                    [name]="field.id"
                    [required]="field.required"
                    (ngModelChange)="
                      validateOptionsField(field.name, form[field.name], field.required)
                    "
                    (blur)="validateOptionsField(field.name, form[field.name], field.required)"
                    placeholder="Selecciona una opción"
                    disableRipple
                  >
                    @for (option of getOptionsArray(field); track option) {
                      <mat-option [value]="option">{{ option }}</mat-option>
                    }
                  </mat-select>
                  @if (hasFieldError(field.name)) {
                    <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                      <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                      {{ getFieldError(field.name) }}
                    </p>
                  }
                }
              }

              <!-- Campo tipo booleano -->
              @else if (field.type === 'boolean') {
                <label class="flex items-center gap-3 p-3 rounded-xl bg-[#252525] cursor-pointer">
                  <input
                    type="checkbox"
                    class="w-5 h-5 rounded border-gray-600 text-[#9b87f5] focus:ring-[#9b87f5] focus:ring-offset-0 bg-[#1a1a1a]"
                    [(ngModel)]="form[field.name]"
                    [name]="field.id"
                  />
                  <span class="text-white">{{ form[field.name] ? 'Sí' : 'No' }}</span>
                </label>
              }
            </div>
          }

          <!-- Footer -->
          <div class="relative flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
              (click)="closeModal()"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
              [disabled]="!isFormValid() || !hasChanges()"
            >
              Actualizar
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal para agregar categoría personalizada -->
    @if (showAddCategory()) {
      <app-add-custom-category-modal
        (close)="closeAddCategoryModal()"
        (submit)="handleNewCategory($event)"
      />
    }
  `,
})
export class EditCustomTemplateUseModalComponent {
  private userStorage = inject(UserStorageService);

  /** Clave para categorías personalizadas (segregada por usuario) */
  private readonly CUSTOM_CATEGORIES_KEY = 'custom_categories';

  template = input<CustomTemplate | null>(null);
  use = input<CustomTemplateUse | null>(null);
  close = output<void>();
  submit = output<Record<string, any>>();

  closing = false;
  form: Record<string, any> = {};
  originalForm: Record<string, any> = {};
  showAddCategory = signal(false);
  currentFieldName = signal<string>('');

  // Errores de validación
  fieldErrors: Map<string, string> = new Map();

  // Regex para validar solo caracteres normales
  private textRegex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.,;:¿?¡!\-]+$/;

  categories = signal([
    {
      value: 'Alimentos',
      label: 'Alimentos',
      iconPath:
        'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z',
    },
    {
      value: 'Vivienda',
      label: 'Vivienda',
      iconPath:
        'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    },
    {
      value: 'Transporte',
      label: 'Transporte',
      iconPath: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
    },
    { value: 'Restaurantes', label: 'Restaurantes', iconPath: 'M12 6v6m0 0v6m0-6h6m-6 0H6' },
    {
      value: 'Salud',
      label: 'Salud',
      iconPath:
        'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
    },
    {
      value: 'Entretenimiento',
      label: 'Entretenimiento',
      iconPath:
        'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
    },
    { value: 'Ropa', label: 'Ropa', iconPath: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' },
    { value: 'Educación', label: 'Educación', iconPath: 'M12 14l9-5-9-5-9 5 9 5z' },
    { value: 'Viajes', label: 'Viajes', iconPath: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8' },
    {
      value: 'Regalos',
      label: 'Regalos',
      iconPath:
        'M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7',
    },
    {
      value: 'Cafetería',
      label: 'Cafetería',
      iconPath:
        'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
    },
    { value: 'Servicios', label: 'Servicios', iconPath: 'M13 10V3L4 14h7v7l9-11h-7z' },
  ]);

  ngOnInit() {
    this.loadCustomCategories();
    const u = this.use();
    if (u) {
      this.form = { ...u.data };
      this.originalForm = { ...u.data };
    }
  }

  loadCustomCategories() {
    const stored = this.userStorage.getItem<any[]>(this.CUSTOM_CATEGORIES_KEY);
    if (stored) {
      try {
        this.categories.update((cats) => [...cats, ...stored]);
      } catch (e) {
        console.error('Error loading custom categories:', e);
      }
    }
  }

  saveCustomCategories() {
    const defaultCount = 12; // Número de categorías predeterminadas
    const customCats = this.categories().slice(defaultCount);
    this.userStorage.setItem(this.CUSTOM_CATEGORIES_KEY, customCats);
  }

  deleteCustomCategory(categoryValue: string, event: Event) {
    event.stopPropagation();
    const defaultCount = 12;
    const currentCategories = this.categories();
    const index = currentCategories.findIndex((cat) => cat.value === categoryValue);

    // Solo permitir eliminar categorías personalizadas (después de las 12 predeterminadas)
    if (index >= defaultCount) {
      this.categories.update((cats) => cats.filter((cat) => cat.value !== categoryValue));
      this.saveCustomCategories();
    }
  }

  isCustomCategory(categoryValue: string): boolean {
    const defaultCount = 12;
    const index = this.categories().findIndex((cat) => cat.value === categoryValue);
    return index >= defaultCount;
  }

  getUseFields() {
    const use = this.use();

    // Si el uso tiene campos guardados, usarlos (estructura del momento de creación/última actualización)
    if (use?.fields && use.fields.length > 0) {
      return use.fields;
    }

    // Si no tiene campos guardados (usos antiguos), usar los campos actuales de la plantilla
    // y filtrar solo los que el uso tiene en sus datos (retrocompatibilidad)
    const templateFields = this.template()?.fields || [];
    const useData = use?.data || {};
    return templateFields.filter((field) => useData.hasOwnProperty(field.name));
  }

  setValue(key: string, value: any) {
    this.form[key] = value;
  }

  setValueAndValidate(key: string, value: any, isRequired: boolean = false) {
    this.form[key] = value;
    this.validateOptionsField(key, value, isRequired);
  }

  validateOptionsField(fieldName: string, fieldValue: any, isRequired: boolean = false): void {
    this.fieldErrors.delete(fieldName);

    // Validar campo obligatorio vacío
    if (isRequired && (!fieldValue || fieldValue === '')) {
      this.fieldErrors.set(fieldName, 'Este campo no puede estar vacío');
      return;
    }
  }

  openAddCategoryModal(fieldName: string) {
    this.currentFieldName.set(fieldName);
    this.showAddCategory.set(true);
  }

  closeAddCategoryModal() {
    this.showAddCategory.set(false);
  }

  handleNewCategory(category: { value: string; label: string; iconPath: string }) {
    this.categories.update((cats) => [...cats, category]);
    this.saveCustomCategories();
    this.setValue(this.currentFieldName(), category.value);
    this.closeAddCategoryModal();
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

  // Validaciones individuales por tipo de campo
  validateTextField(fieldName: string, fieldValue: any, isRequired: boolean = false): void {
    this.fieldErrors.delete(fieldName);

    // Validar campo obligatorio vacío
    if (
      isRequired &&
      (!fieldValue || (typeof fieldValue === 'string' && fieldValue.trim() === ''))
    ) {
      this.fieldErrors.set(fieldName, 'Este campo no puede estar vacío');
      return;
    }

    if (!fieldValue || typeof fieldValue !== 'string') return;

    const trimmed = fieldValue.trim();
    if (trimmed.length < 3) {
      this.fieldErrors.set(fieldName, 'Debe tener al menos 3 caracteres');
      return;
    }
    if (trimmed.length > 30) {
      this.fieldErrors.set(fieldName, 'No puede exceder 30 caracteres');
      return;
    }
    if (!this.textRegex.test(trimmed)) {
      this.fieldErrors.set(fieldName, 'Solo se permiten letras, números y puntuación básica');
      return;
    }
  }

  validateNumberField(fieldName: string, fieldValue: any, isRequired: boolean = false): void {
    this.fieldErrors.delete(fieldName);

    // Validar campo obligatorio vacío
    if (isRequired && (fieldValue === null || fieldValue === undefined || fieldValue === '')) {
      this.fieldErrors.set(fieldName, 'Este campo no puede estar vacío');
      return;
    }

    if (!fieldValue && fieldValue !== 0) return;

    const num = typeof fieldValue === 'string' ? parseFloat(fieldValue) : fieldValue;
    if (isNaN(num)) {
      this.fieldErrors.set(fieldName, 'Debe ser un número válido');
      return;
    }
    if (num < 0) {
      this.fieldErrors.set(fieldName, 'Debe ser un número positivo');
      return;
    }
    if (num > 999999999) {
      this.fieldErrors.set(fieldName, 'El valor es demasiado grande');
      return;
    }
  }

  validateDateField(fieldName: string, fieldValue: any, isRequired: boolean = false): void {
    this.fieldErrors.delete(fieldName);

    // Validar campo obligatorio vacío
    if (isRequired && !fieldValue) {
      this.fieldErrors.set(fieldName, 'Este campo no puede estar vacío');
      return;
    }

    if (!fieldValue) return;

    const dateValue = new Date(fieldValue);
    if (isNaN(dateValue.getTime())) {
      this.fieldErrors.set(fieldName, 'Fecha inválida');
      return;
    }

    const today = new Date();
    const maxFuture = new Date();
    maxFuture.setFullYear(today.getFullYear() + 5);
    const minPast = new Date();
    minPast.setFullYear(today.getFullYear() - 10);

    if (dateValue > maxFuture) {
      this.fieldErrors.set(fieldName, 'La fecha no puede ser mayor a 5 años');
      return;
    }
    if (dateValue < minPast) {
      this.fieldErrors.set(fieldName, 'La fecha no puede ser menor a 10 años');
      return;
    }
  }

  getFieldError(fieldName: string): string {
    return this.fieldErrors.get(fieldName) || '';
  }

  hasFieldError(fieldName: string): boolean {
    return this.fieldErrors.has(fieldName);
  }

  incrementNumber(fieldName: string, inputElement: HTMLInputElement): void {
    const currentValue = parseFloat(this.form[fieldName]) || 0;
    const step = parseFloat(inputElement.step) || 1;
    this.form[fieldName] = (currentValue + step).toFixed(2);
    this.validateNumberField(fieldName, this.form[fieldName], inputElement.required);
  }

  decrementNumber(fieldName: string, inputElement: HTMLInputElement): void {
    const currentValue = parseFloat(this.form[fieldName]) || 0;
    const step = parseFloat(inputElement.step) || 1;
    const min = parseFloat(inputElement.min);
    const newValue = currentValue - step;
    if (!isNaN(min) && newValue < min) {
      this.form[fieldName] = min.toFixed(2);
    } else {
      this.form[fieldName] = newValue.toFixed(2);
    }
    this.validateNumberField(fieldName, this.form[fieldName], inputElement.required);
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

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.close.emit(), 400);
  }
}
