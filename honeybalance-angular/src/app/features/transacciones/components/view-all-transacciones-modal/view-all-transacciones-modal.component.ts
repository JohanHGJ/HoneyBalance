/**
 * @fileoverview Modal para ver todas las transacciones con búsqueda y filtros
 * @description Muestra todas las transacciones del usuario con funcionalidad de búsqueda y filtro por tipo
 */

import { Component, input, output, signal, computed, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Transaccion, CATEGORIAS_TRANSACCION } from '../../models/transaccion.model';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';

@Component({
  selector: 'app-view-all-transacciones-modal',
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
        class="relative bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl w-full max-w-4xl shadow-2xl max-h-[88vh] overflow-hidden flex flex-col border border-[#FFD8A9]/20"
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
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                ></path>
              </svg>
            </div>
            <div>
              <h2
                class="text-xl font-bold bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
              >
                Todas las Transacciones
              </h2>
              <p class="text-[#F9F9F9]/60 text-sm">
                {{ filteredTransacciones().length }} transacciones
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

        <!-- Search Bar y Filtros -->
        <div class="relative px-6 pb-4">
          <div class="flex items-center gap-3 flex-wrap">
            <div class="flex-1 relative min-w-[200px]">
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
                placeholder="Buscar por nombre, categoría..."
                [(ngModel)]="searchTerm"
                class="w-full pl-12 pr-4 py-3 rounded-xl bg-[#252525] border border-[#FFD8A9]/10 text-white placeholder-gray-500 focus:outline-none focus:border-[#FFD8A9]/40 focus:ring-2 focus:ring-[#FFD8A9]/10 transition-all duration-200 text-sm"
              />
            </div>
            <mat-select
              [(ngModel)]="selectedMonth"
              placeholder="Mes"
              [panelClass]="'hb-select-panel'"
              class="hb-select-trigger hb-select-sm shrink-0"
              disableRipple
            >
              <mat-option [value]="null">Todos</mat-option>
              @for (month of months; track month.value) {
                <mat-option [value]="month.value">{{ month.label }}</mat-option>
              }
            </mat-select>
            <mat-select
              [(ngModel)]="selectedYear"
              placeholder="Año"
              [panelClass]="'hb-select-panel'"
              class="hb-select-trigger hb-select-sm shrink-0"
              disableRipple
            >
              <mat-option [value]="null">Todos</mat-option>
              @for (year of availableYears(); track year) {
                <mat-option [value]="year">{{ year }}</mat-option>
              }
            </mat-select>
            <mat-select
              [(ngModel)]="selectedTipo"
              placeholder="Tipo"
              [panelClass]="'hb-select-panel'"
              class="hb-select-trigger hb-select-sm shrink-0"
              disableRipple
            >
              <mat-option value="">Todas</mat-option>
              <mat-option value="ingreso">Ingresos</mat-option>
              <mat-option value="gasto">Gastos</mat-option>
            </mat-select>
          </div>
        </div>

        <!-- Lista de transacciones -->
        <div class="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar">
          <div class="flex flex-col gap-3">
            @for (transaccion of filteredTransacciones(); track transaccion.id) {
              <div
                class="flex items-center gap-4 p-4 bg-[#151515] rounded-xl border border-white/5 hover:border-[#FFD8A9]/20 transition-all duration-200"
              >
                <!-- Icono -->
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  [class.bg-green-500/15]="transaccion.tipo === 'ingreso'"
                  [class.border-green-500/25]="transaccion.tipo === 'ingreso'"
                  [class.text-green-400]="transaccion.tipo === 'ingreso'"
                  [class.bg-red-500/15]="transaccion.tipo === 'gasto'"
                  [class.border-red-500/25]="transaccion.tipo === 'gasto'"
                  [class.text-red-400]="transaccion.tipo === 'gasto'"
                  [style.borderWidth]="'1px'"
                  [style.borderStyle]="'solid'"
                >
                  @if (transaccion.tipo === 'ingreso') {
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                      ></path>
                    </svg>
                  } @else {
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                      ></path>
                    </svg>
                  }
                </div>

                <!-- Info -->
                <div class="flex-1 min-w-0">
                  <h4 class="text-white text-sm font-medium truncate">{{ transaccion.nombre }}</h4>
                  <p class="text-gray-500 text-xs">{{ formatDate(transaccion.fecha) }}</p>
                </div>

                <!-- Monto -->
                <div
                  class="text-sm font-semibold whitespace-nowrap"
                  [class.text-green-400]="transaccion.tipo === 'ingreso'"
                  [class.text-red-400]="transaccion.tipo === 'gasto'"
                >
                  {{ formatCurrencyWithSign(transaccion.monto, transaccion.tipo) }}
                </div>

                <!-- Botones de acción -->
                <div class="flex items-center gap-2">
                  <button
                    (click)="onEdit(transaccion); $event.stopPropagation()"
                    class="w-8 h-8 rounded-xl bg-[#FFD8A9]/10 text-[#FFD8A9] border border-[#FFD8A9]/20 hover:bg-[#FFD8A9]/20 transition-all duration-200 flex items-center justify-center"
                    title="Editar"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      ></path>
                    </svg>
                  </button>
                  <button
                    (click)="onDelete(transaccion); $event.stopPropagation()"
                    class="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all duration-200 flex items-center justify-center"
                    title="Eliminar"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      ></path>
                    </svg>
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Empty state -->
          @if (filteredTransacciones().length === 0) {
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
              <p class="text-gray-500">No se encontraron transacciones</p>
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
    `,
  ],
})
export class ViewAllTransaccionesModalComponent {
  private prefs = inject(UserPreferencesService);

  /** Lista de transacciones a mostrar */
  transacciones = input.required<Transaccion[]>();

  /** Eventos de salida */
  closed = output<void>();
  edit = output<Transaccion>();
  delete = output<Transaccion>();

  /** Estado de cierre para animación */
  closing = signal(false);

  /** Término de búsqueda */
  searchTerm = '';

  /** Filtro de tipo */
  selectedTipo = '';

  /** Filtro de mes */
  selectedMonth: number | null = null;

  /** Filtro de año */
  selectedYear: number | null = null;

  /** Lista de meses para el selector */
  readonly months = [
    { value: 0, label: 'Enero' },
    { value: 1, label: 'Febrero' },
    { value: 2, label: 'Marzo' },
    { value: 3, label: 'Abril' },
    { value: 4, label: 'Mayo' },
    { value: 5, label: 'Junio' },
    { value: 6, label: 'Julio' },
    { value: 7, label: 'Agosto' },
    { value: 8, label: 'Septiembre' },
    { value: 9, label: 'Octubre' },
    { value: 10, label: 'Noviembre' },
    { value: 11, label: 'Diciembre' },
  ];

  /** Años disponibles (calculados dinámicamente) */
  availableYears = computed(() => {
    const all = this.transacciones();
    const years = new Set<number>();
    const currentYear = new Date().getFullYear();
    years.add(currentYear);

    all.forEach((t) => {
      const year = new Date(t.fecha).getFullYear();
      years.add(year);
    });

    return Array.from(years).sort((a, b) => b - a);
  });

  /** Transacciones filtradas */
  filteredTransacciones = computed(() => {
    let filtered = this.transacciones();

    // Filtrar por mes/año
    if (this.selectedMonth !== null || this.selectedYear !== null) {
      filtered = filtered.filter((t) => {
        const date = new Date(t.fecha);
        const matchMonth = this.selectedMonth === null || date.getMonth() === this.selectedMonth;
        const matchYear = this.selectedYear === null || date.getFullYear() === this.selectedYear;
        return matchMonth && matchYear;
      });
    }

    // Filtrar por término de búsqueda
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.categoria?.toLowerCase().includes(term) ||
          t.tipo.toLowerCase().includes(term) ||
          this.formatCurrency(t.monto).toLowerCase().includes(term),
      );
    }

    // Filtrar por tipo
    if (this.selectedTipo) {
      filtered = filtered.filter((t) => t.tipo === this.selectedTipo);
    }

    return filtered;
  });

  /** Cierra el modal con animación */
  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.closed.emit(), 400);
  }

  /** Emite evento para editar transacción */
  onEdit(transaccion: Transaccion): void {
    this.edit.emit(transaccion);
  }

  /** Emite evento para eliminar transacción */
  onDelete(transaccion: Transaccion): void {
    this.delete.emit(transaccion);
  }

  /** Formatea un monto */
  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }

  /** Formatea un monto con signo según tipo */
  formatCurrencyWithSign(amount: number, tipo: 'ingreso' | 'gasto'): string {
    return this.prefs.formatCurrencyWithSign(amount, tipo);
  }

  /** Formatea una fecha */
  formatDate(dateStr: string): string {
    return this.prefs.formatDate(dateStr);
  }

  /** Cierra el modal con Escape */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeModal();
  }
}
