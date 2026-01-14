import { Component, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TemplatesStoreService } from '../../../../core/services/templates-store.service';
import { Template } from '../../../../core/models/template.models';

@Component({
  selector: 'app-view-all-initial-templates-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl border border-[#FFD8A9]/20 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden animate-scaleIn" (click)="$event.stopPropagation()">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6 pb-4">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-xl bg-[#FFD8A9]/10 border border-[#FFD8A9]/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-[#FFD8A9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
            </svg>
          </div>
          <div>
            <h2 class="text-lg font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">Todas las Plantillas Iniciales</h2>
            <p class="text-sm text-[#F9F9F9]/60">{{ templates().length }} plantillas disponibles</p>
          </div>
        </div>
        <button 
          class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
          (click)="close.emit()">
          ×
        </button>
      </div>

      <!-- Search and filters -->
      <div class="relative px-6 pb-4">
        <div class="flex items-center gap-4">
          <!-- Search bar -->
          <div class="flex-1 relative">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#F9F9F9]/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <input
              type="text"
              placeholder="Buscar plantillas..."
              [(ngModel)]="searchTerm"
              class="w-full bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 rounded-xl pl-10 pr-4 py-2.5 outline-none transition-all duration-200"
            />
          </div>

          <!-- Category filter -->
          <select
            [(ngModel)]="selectedCategory"
            class="bg-[#0F0F0F]/50 text-[#F9F9F9] border border-[#FFD8A9]/20 focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 rounded-xl px-4 py-2.5 outline-none transition-all duration-200 cursor-pointer">
            <option value="">Todas las categorías</option>
            @for (cat of categories; track cat) {
              <option [value]="cat">{{ cat }}</option>
            }
          </select>
        </div>
      </div>

      <!-- Content - Grid de plantillas -->
      <div class="relative px-6 pb-6 overflow-y-auto max-h-[calc(90vh-220px)] custom-scrollbar">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (template of filteredTemplates(); track template.id) {
            <div class="bg-gradient-to-br from-[#252525] to-[#1f1f1f] rounded-2xl p-6 relative border border-white/5 group transition-all duration-200">
              
              <!-- Badge de categoría (top-right) -->
              <div class="absolute top-3 right-3">
                <span class="px-3 py-1 rounded-lg text-xs font-medium bg-[#FFD8A9]/15 text-[#FFD8A9]/90 border border-[#FFD8A9]/25">
                  {{ template.category }}
                </span>
              </div>

              <!-- Header de la tarjeta -->
              <div class="flex items-start gap-3 mb-3 mt-6">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#FFD8A9]/20 border border-[#FFD8A9]/30 transition-all duration-200 group-hover:scale-110 group-hover:shadow-lg"
                     style="box-shadow: 0 0 20px rgba(255, 216, 169, 0.15)">
                  @switch (template.icon) {
                    @case ('Heart') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                      </svg>
                    }
                    @case ('Tv') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                      </svg>
                    }
                    @case ('TrendingDown') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"></path>
                      </svg>
                    }
                    @case ('TrendingUp') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                      </svg>
                    }
                    @case ('DollarSign') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                      </svg>
                    }
                    @case ('Calendar') {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                      </svg>
                    }
                    @default {
                      <svg class="w-5 h-5 text-[#FFD8A9] transition-transform duration-200 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                      </svg>
                    }
                  }
                </div>
                
                <!-- Nombre -->
                <div class="flex-1 min-w-0 mt-0.5">
                  <h3 class="text-white font-semibold text-sm mb-1 truncate">{{ template.title }}</h3>
                </div>
              </div>

              <!-- Descripción -->
              @if (template.description) {
                <div class="space-y-1.5 mb-4 mt-3">
                  <p class="text-gray-400 text-xs line-clamp-2">{{ template.description }}</p>
                </div>
              }

              <!-- Footer con info y botones -->
              <div class="flex items-center justify-between pt-3 border-t border-white/10">
                <div class="flex items-center gap-1.5 text-gray-500 text-xs">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                  </svg>
                  {{ template.fields?.length || 0 }} campos
                </div>
                <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <button 
                    (click)="viewTemplate(template)"
                    class="w-8 h-8 rounded-xl bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center shadow-lg">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                    </svg>
                  </button>
                  <button 
                    (click)="useTemplate(template)"
                    class="w-8 h-8 rounded-xl bg-[#FFD8A9]/15 text-[#FFD8A9] border border-[#FFD8A9]/30 hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center shadow-lg">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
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
            <div class="w-16 h-16 rounded-2xl mx-auto mb-4 bg-white/[0.03] border border-white/[0.05] flex items-center justify-center">
              <svg class="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
            <p class="text-gray-400">No se encontraron plantillas</p>
          </div>
        }
      </div>
    </div>
  </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar {
      width: 8px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: rgba(255, 216, 169, 0.05);
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(255, 216, 169, 0.2);
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 216, 169, 0.3);
    }
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes scaleIn {
      from { 
        opacity: 0;
        transform: scale(0.95);
      }
      to { 
        opacity: 1;
        transform: scale(1);
      }
    }
    .animate-fadeIn {
      animation: fadeIn 0.2s ease-out;
    }
    .animate-scaleIn {
      animation: scaleIn 0.2s ease-out;
    }
  `]
})
export class ViewAllInitialTemplatesModalComponent {
  private store = inject(TemplatesStoreService);
  
  close = output<void>();
  viewDetails = output<Template>();
  useInitial = output<Template>();
  
  templates = this.store.initialTemplates;
  searchTerm = '';
  selectedCategory = '';

  get categories(): string[] {
    const cats = new Set<string>();
    this.templates().forEach(t => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }

  filteredTemplates() {
    let filtered = this.templates();

    // Filter by search term
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(t => 
        t.title.toLowerCase().includes(term) ||
        t.description?.toLowerCase().includes(term) ||
        t.category?.toLowerCase().includes(term)
      );
    }

    // Filter by category
    if (this.selectedCategory) {
      filtered = filtered.filter(t => t.category === this.selectedCategory);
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
