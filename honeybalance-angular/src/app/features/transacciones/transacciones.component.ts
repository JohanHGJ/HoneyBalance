/**
 * @fileoverview Componente principal del módulo Transacciones
 * @description Vista principal para gestionar todas las transacciones del usuario.
 * Incluye: estado vacío, lista paginada con animación stagger, filtros y modales.
 */

import { Component, OnInit, inject, signal, HostListener, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { TransaccionesService } from './services/transacciones.service';
import { Transaccion } from './models/transaccion.model';
import { CreateTransaccionModalComponent } from './components/create-transaccion-modal/create-transaccion-modal.component';
import { DeleteTransaccionModalComponent } from './components/delete-transaccion-modal/delete-transaccion-modal.component';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { fadeInUp } from '../../shared/animations';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';

/** Número de transacciones por página */
const TRANSACTIONS_PER_PAGE = 8;

/**
 * Animación de entrada escalonada (stagger) para cada fila.
 * El delay es parametrizado: índice × 30 ms.
 */
const transactionEnter = trigger('transactionEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(10px)' }),
    animate(
      '400ms {{ delay }}ms ease-out',
      style({ opacity: 1, transform: 'translateY(0)' })
    ),
  ], { params: { delay: 0 } }),
]);

@Component({
  selector: 'app-transacciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    CreateTransaccionModalComponent,
    DeleteTransaccionModalComponent,
  ],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
  animations: [fadeInUp, transactionEnter],
})
export class TransaccionesComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private transaccionesService = inject(TransaccionesService);
  private prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  // ── Modales ────────────────────────────────────────────────
  showCreateModal = signal<boolean>(false);
  showDeleteModal = signal<boolean>(false);
  selectedTransaccion = signal<Transaccion | null>(null);
  transaccionToDelete = signal<Transaccion | null>(null);

  // ── Filtros ────────────────────────────────────────────────
  searchTerm = signal<string>('');
  selectedMonth = signal<number | null>(null);
  selectedYear = signal<number | null>(null);
  filterType = signal<'all' | 'ingreso' | 'gasto'>('all');

  // ── Paginación y animación ─────────────────────────────────
  currentPage = signal<number>(1);
  /** Cambia para re-disparar la animación stagger en la lista */
  animationKey = signal<string>('initial');
  readonly TRANSACTIONS_PER_PAGE = TRANSACTIONS_PER_PAGE;

  // ── Dropdown de acciones ───────────────────────────────────
  openMenuId: string | null = null;

  // ── Meses para el selector ─────────────────────────────────
  readonly months = [
    { value: 0,  label: 'Enero' },
    { value: 1,  label: 'Febrero' },
    { value: 2,  label: 'Marzo' },
    { value: 3,  label: 'Abril' },
    { value: 4,  label: 'Mayo' },
    { value: 5,  label: 'Junio' },
    { value: 6,  label: 'Julio' },
    { value: 7,  label: 'Agosto' },
    { value: 8,  label: 'Septiembre' },
    { value: 9,  label: 'Octubre' },
    { value: 10, label: 'Noviembre' },
    { value: 11, label: 'Diciembre' },
  ];

  // ── Items del sidebar ──────────────────────────────────────
  sidebarItems: SidebarItem[] = [
    { id: 'overview',      label: 'Dashboard',      icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions',  label: 'Transacciones',  icon: 'receipt',          route: '/dashboard/transacciones' },
    { id: 'templates',     label: 'Plantillas',     icon: 'file-text',        route: '/dashboard/templates' },
    { id: 'goals',         label: 'Metas',          icon: 'target',           route: '/dashboard/metas' },
    { id: 'settings',      label: 'Configuración',  icon: 'settings',         route: '/dashboard/settings' },
  ];

  // ── Signals del servicio ───────────────────────────────────
  transacciones    = this.transaccionesService.transaccionesOrdenadas;
  hasTransacciones = this.transaccionesService.hasTransacciones;
  totalIngresos    = this.transaccionesService.totalIngresos;
  totalGastos      = this.transaccionesService.totalGastos;
  balance          = this.transaccionesService.balance;

  currencyName = computed(() => this.prefs.currencyName());

  // Años disponibles dinámicamente
  availableYears = computed(() => {
    const all = this.transacciones();
    const years = new Set<number>();
    years.add(new Date().getFullYear());
    all.forEach((t) => years.add(new Date(t.fecha).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  });

  // ── Filtrado ───────────────────────────────────────────────

  /** Todas las transacciones con los filtros aplicados (sin paginar). */
  filteredTransacciones = computed(() => {
    let filtered = this.transacciones();
    const term  = this.searchTerm().toLowerCase().trim();
    const month = this.selectedMonth();
    const year  = this.selectedYear();
    const type  = this.filterType();

    if (type !== 'all') {
      filtered = filtered.filter((t) => t.tipo === type);
    }

    if (month !== null || year !== null) {
      filtered = filtered.filter((t) => {
        const date       = new Date(t.fecha);
        const matchMonth = month === null || date.getMonth()    === month;
        const matchYear  = year  === null || date.getFullYear() === year;
        return matchMonth && matchYear;
      });
    }

    if (term) {
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.categoria?.toLowerCase().includes(term) ||
          t.tipo.toLowerCase().includes(term) ||
          this.formatCurrency(t.monto).toLowerCase().includes(term),
      );
    }

    return filtered;
  });

  // ── Paginación ─────────────────────────────────────────────

  totalTransacciones = computed(() => this.filteredTransacciones().length);

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalTransacciones() / TRANSACTIONS_PER_PAGE))
  );

  startIndex = computed(() => (this.currentPage() - 1) * TRANSACTIONS_PER_PAGE);
  endIndex   = computed(() => this.startIndex() + TRANSACTIONS_PER_PAGE);

  /** Página actual de transacciones para mostrar en la lista. */
  paginatedTransacciones = computed(() =>
    this.filteredTransacciones().slice(this.startIndex(), this.endIndex())
  );

  /**
   * Números de página visibles (máximo 5 visibles).
   * Inserta '...' cuando hay saltos.
   */
  visiblePages = computed((): (number | '...')[] => {
    const total   = this.totalPages();
    const current = this.currentPage();

    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [];

    if (current <= 3) {
      pages.push(1, 2, 3, 4, '...', total);
    } else if (current >= total - 2) {
      pages.push(1, '...', total - 3, total - 2, total - 1, total);
    } else {
      pages.push(1, '...', current - 1, current, current + 1, '...', total);
    }

    return pages;
  });

  hasActiveFilters = computed(() =>
    this.selectedMonth() !== null ||
    this.selectedYear()  !== null ||
    this.searchTerm().trim() !== '' ||
    this.filterType() !== 'all'
  );

  // ── Lifecycle ──────────────────────────────────────────────

  ngOnInit(): void {
    this.authService.getUser().subscribe({
      next: (user: any) => {
        if (!user) {
          this.router.navigate(['/']);
        } else {
          this.user.set(user);
        }
      },
      error: () => {
        this.router.navigate(['/']);
      },
    });

    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }
  }

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.toast.success('Foto de perfil actualizada');
  }

  /** Cierra el menú dropdown al hacer click fuera de él */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.transaccion-menu') && !target.closest('.transaccion-dropdown')) {
      this.openMenuId = null;
    }
  }

  // ── Sidebar / sesión ───────────────────────────────────────

  onSidebarToggle(collapsed: boolean): void {
    this.layoutState.toggle(collapsed);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
  onUserClick(): void {}

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  // ── Modales ────────────────────────────────────────────────

  openCreateModal(): void {
    this.selectedTransaccion.set(null);
    this.showCreateModal.set(true);
  }

  openEditModal(transaccion: Transaccion): void {
    this.selectedTransaccion.set(transaccion);
    this.showCreateModal.set(true);
    this.openMenuId = null;
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.selectedTransaccion.set(null);
  }

  onTransaccionCreated(transaccion: Transaccion): void {
    console.log('✅ Transacción creada:', transaccion);
  }

  onTransaccionUpdated(transaccion: Transaccion): void {
    console.log('✏️ Transacción actualizada:', transaccion);
  }

  toggleMenu(transaccionId: string): void {
    this.openMenuId = this.openMenuId === transaccionId ? null : transaccionId;
  }

  deleteTransaccion(transaccion: Transaccion): void {
    this.transaccionToDelete.set(transaccion);
    this.showDeleteModal.set(true);
    this.openMenuId = null;
  }

  closeDeleteModal(): void {
    this.showDeleteModal.set(false);
    this.transaccionToDelete.set(null);
  }

  confirmDelete(): void {
    const transaccion = this.transaccionToDelete();
    if (transaccion) {
      this.transaccionesService.deleteTransaccion(transaccion.id).subscribe(() => {
        this.closeDeleteModal();
      });
    }
  }

  // ── Filtros ────────────────────────────────────────────────

  /**
   * Cambia el filtro de tipo, vuelve a la página 1 y
   * re-dispara la animación stagger de todas las filas.
   */
  setTypeFilter(type: 'all' | 'ingreso' | 'gasto'): void {
    this.filterType.set(type);
    this.currentPage.set(1);
    this.animationKey.set(`filter-${type}-${Date.now()}`);
  }

  onFilterTypeChange(type: 'all' | 'ingreso' | 'gasto'): void {
    this.setTypeFilter(type);
  }

  onSearchChange(term: string): void {
    this.searchTerm.set(term);
    this.currentPage.set(1);
    this.animationKey.set(`search-${Date.now()}`);
  }

  onMonthChange(month: number | null): void {
    this.selectedMonth.set(month);
    this.currentPage.set(1);
    this.animationKey.set(`month-${month}-${Date.now()}`);
  }

  onYearChange(year: number | null): void {
    this.selectedYear.set(year);
    this.currentPage.set(1);
    this.animationKey.set(`year-${year}-${Date.now()}`);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedMonth.set(null);
    this.selectedYear.set(null);
    this.filterType.set('all');
    this.currentPage.set(1);
    this.animationKey.set(`clear-${Date.now()}`);
  }

  // ── Paginación ─────────────────────────────────────────────

  /**
   * Navega a la página indicada y re-dispara la animación stagger.
   */
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.animationKey.set(`page-${page}-${Date.now()}`);
    document
      .querySelector('.transaction-list')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── Helpers de template ────────────────────────────────────

  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }

  formatCurrencyWithSign(amount: number, tipo: 'ingreso' | 'gasto'): string {
    return this.prefs.formatCurrencyWithSign(amount, tipo);
  }

  formatDate(dateStr: string): string {
    return this.prefs.formatDate(dateStr);
  }

  getCategoryIcon(categoria: string | undefined, tipo: 'ingreso' | 'gasto'): string {
    const iconMap: Record<string, string> = {
      salario:        'briefcase',
      freelance:      'laptop',
      inversiones:    'trending-up',
      regalo:         'gift',
      alimentacion:   'shopping-cart',
      transporte:     'car',
      servicios:      'zap',
      entretenimiento:'coffee',
      vivienda:       'home',
      salud:          'heart',
      educacion:      'book',
    };

    if (categoria && iconMap[categoria]) {
      return iconMap[categoria];
    }

    return tipo === 'ingreso' ? 'arrow-up-right' : 'arrow-down-right';
  }
}
