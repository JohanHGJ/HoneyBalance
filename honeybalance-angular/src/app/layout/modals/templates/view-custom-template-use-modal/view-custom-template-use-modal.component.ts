import { Component, input, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';

@Component({
  selector: 'app-view-custom-template-use-modal',
  standalone: true,
  imports: [CommonModule],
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
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      (click)="closeModal()"
    >
      <div
        [@fadeScale]="closing() ? 'out' : 'in'"
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl border border-[#FFD8A9]/20 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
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
        <div class="relative flex items-center justify-between p-6">
          <div class="flex items-center gap-3">
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center"
              [style.backgroundColor]="(template()?.color || '#FFD8A9') + '20'"
              [style.borderWidth]="'1px'"
              [style.borderStyle]="'solid'"
              [style.borderColor]="(template()?.color || '#FFD8A9') + '30'"
            >
              <svg
                class="w-6 h-6"
                [style.color]="template()?.color || '#FFD8A9'"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                ></path>
              </svg>
            </div>
            <div>
              <h2
                class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
              >
                {{ use()?.data?.['Nombre'] || 'Uso de plantilla' }}
              </h2>
              <p class="text-sm text-[#F9F9F9]/60">{{ template()?.name }}</p>
            </div>
          </div>
          <button
            class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
            (click)="closeModal()"
          >
            x
          </button>
        </div>

        <!-- Content -->
        <div class="relative p-6 overflow-y-auto max-h-[calc(90vh-200px)] custom-scrollbar">
          @if (use()) {
            <div class="space-y-3">
              @for (field of getUseFields(); track field.id) {
                <div class="bg-[#252525] rounded-xl p-4 border border-white/5">
                  <div class="flex items-start justify-between">
                    <div class="flex-1">
                      <div class="flex items-center gap-2 mb-3">
                        <h4 class="text-white font-medium">{{ field.name }}</h4>
                      </div>

                      <div class="text-white text-base">
                        @if (field.type === 'boolean') {
                          <span
                            class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg"
                            [class.bg-green-500/20]="use()!.data[field.name]"
                            [class.text-green-400]="use()!.data[field.name]"
                            [class.bg-gray-500/20]="!use()!.data[field.name]"
                            [class.text-gray-400]="!use()!.data[field.name]"
                          >
                            @if (use()!.data[field.name]) {
                              <svg
                                class="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M5 13l4 4L19 7"
                                ></path>
                              </svg>
                            } @else {
                              <svg
                                class="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M6 18L18 6M6 6l12 12"
                                ></path>
                              </svg>
                            }
                            {{ use()!.data[field.name] ? 'Sí' : 'No' }}
                          </span>
                        } @else if (
                          field.name === 'Tipo' &&
                          (use()!.data[field.name] === 'Ingreso' ||
                            use()!.data[field.name] === 'Gasto')
                        ) {
                          <span
                            class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg"
                            [class.bg-green-500/20]="use()!.data[field.name] === 'Ingreso'"
                            [class.text-green-400]="use()!.data[field.name] === 'Ingreso'"
                            [class.bg-red-500/20]="use()!.data[field.name] === 'Gasto'"
                            [class.text-red-400]="use()!.data[field.name] === 'Gasto'"
                          >
                            @if (use()!.data[field.name] === 'Ingreso') {
                              <svg
                                class="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M5 10l7-7m0 0l7 7m-7-7v18"
                                ></path>
                              </svg>
                            } @else {
                              <svg
                                class="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                                ></path>
                              </svg>
                            }
                            {{ use()!.data[field.name] }}
                          </span>
                        } @else if (
                          field.type === 'number' && field.name.toLowerCase().includes('monto')
                        ) {
                          <p
                            class="text-2xl font-semibold"
                            [style.color]="template()?.color || '#FFD8A9'"
                          >
                            {{ formatCurrency(use()!.data[field.name]) }}
                          </p>
                        } @else if (field.type === 'date') {
                          <p>{{ formatDate(use()!.data[field.name]) }}</p>
                        } @else {
                          <p>{{ use()!.data[field.name] || '-' }}</p>
                        }
                      </div>
                    </div>
                    <div
                      class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      [style.backgroundColor]="(template()?.color || '#FFD8A9') + '20'"
                      [style.borderWidth]="'1px'"
                      [style.borderStyle]="'solid'"
                      [style.borderColor]="(template()?.color || '#FFD8A9') + '30'"
                    >
                      <svg
                        class="w-4 h-4"
                        [style.color]="template()?.color || '#FFD8A9'"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        @switch (field.type) {
                          @case ('text') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            ></path>
                          }
                          @case ('number') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"
                            ></path>
                          }
                          @case ('date') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                            ></path>
                          }
                          @case ('boolean') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            ></path>
                          }
                          @case ('category') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                            ></path>
                          }
                          @case ('options') {
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M4 6h16M4 12h16M4 18h16"
                            ></path>
                          }
                        }
                      </svg>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="relative flex items-center justify-end gap-3 p-6">
          <button
            type="button"
            class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
            (click)="closeModal()"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .custom-scrollbar::-webkit-scrollbar {
        width: 8px;
      }

      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }

      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 4px;
      }

      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.2);
      }
    `,
  ],
})
export class ViewCustomTemplateUseModalComponent {
  private prefs = inject(UserPreferencesService);

  template = input<CustomTemplate | null>(null);
  use = input<CustomTemplateUse | null>(null);
  close = output<void>();
  closing = signal(false);

  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.close.emit(), 400);
  }

  getUseFields() {
    const currentUse = this.use();
    if (!currentUse) return [];

    // Si el uso tiene campos guardados, usarlos (estructura del momento de creación/última actualización)
    if (currentUse.fields && currentUse.fields.length > 0) {
      return currentUse.fields;
    }

    // Si no tiene campos guardados (usos antiguos), usar los campos actuales de la plantilla
    // y filtrar solo los que el uso tiene en sus datos (retrocompatibilidad)
    const templateFields = this.template()?.fields || [];
    return templateFields.filter((field) => currentUse.data.hasOwnProperty(field.name));
  }

  getFieldTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      text: 'Texto',
      number: 'Número',
      date: 'Fecha',
      boolean: 'Sí/No',
      category: 'Categoría',
      options: 'Opciones',
    };
    return labels[type] || type;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    return this.prefs.formatDateTime(dateString);
  }

  formatCurrency(value: any): string {
    if (value === null || value === undefined || value === '') return '-';
    const num = typeof value === 'number' ? value : parseFloat(value);
    return this.prefs.formatCurrency(num);
  }
}
