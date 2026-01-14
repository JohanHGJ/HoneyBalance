import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';

@Component({
  selector: 'app-view-all-uses-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
    .animate-scaleIn { animation: scaleIn 0.3s ease-out; }
    .animate-slideUp { animation: slideUp 0.3s ease-out; }
    .card-hover {
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .card-hover:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px -4px rgba(0, 0, 0, 0.3);
    }
    .custom-scrollbar::-webkit-scrollbar {
      width: 8px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      transition: background 0.2s;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 255, 255, 0.15);
    }
    .hover-border:hover {
      border-color: color-mix(in srgb, var(--template-color) 30%, transparent) !important;
    }
    .field-label {
      transition: color 0.2s;
    }
    .group:hover .field-label {
      color: var(--template-color);
    }
    .hover-edit-btn:hover {
      background-color: color-mix(in srgb, var(--template-color) 25%, transparent) !important;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--template-color) 30%, transparent) !important;
    }
  `],
  template: `
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn" (click)="close.emit()">
    <div class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-5xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col border border-[#FFD8A9]/20 animate-scaleIn" 
         (click)="$event.stopPropagation()"
         [style.--template-color]="template()?.color || '#FFD8A9'">
      <!-- Decorative glow effects -->
      <div class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <!-- Header -->
      <div class="relative flex items-center justify-between p-6">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-200 hover:scale-110"
               [style.backgroundColor]="(template()?.color || '#FFD8A9') + '20'"
               [style.borderWidth]="'1px'"
               [style.borderStyle]="'solid'"
               [style.borderColor]="(template()?.color || '#FFD8A9') + '30'"
               [style.boxShadow]="'0 0 20px ' + ((template()?.color || '#FFD8A9') + '15')">
            <svg class="w-5 h-5" [style.color]="template()?.color || '#FFD8A9'" fill="currentColor" viewBox="0 0 16 16">
              <circle cx="8" cy="8" r="6"></circle>
            </svg>
          </div>
          <div>
            <h2 class="text-lg font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent">{{ template()?.name || 'Plantilla' }}</h2>
            <p class="text-[#F9F9F9]/60 text-sm">{{ template()?.uses?.length || 0 }} {{ (template()?.uses?.length || 0) === 1 ? 'entrada' : 'entradas' }}</p>
          </div>
        </div>
        <button class="w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center" (click)="close.emit()">
          ×
        </button>
      </div>

      <!-- Search Bar -->
      <div class="relative px-6 pt-4 pb-2">
        <div class="relative group">
          <svg class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 transition-colors duration-200" 
               [style.color]="searchFocused ? (template()?.color || '#FFD8A9') : ''"
               fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
          <input [(ngModel)]="query"
                 (focus)="searchFocused = true"
                 (blur)="searchFocused = false"
                 placeholder="Buscar por nombre, categoría, tipo o cualquier otro valor..." 
                 class="w-full pl-11 pr-4 py-3 rounded-xl bg-[#252525] border border-transparent text-white placeholder-gray-500 focus:outline-none focus:bg-[#252525] transition-all duration-200"
                 [style.border-color]="searchFocused ? ((template()?.color || '#FFD8A9') + '80') : ''"
                 [style.box-shadow]="searchFocused ? ('0 8px 16px -4px ' + ((template()?.color || '#FFD8A9') + '20')) : ''" />
          @if (query) {
            <button type="button"
                    (click)="query = ''"
                    class="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md hover:bg-white/10 flex items-center justify-center text-gray-500 hover:text-gray-300 transition-colors">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          }
        </div>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (use of filteredUses(); track use.id; let idx = $index) {
            <div class="bg-gradient-to-br from-[#252525] to-[#1f1f1f] rounded-2xl p-4 relative card-hover border border-white/5 group transition-all duration-200"
                 [style.animation-delay]="idx * 0.03 + 's'"
                 [style.border-color]="'rgba(255, 255, 255, 0.05)'"
                 [class.hover-border]="true">
              
              <!-- Badge de Tipo (Ingreso/Gasto) -->
              <div class="absolute top-3 right-3">
                @if (use.data['Tipo'] === 'Ingreso') {
                  <span class="px-3 py-1 rounded-lg text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                    Ingreso
                  </span>
                }
                @if (use.data['Tipo'] === 'Gasto') {
                  <span class="px-3 py-1 rounded-lg text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                    Gasto
                  </span>
                }
              </div>

              <div class="flex items-start gap-3 mb-3">
                <!-- Icono -->
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 group-hover:scale-110 group-hover:shadow-lg"
                     [style.backgroundColor]="(template()?.color || '#FFD8A9') + '30'"
                     [style.borderWidth]="'1px'"
                     [style.borderStyle]="'solid'"
                     [style.borderColor]="(template()?.color || '#FFD8A9') + '50'"
                     [style.boxShadow]="'0 0 20px ' + ((template()?.color || '#FFD8A9') + '20')">
                  <svg class="w-5 h-5 transition-transform duration-200 group-hover:rotate-12" [style.color]="template()?.color || '#FFD8A9'" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                  </svg>
                </div>

                <!-- Nombre -->
                <div class="flex-1 min-w-0 mt-0.5">
                  <h4 class="text-white text-sm font-semibold mb-1 truncate">{{ use.data['Nombre'] || 'Sin nombre' }}</h4>
                </div>
              </div>

              <!-- Campos -->
              <div class="space-y-1.5 mb-4 mt-3">
                @for (kv of getEntries(use); track kv[0]) {
                  @if (kv[0] !== 'Nombre' && kv[0] !== 'Tipo') {
                    <div class="flex items-start gap-2 group/field">
                      <span class="text-gray-400 text-xs min-w-[80px] transition-colors font-medium field-label">{{ kv[0] }}:</span>
                      <span class="text-gray-200 text-xs flex-1 truncate font-medium">{{ kv[1] }}</span>
                    </div>
                  }
                }
              </div>

              <!-- Footer con fecha y botones -->
              <div class="flex items-center justify-between pt-3 border-t border-white/10">
                <div class="flex items-center gap-1.5 text-gray-500 text-xs">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                  </svg>
                  {{ formatDate(use.createdAt) }}
                </div>
                <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button type="button"
                        class="w-8 h-8 rounded-xl bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center shadow-lg"
                        (click)="viewUse.emit(use)"
                        title="Ver detalles">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                  </svg>
                </button>
                <button type="button"
                        class="w-8 h-8 rounded-xl border transition-all duration-200 flex items-center justify-center shadow-lg active:scale-95 hover:scale-110"
                        [style.backgroundColor]="(template()?.color || '#FFD8A9') + '15'"
                        [style.color]="template()?.color || '#FFD8A9'"
                        [style.borderColor]="(template()?.color || '#FFD8A9') + '30'"
                        [style.box-shadow]="'0 4px 12px ' + ((template()?.color || '#FFD8A9') + '00')"
                        [class.hover-edit-btn]="true"
                        (click)="editUse.emit(use)"
                        title="Editar">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                  </svg>
                </button>
                <button type="button"
                        class="w-8 h-8 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25 hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center shadow-lg shadow-red-500/0 hover:shadow-red-500/30"
                        (click)="onConfirmDelete(use)"
                        title="Eliminar">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                  </svg>
                </button>
              </div>
              </div>
            </div>
          }
        </div>

        <!-- Empty state -->
        @if (filteredUses().length === 0) {
          <div class="text-center py-16 animate-slideUp">
            <div class="w-16 h-16 rounded-2xl mx-auto mb-4 bg-gradient-to-br from-white/[0.03] to-white/[0.01] border border-white/[0.05] flex items-center justify-center backdrop-blur-sm">
              <svg class="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
            <p class="text-gray-400 font-medium">No se encontraron resultados</p>
            @if (query) {
              <p class="text-gray-500 text-sm mt-1">Intenta con otros términos de búsqueda</p>
            }
          </div>
        }
      </div>

      <!-- Confirmación de eliminación -->
      @if (confirming) {
        <div class="p-6 animate-slideUp">
          <div class="flex items-start gap-3 mb-4">
            <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0 border border-red-500/20">
              <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
              </svg>
            </div>
            <div class="flex-1">
              <h3 class="text-red-300 font-medium mb-1">¿Eliminar esta entrada?</h3>
              <p class="text-gray-400 text-sm">Esta acción no se puede deshacer.</p>
            </div>
          </div>
          <div class="flex items-center justify-end gap-3">
            <button type="button"
                    class="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all duration-200 font-medium"
                    (click)="confirming = false">
              Cancelar
            </button>
            <button type="button"
                    class="px-6 py-3 rounded-xl bg-red-500/20 text-red-300 hover:bg-red-500/30 hover:shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all duration-200 font-medium border border-red-500/30"
                    (click)="confirmDelete()">
              Eliminar
            </button>
          </div>
        </div>
      }
    </div>
  </div>
  `,
})
export class ViewAllUsesModalComponent {
  template = input<CustomTemplate | null>(null);
  close = output<void>();
  editUse = output<CustomTemplateUse>();
  deleteUse = output<CustomTemplateUse>();
  viewUse = output<CustomTemplateUse>();

  query = '';
  confirming = false;
  toDelete: CustomTemplateUse | null = null;
  searchFocused = false;

  getEntries(use: CustomTemplateUse): [string, any][] {
    return Object.entries(use.data);
  }

  filteredUses(): CustomTemplateUse[] {
    const q = this.query.trim().toLowerCase();
    const uses = this.template()?.uses || [];
    
    // Ordenar por fecha de creación (más reciente primero)
    const sorted = [...uses].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA; // Orden descendente (más reciente primero)
    });
    
    if (!q) return sorted;
    return sorted.filter(u => {
      const name = String(u.data['Nombre'] || '').toLowerCase();
      const anyValue = Object.values(u.data).some(v => String(v).toLowerCase().includes(q));
      return name.includes(q) || anyValue;
    });
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  onConfirmDelete(use: CustomTemplateUse) { 
    this.toDelete = use; 
    this.confirming = true; 
  }
  
  confirmDelete() { 
    if (this.toDelete) { 
      this.deleteUse.emit(this.toDelete); 
    } 
    this.confirming = false; 
    this.toDelete = null; 
  }
}