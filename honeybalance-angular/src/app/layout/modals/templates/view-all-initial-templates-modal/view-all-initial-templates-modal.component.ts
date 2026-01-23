import { Component, output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { TemplatesStoreService } from '../../../../core/services/templates-store.service';
import { Template } from '../../../../core/models/template.models';

@Component({
  selector: 'app-view-all-initial-templates-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatSelectModule],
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
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      (click)="closeModal()"
    >
      <div
        [@fadeScale]="closing() ? 'out' : 'in'"
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-6xl shadow-2xl max-h-[88vh] overflow-hidden flex flex-col border border-[#FFD8A9]/20"
        (click)="$event.stopPropagation()"
      >
        <!-- Decorative glow effects (sutiles) -->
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
              class="w-10 h-10 rounded-xl bg-[#FFD8A9]/20 border border-[#FFD8A9]/30 flex items-center justify-center"
            >
              <svg
                class="w-5 h-5 text-[#FFD8A9]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                ></path>
              </svg>
            </div>
            <div>
              <h2
                class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
              >
                Plantillas Iniciales
              </h2>
              <p class="text-[#F9F9F9]/60 text-sm">
                {{ templates().length }} plantillas disponibles
              </p>
            </div>
          </div>
          <button
            class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
            (click)="closeModal()"
          >
            x
          </button>
        </div>

        <!-- Search Bar - Campo de búsqueda más prominente -->
        <div class="relative px-6 pb-4">
          <div class="flex items-center gap-3">
            <div class="flex-1 relative">
              <svg
                class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#FFD8A9]/50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                ></path>
              </svg>
              <input
                type="text"
                placeholder="Buscar plantillas..."
                [(ngModel)]="searchTerm"
                class="w-full pl-12 pr-4 py-3 rounded-xl bg-[#252525] border border-[#FFD8A9]/10 text-white placeholder-gray-500 focus:outline-none focus:border-[#FFD8A9]/40 focus:ring-2 focus:ring-[#FFD8A9]/10 transition-all duration-200 text-sm"
              />
            </div>
            <mat-select
              [(ngModel)]="selectedCategory"
              placeholder="Todas"
              [panelClass]="'hb-select-panel'"
              class="hb-select-trigger shrink-0"
              style="width: 140px;"
              disableRipple
            >
              <mat-option value="">Todas</mat-option>
              @for (cat of categories; track cat) {
                <mat-option [value]="cat">{{ cat }}</mat-option>
              }
            </mat-select>
          </div>
        </div>

        <!-- Content - Grid de plantillas -->
        <div class="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (template of filteredTemplates(); track template.id) {
              <div
                class="bg-gradient-to-br from-[#252525] to-[#1f1f1f] rounded-2xl p-4 relative border border-white/5 group transition-all duration-200 cursor-pointer hover:border-[#FFD8A9]/20"
              >
                <!-- Header de la tarjeta -->
                <div class="flex items-start gap-3 mb-2">
                  <div
                    class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#FFD8A9]/20 border border-[#FFD8A9]/30"
                  >
                    @switch (template.icon) {
                      @case ('Heart') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                          ></path>
                        </svg>
                      }
                      @case ('Tv') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          ></path>
                        </svg>
                      }
                      @case ('TrendingDown') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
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
                      @case ('TrendingUp') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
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
                      }
                      @case ('DollarSign') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          ></path>
                        </svg>
                      }
                      @case ('Calendar') {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          ></path>
                        </svg>
                      }
                      @default {
                        <svg
                          class="w-5 h-5 text-[#FFD8A9]"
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
                      }
                    }
                  </div>

                  <!-- Nombre y categoría -->
                  <div class="flex-1 min-w-0">
                    <h4 class="text-white text-sm font-semibold truncate mb-1">
                      {{ template.title }}
                    </h4>
                    <span
                      class="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-[#FFD8A9]/10 text-[#FFD8A9]/80 border border-[#FFD8A9]/15"
                    >
                      {{ template.category }}
                    </span>
                  </div>
                </div>

                <!-- Descripción -->
                @if (template.description) {
                  <p class="text-gray-400 text-xs line-clamp-2 mb-3">{{ template.description }}</p>
                }

                <!-- Footer con info y botones -->
                <div class="flex items-center justify-between pt-3 border-t border-white/10">
                  <div class="flex items-center gap-1.5 text-gray-500 text-xs">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      ></path>
                    </svg>
                    {{ template.fields?.length || 0 }} campos
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      (click)="viewTemplate(template); $event.stopPropagation()"
                      class="w-8 h-8 rounded-xl bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white transition-all duration-200 flex items-center justify-center"
                      title="Ver detalles"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                    </button>
                    <button
                      (click)="useTemplate(template); $event.stopPropagation()"
                      class="w-8 h-8 rounded-xl bg-[#FFD8A9]/15 text-[#FFD8A9] border border-[#FFD8A9]/30 hover:bg-[#FFD8A9]/25 transition-all duration-200 flex items-center justify-center"
                      title="Usar plantilla"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 4v16m8-8H4"
                        ></path>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>

          <!-- Empty state -->
          @if (filteredTemplates().length === 0) {
            <div class="text-center py-12">
              <div
                class="w-16 h-16 rounded-xl mx-auto mb-4 bg-[#252525] border border-white/10 flex items-center justify-center"
              >
                <svg
                  class="w-8 h-8 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  ></path>
                </svg>
              </div>
              <p class="text-gray-500">No se encontraron plantillas</p>
            </div>
          }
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
        background: rgba(255, 255, 255, 0.15);
      }
      .line-clamp-2 {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    `,
  ],
})
export class ViewAllInitialTemplatesModalComponent {
  private store = inject(TemplatesStoreService);

  close = output<void>();
  viewDetails = output<Template>();
  useInitial = output<Template>();
  closing = signal(false);

  templates = this.store.initialTemplates;
  searchTerm = '';
  selectedCategory = '';

  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.close.emit(), 400);
  }

  get categories(): string[] {
    const cats = new Set<string>();
    this.templates().forEach((t) => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }

  filteredTemplates() {
    let filtered = this.templates();

    // Filter by search term
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(term) ||
          t.description?.toLowerCase().includes(term) ||
          t.category?.toLowerCase().includes(term),
      );
    }

    // Filter by category
    if (this.selectedCategory) {
      filtered = filtered.filter((t) => t.category === this.selectedCategory);
    }

    return filtered;
  }

  viewTemplate(template: Template): void {
    this.viewDetails.emit(template);
  }

  useTemplate(template: Template): void {
    this.useInitial.emit(template);
    this.close.emit();
  }
}
