import { Component, output } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomField, CustomTemplate, TEMPLATE_CATEGORIES } from '../../../../core/models/template.models';

interface ExtendedCustomField extends CustomField {
  options?: string;
}

@Component({
  selector: 'app-create-custom-template-modal',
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
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" (click)="closeModal()">
    <div [@fadeScale]="closing ? 'out' : 'in'" class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl w-full max-w-xl" (click)="$event.stopPropagation()">
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>

      <!-- Header -->
      <div class="relative flex items-center justify-between p-6">
        <h2 class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Crear Plantilla</h2>
        <button class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center" (click)="closeModal()">x</button>
      </div>

      <!-- Content -->
      <div class="relative p-6 space-y-5 max-h-[70vh] overflow-y-auto">

        <!-- Nombre -->
        <div>
          <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">
            Nombre de la plantilla <span class="text-[#EBA94E]">*</span>
          </label>
          <input
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
            placeholder="Ej: Formulario de gastos de viaje"
            [(ngModel)]="name"
            (ngModelChange)="validateTemplateName()"
            (blur)="validateTemplateName()"
          />
          @if (nameError) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>{{ nameError }}
            </p>
          }
        </div>

        <!-- Descripción (obligatoria) -->
        <div>
          <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">
            Descripción <span class="text-[#EBA94E]">*</span>
          </label>
          <textarea
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm resize-none"
            placeholder="Describe para qué usarás esta plantilla"
            rows="2"
            [(ngModel)]="description"
            (ngModelChange)="validateDescription()"
            (blur)="validateDescription()"
          ></textarea>
          @if (descriptionError) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>{{ descriptionError }}
            </p>
          }
        </div>

        <!-- Categoría (nuevo, obligatorio) -->
        <div>
          <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">
            Categoría <span class="text-[#EBA94E]">*</span>
          </label>
          <select
            class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
            [(ngModel)]="selectedCategory"
          >
            <option value="" disabled class="bg-[#1C1C1C]">Selecciona una categoría</option>
            @for (cat of templateCategories; track cat) {
              <option [value]="cat" class="bg-[#1C1C1C]">{{ cat }}</option>
            }
          </select>
          @if (categoryError) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>{{ categoryError }}
            </p>
          }
        </div>

        <!-- Icono de la plantilla (nuevo, obligatorio) -->
        <div>
          <label class="block text-sm font-medium mb-3 text-[#FFD8A9]/90">
            Icono de la plantilla <span class="text-[#EBA94E]">*</span>
          </label>
          <div class="grid grid-cols-6 gap-2 max-h-48 overflow-y-auto p-2 rounded-xl bg-[#0F0F0F]/30 border border-[#FFD8A9]/10">
            @for (icon of availableIcons; track icon.name) {
              <button
                type="button"
                class="flex items-center justify-center p-3 rounded-lg border transition-all hover:scale-105"
                [class.border-white\/10]="selectedIcon !== icon.name"
                [class.bg-white\/\[0\.02\]]="selectedIcon !== icon.name"
                [class.border-\[#FFD8A9\]\/40]="selectedIcon === icon.name"
                [class.bg-\[#FFD8A9\]\/10]="selectedIcon === icon.name"
                (click)="selectedIcon = icon.name"
                [title]="icon.name"
              >
                <svg class="w-5 h-5"
                     [class.text-gray-400]="selectedIcon !== icon.name"
                     [class.text-\[#FFD8A9\]]="selectedIcon === icon.name"
                     fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path [attr.d]="icon.path" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                </svg>
              </button>
            }
          </div>
          @if (iconError) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>{{ iconError }}
            </p>
          }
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
                [class.ring-white\/30]="selectedColor === color"
                (click)="selectedColor = color"
              ></button>
            }
            <input type="color" [(ngModel)]="selectedColor" name="colorPicker" class="hidden" #colorPicker />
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
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      [(ngModel)]="field.name"
                      (ngModelChange)="validateFieldName(field, i)"
                      (blur)="validateFieldName(field, i)"
                      [disabled]="isDefault(field)"
                      placeholder="Nombre"
                    />
                    @if (hasFieldError('field-name-' + i)) {
                      <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                        <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                        {{ getFieldError('field-name-' + i) }}
                      </p>
                    }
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

                @if (field.type === 'options') {
                  <div class="mb-3">
                    <label class="block text-xs text-[#F9F9F9]/60 mb-1.5">Opciones (separadas por coma)</label>
                    <input
                      class="w-full px-3 py-2 rounded-lg bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 text-[#F9F9F9] text-sm placeholder-[#F9F9F9]/30 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      [(ngModel)]="field.options"
                      (ngModelChange)="validateFieldOptions(field, i)"
                      (blur)="validateFieldOptions(field, i)"
                      [disabled]="isDefault(field)"
                      placeholder="Ej: Mañana, Tarde, Noche"
                    />
                    @if (hasFieldError('field-options-' + i)) {
                      <p class="text-[#EBA94E] text-xs mt-1 flex items-center gap-1">
                        <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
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
                      [disabled]="isDefault(field)"
                    />
                    <span [class.text-\[#F9F9F9\]\/30]="isDefault(field)">
                      Campo obligatorio
                      @if (isDefault(field)) { <span class="text-xs">(predeterminado)</span> }
                    </span>
                  </label>
                  @if (!isDefault(field)) {
                    <button type="button" class="text-[#EF4444] text-sm hover:text-[#DC2626] transition-colors" (click)="removeField(i)">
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
          (click)="closeModal()"
        >Cancelar</button>
        <button
          class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300"
          [disabled]="!isFormValid()"
          (click)="onCreate()"
        >Crear Plantilla</button>
      </div>
    </div>
  </div>
  `,
})
export class CreateCustomTemplateModalComponent {
  close = output<void>();
  create = output<Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'>>();

  closing = false;
  name = '';
  description = '';
  selectedCategory = '';
  selectedIcon = '';
  selectedColor = '#FFD8A9';
  colors = ['#FFD8A9', '#FF9B9B', '#A8E6CF', '#87CEEB', '#DDA0DD', '#FFB347'];
  templateCategories = TEMPLATE_CATEGORIES;

  // Solo "Nombre" queda como campo por defecto
  fields: ExtendedCustomField[] = [
    { id: 'default-name', name: 'Nombre', type: 'text', required: true },
  ];

  nameError = '';
  descriptionError = '';
  categoryError = '';
  iconError = '';
  fieldErrors: Map<string, string> = new Map();

  private textRegex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.,;:¿?¡!\-]+$/;

  availableIcons = [
    { name: 'Star', path: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z' },
    { name: 'Heart', path: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
    { name: 'Music', path: 'M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3' },
    { name: 'Camera', path: 'M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM15 13a3 3 0 11-6 0 3 3 0 016 0z' },
    { name: 'Book', path: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
    { name: 'Briefcase', path: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
    { name: 'Globe', path: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { name: 'Sun', path: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z' },
    { name: 'Moon', path: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z' },
    { name: 'Lightning', path: 'M13 10V3L4 14h7v7l9-11h-7z' },
    { name: 'Fire', path: 'M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z' },
    { name: 'Puzzle', path: 'M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z' },
    { name: 'Trophy', path: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z' },
    { name: 'Palette', path: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01' },
    { name: 'Bell', path: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { name: 'Flag', path: 'M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9' },
    { name: 'Pin', path: 'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z' },
    { name: 'Shield', path: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
    { name: 'Chip', path: 'M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z' },
    { name: 'Beaker', path: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z' },
    { name: 'Rocket', path: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { name: 'Cube', path: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
    { name: 'Leaf', path: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' },
    { name: 'Home', path: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { name: 'Car', path: 'M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0' },
    { name: 'Dollar', path: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { name: 'Chart', path: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { name: 'User', path: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { name: 'Shopping', path: 'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z' },
    { name: 'Airplane', path: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8' },
  ];

  isDefault(field: ExtendedCustomField): boolean {
    return field.id === 'default-name';
  }

  addField(): void {
    this.fields.push({ id: crypto.randomUUID(), name: '', type: 'text', required: false });
  }

  removeField(index: number): void {
    this.fields.splice(index, 1);
    this.fieldErrors.delete(`field-${index}`);
  }

  getIconPath(iconName: string): string {
    return this.availableIcons.find((i) => i.name === iconName)?.path || '';
  }

  validateTemplateName(): void {
    const t = this.name.trim();
    if (!t) { this.nameError = 'El nombre es requerido'; }
    else if (t.length < 3) { this.nameError = 'Mínimo 3 caracteres'; }
    else if (t.length > 30) { this.nameError = 'Máximo 30 caracteres'; }
    else if (!this.textRegex.test(t)) { this.nameError = 'Caracteres no permitidos'; }
    else { this.nameError = ''; }
  }

  validateDescription(): void {
    const t = this.description.trim();
    if (!t) { this.descriptionError = 'La descripción es requerida'; }
    else if (t.length < 5) { this.descriptionError = 'Mínimo 5 caracteres'; }
    else { this.descriptionError = ''; }
  }

  validateFieldName(field: ExtendedCustomField, index: number): void {
    const t = field.name.trim();
    const key = `field-name-${index}`;
    if (!t) { this.fieldErrors.set(key, 'El nombre del campo es requerido'); }
    else if (t.length < 3) { this.fieldErrors.set(key, 'Mínimo 3 caracteres'); }
    else if (t.length > 30) { this.fieldErrors.set(key, 'Máximo 30 caracteres'); }
    else if (!this.textRegex.test(t)) { this.fieldErrors.set(key, 'Caracteres no permitidos'); }
    else { this.fieldErrors.delete(key); }
  }

  validateFieldOptions(field: ExtendedCustomField, index: number): void {
    const key = `field-options-${index}`;
    if (!field.options?.trim()) { this.fieldErrors.set(key, 'Ingresa al menos 2 opciones'); return; }
    const opts = field.options.split(',').map((o) => o.trim()).filter((o) => o);
    if (opts.length < 2) { this.fieldErrors.set(key, 'Mínimo 2 opciones'); }
    else if (opts.length > 15) { this.fieldErrors.set(key, 'Máximo 15 opciones'); }
    else if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) { this.fieldErrors.set(key, 'No puedes tener opciones duplicadas'); }
    else { this.fieldErrors.delete(key); }
  }

  getFieldError(key: string): string { return this.fieldErrors.get(key) || ''; }
  hasFieldError(key: string): boolean { return this.fieldErrors.has(key); }

  isFormValid(): boolean {
    this.validateTemplateName();
    this.validateDescription();
    if (this.nameError || this.descriptionError) return false;
    if (!this.selectedCategory) return false;
    if (!this.selectedIcon) return false;
    if (!this.selectedColor) return false;

    this.fields.forEach((field, index) => {
      if (!this.isDefault(field)) {
        this.validateFieldName(field, index);
        if (field.type === 'options') this.validateFieldOptions(field, index);
      }
    });
    if (this.fieldErrors.size > 0) return false;

    return true;
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.close.emit(), 400);
  }

  onCreate(): void {
    if (!this.isFormValid()) return;
    const payload: Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'> = {
      name: this.name.trim(),
      description: this.description.trim(),
      category: this.selectedCategory,
      icon: this.selectedIcon,
      color: this.selectedColor,
      fields: this.fields
        .filter((f) => f.name.trim())
        .map((f) => {
          const base: CustomField = { id: f.id, name: f.name.trim(), type: f.type, required: f.required };
          if (f.type === 'options' && f.options) {
            base.defaultValue = f.options.split(',').map((o) => o.trim()).filter((o) => o);
          }
          return base;
        }),
    };
    this.create.emit(payload);
  }
}
