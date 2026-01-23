/**
 * @fileoverview Componente principal del módulo Transacciones
 * @description Vista principal para gestionar todas las transacciones del usuario
 * Incluye: estado vacío, lista de transacciones, modal de creación/edición y acciones
 */

import { Component, OnInit, inject, signal, HostListener, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { UserMenuComponent } from '../../shared/components/user-menu/user-menu.component';
import { TransaccionesService } from './services/transacciones.service';
import { Transaccion } from './models/transaccion.model';
import { CreateTransaccionModalComponent } from './components/create-transaccion-modal/create-transaccion-modal.component';
import { DeleteTransaccionModalComponent } from './components/delete-transaccion-modal/delete-transaccion-modal.component';
import { ViewAllTransaccionesModalComponent } from './components/view-all-transacciones-modal/view-all-transacciones-modal.component';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { fadeInUp } from '../../shared/animations';

/** Número máximo de transacciones visibles antes de mostrar "Ver todas" */
const MAX_VISIBLE_TRANSACCIONES = 7;

@Component({
  selector: 'app-transacciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    DashboardSidebarComponent,
    UserMenuComponent,
    CreateTransaccionModalComponent,
    DeleteTransaccionModalComponent,
    ViewAllTransaccionesModalComponent,
  ],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
  animations: [fadeInUp],
})
export class TransaccionesComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private transaccionesService = inject(TransaccionesService);
  private prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  // Estado del sidebar
  sidebarCollapsed = signal<boolean>(false);

  // Control del modal de creación/edición
  showCreateModal = signal<boolean>(false);

  // Control del modal de eliminación
  showDeleteModal = signal<boolean>(false);

  // Control del modal de ver todas
  showViewAllModal = signal<boolean>(false);

  // Transacción seleccionada para editar (null = crear nueva)
  selectedTransaccion = signal<Transaccion | null>(null);

  // Transacción seleccionada para eliminar
  transaccionToDelete = signal<Transaccion | null>(null);

  // Búsqueda local
  searchTerm = signal<string>('');

  // Filtros de fecha
  selectedMonth = signal<number | null>(null);
  selectedYear = signal<number | null>(null);

  // Lista de meses para el selector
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

  // Años disponibles (calculados dinámicamente)
  availableYears = computed(() => {
    const all = this.transacciones();
    const years = new Set<number>();
    const currentYear = new Date().getFullYear();
    years.add(currentYear); // Siempre incluir el año actual

    all.forEach((t) => {
      const year = new Date(t.fecha).getFullYear();
      years.add(year);
    });

    return Array.from(years).sort((a, b) => b - a); // Más reciente primero
  });

  // Control del menú dropdown de acciones (como en Metas)
  openMenuId: string | null = null;

  // Sidebar items - Menú de navegación lateral (consistente con otros módulos)
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    {
      id: 'transactions',
      label: 'Transacciones',
      icon: 'receipt',
      route: '/dashboard/transacciones',
    },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/metas' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  // Signals del servicio (reactividad automática - fuente única de verdad)
  transacciones = this.transaccionesService.transaccionesOrdenadas;
  hasTransacciones = this.transaccionesService.hasTransacciones;
  totalIngresos = this.transaccionesService.totalIngresos;
  totalGastos = this.transaccionesService.totalGastos;
  balance = this.transaccionesService.balance;

  // Nombre de la moneda para mostrar en UI
  currencyName = computed(() => this.prefs.currencyName());

  // Transacciones filtradas por búsqueda y fecha (solo las primeras MAX_VISIBLE)
  filteredTransacciones = computed(() => {
    let filtered = this.transacciones();
    const term = this.searchTerm().toLowerCase().trim();
    const month = this.selectedMonth();
    const year = this.selectedYear();

    // Filtrar por mes/año
    if (month !== null || year !== null) {
      filtered = filtered.filter((t) => {
        const date = new Date(t.fecha);
        const matchMonth = month === null || date.getMonth() === month;
        const matchYear = year === null || date.getFullYear() === year;
        return matchMonth && matchYear;
      });
    }

    // Filtrar por término de búsqueda
    if (term) {
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.categoria?.toLowerCase().includes(term) ||
          t.tipo.toLowerCase().includes(term) ||
          this.formatCurrency(t.monto).toLowerCase().includes(term),
      );
    }

    return filtered.slice(0, MAX_VISIBLE_TRANSACCIONES);
  });

  // Indica si hay más transacciones que las visibles
  hasMoreTransacciones = computed(() => {
    let filtered = this.transacciones();
    const term = this.searchTerm().toLowerCase().trim();
    const month = this.selectedMonth();
    const year = this.selectedYear();

    // Filtrar por mes/año
    if (month !== null || year !== null) {
      filtered = filtered.filter((t) => {
        const date = new Date(t.fecha);
        const matchMonth = month === null || date.getMonth() === month;
        const matchYear = year === null || date.getFullYear() === year;
        return matchMonth && matchYear;
      });
    }

    // Filtrar por término de búsqueda
    if (term) {
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.categoria?.toLowerCase().includes(term) ||
          t.tipo.toLowerCase().includes(term) ||
          this.formatCurrency(t.monto).toLowerCase().includes(term),
      );
    }

    return filtered.length > MAX_VISIBLE_TRANSACCIONES;
  });

  // Total de transacciones (filtradas o todas)
  totalTransacciones = computed(() => {
    let filtered = this.transacciones();
    const term = this.searchTerm().toLowerCase().trim();
    const month = this.selectedMonth();
    const year = this.selectedYear();

    // Filtrar por mes/año
    if (month !== null || year !== null) {
      filtered = filtered.filter((t) => {
        const date = new Date(t.fecha);
        const matchMonth = month === null || date.getMonth() === month;
        const matchYear = year === null || date.getFullYear() === year;
        return matchMonth && matchYear;
      });
    }

    // Filtrar por término de búsqueda
    if (term) {
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.categoria?.toLowerCase().includes(term) ||
          t.tipo.toLowerCase().includes(term) ||
          this.formatCurrency(t.monto).toLowerCase().includes(term),
      );
    }

    return filtered.length;
  });

  // Indica si hay algún filtro activo
  hasActiveFilters = computed(() => {
    return (
      this.selectedMonth() !== null ||
      this.selectedYear() !== null ||
      this.searchTerm().trim() !== ''
    );
  });

  ngOnInit(): void {
    // Verificar autenticación al cargar el componente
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

    // Cargar avatar del usuario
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

  /**
   * Cierra el menú dropdown al hacer click fuera de él
   * Patrón copiado de MetasComponent
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.transaccion-menu') && !target.closest('.transaccion-dropdown')) {
      this.openMenuId = null;
    }
  }

  /** Maneja el colapso/expansión del sidebar */
  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }

  /** Cierra sesión del usuario */
  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  /** Abre el modal para crear nueva transacción */
  openCreateModal(): void {
    this.selectedTransaccion.set(null);
    this.showCreateModal.set(true);
  }

  /** Abre el modal para editar transacción existente */
  openEditModal(transaccion: Transaccion): void {
    this.selectedTransaccion.set(transaccion);
    this.showCreateModal.set(true);
    this.openMenuId = null;
  }

  /** Cierra el modal de creación/edición */
  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.selectedTransaccion.set(null);
  }

  /** Callback cuando se crea una transacción exitosamente */
  onTransaccionCreated(transaccion: Transaccion): void {
    console.log('✅ Transacción creada:', transaccion);
    // La lista se actualiza automáticamente gracias a los signals
  }

  /** Callback cuando se actualiza una transacción */
  onTransaccionUpdated(transaccion: Transaccion): void {
    console.log('✏️ Transacción actualizada:', transaccion);
    // La lista se actualiza automáticamente gracias a los signals
  }

  /** Toggle del menú de acciones (como en Metas) */
  toggleMenu(transaccionId: string): void {
    this.openMenuId = this.openMenuId === transaccionId ? null : transaccionId;
  }

  /** Elimina una transacción con confirmación */
  deleteTransaccion(transaccion: Transaccion): void {
    this.transaccionToDelete.set(transaccion);
    this.showDeleteModal.set(true);
    this.openMenuId = null;
  }

  /** Cierra el modal de eliminación */
  closeDeleteModal(): void {
    this.showDeleteModal.set(false);
    this.transaccionToDelete.set(null);
  }

  /** Confirma la eliminación de la transacción */
  confirmDelete(): void {
    const transaccion = this.transaccionToDelete();
    if (transaccion) {
      this.transaccionesService.deleteTransaccion(transaccion.id).subscribe(() => {
        this.closeDeleteModal();
      });
    }
  }

  /**
   * Formatea un monto usando el servicio de preferencias de usuario
   * @param amount - Monto a formatear
   * @returns String formateado ej: $1.500,00
   */
  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }

  /**
   * Formatea un monto con signo según tipo
   * @param amount - Monto a formatear
   * @param tipo - Tipo de transacción
   * @returns String formateado ej: +$500,00 o $500,00
   */
  formatCurrencyWithSign(amount: number, tipo: 'ingreso' | 'gasto'): string {
    return this.prefs.formatCurrencyWithSign(amount, tipo);
  }

  /**
   * Formatea una fecha para mostrar
   * @param dateStr - Fecha en formato ISO
   * @returns Fecha formateada legible
   */
  formatDate(dateStr: string): string {
    return this.prefs.formatDate(dateStr);
  }

  /**
   * Obtiene el icono SVG según la categoría
   * @param categoria - ID de la categoría
   * @param tipo - Tipo de transacción
   * @returns Nombre del icono a usar
   */
  getCategoryIcon(categoria: string | undefined, tipo: 'ingreso' | 'gasto'): string {
    // Mapeo de categorías a iconos
    const iconMap: Record<string, string> = {
      salario: 'briefcase',
      freelance: 'laptop',
      inversiones: 'trending-up',
      regalo: 'gift',
      alimentacion: 'shopping-cart',
      transporte: 'car',
      servicios: 'zap',
      entretenimiento: 'coffee',
      vivienda: 'home',
      salud: 'heart',
      educacion: 'book',
    };

    if (categoria && iconMap[categoria]) {
      return iconMap[categoria];
    }

    // Iconos por defecto según tipo
    return tipo === 'ingreso' ? 'arrow-up-right' : 'arrow-down-right';
  }

  /** Abre el modal de ver todas las transacciones */
  openViewAllModal(): void {
    this.showViewAllModal.set(true);
  }

  /** Cierra el modal de ver todas las transacciones */
  closeViewAllModal(): void {
    this.showViewAllModal.set(false);
  }

  /** Edita una transacción desde el modal de ver todas */
  onEditFromViewAll(transaccion: Transaccion): void {
    this.closeViewAllModal();
    setTimeout(() => this.openEditModal(transaccion), 100);
  }

  /** Elimina una transacción desde el modal de ver todas */
  onDeleteFromViewAll(transaccion: Transaccion): void {
    this.closeViewAllModal();
    setTimeout(() => this.deleteTransaccion(transaccion), 100);
  }

  /** Actualiza el término de búsqueda */
  onSearchChange(term: string): void {
    this.searchTerm.set(term);
  }

  /** Actualiza el mes seleccionado */
  onMonthChange(month: number | null): void {
    this.selectedMonth.set(month);
  }

  /** Actualiza el año seleccionado */
  onYearChange(year: number | null): void {
    this.selectedYear.set(year);
  }

  /** Limpia todos los filtros */
  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedMonth.set(null);
    this.selectedYear.set(null);
  }
}
