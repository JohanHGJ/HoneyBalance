import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Template } from '../../../../core/models/template.models';

@Component({
  selector: 'app-view-initial-template-modal',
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
              class="w-12 h-12 rounded-xl bg-[#FFD8A9]/10 border border-[#FFD8A9]/20 flex items-center justify-center"
            >
              <svg
                class="w-6 h-6 text-[#FFD8A9]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                ></path>
              </svg>
            </div>
            <div>
              <h2
                class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
              >
                {{ template()?.title }}
              </h2>
              <p class="text-sm text-[#F9F9F9]/60">{{ template()?.category }}</p>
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
          @if (template()?.description) {
            <div class="mb-6">
              <h3 class="text-sm font-medium text-[#FFD8A9]/90 mb-2">Descripción</h3>
              <p class="text-[#F9F9F9] text-base leading-relaxed">{{ template()?.description }}</p>
            </div>
          }

          @if (template()?.fields && template()!.fields!.length > 0) {
            <div class="mb-6">
              <h3 class="text-sm font-medium text-[#FFD8A9]/90 mb-3">Campos de la plantilla</h3>
              <div class="space-y-3">
                @for (field of template()?.fields; track field.id) {
                  <div class="bg-[#252525] rounded-xl p-4 border border-white/5">
                    <div class="flex items-start justify-between">
                      <div class="flex-1">
                        <div class="flex items-center gap-2 mb-1">
                          <h4 class="text-white font-medium">{{ field.name }}</h4>
                          @if (field.required) {
                            <span
                              class="px-2 py-0.5 text-xs rounded-full bg-[#EBA94E]/20 text-[#EBA94E] border border-[#EBA94E]/30"
                            >
                              Requerido
                            </span>
                          }
                        </div>
                        <p class="text-sm text-gray-400 capitalize">
                          Tipo: {{ getFieldTypeLabel(field.type) }}
                        </p>
                      </div>
                      <div
                        class="w-8 h-8 rounded-lg bg-[#FFD8A9]/10 border border-[#FFD8A9]/20 flex items-center justify-center flex-shrink-0"
                      >
                        <svg
                          class="w-4 h-4 text-[#FFD8A9]"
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
            </div>
          }

          <div class="bg-[#FFD8A9]/5 border border-[#FFD8A9]/20 rounded-xl p-4">
            <div class="flex items-start gap-3">
              <svg
                class="w-5 h-5 text-[#FFD8A9] flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
              <p class="text-sm text-gray-300 leading-relaxed">
                Esta es una plantilla inicial de HoneyBalance. Puedes usarla directamente o crear
                una plantilla personalizada basada en esta estructura.
              </p>
            </div>
          </div>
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
        width: 6px;
      }

      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }

      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #1a1a1a;
        border-radius: 3px;
      }

      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #2a2a2a;
      }
    `,
  ],
})
export class ViewInitialTemplateModalComponent {
  template = input<Template | null>(null);
  close = output<void>();
  closing = signal(false);

  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.close.emit(), 400);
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
}
