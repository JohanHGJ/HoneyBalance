/**
 * @fileoverview Componente principal del módulo Transacciones
 * @description Vista principal para gestionar todas las transacciones del usuario
 * Incluye: estado vacío, lista de transacciones, modal de creación/edición y acciones
 */

import { Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { TransaccionesService } from './services/transacciones.service';
import { Transaccion } from './models/transaccion.model';
import { CreateTransaccionModalComponent } from './components/create-transaccion-modal/create-transaccion-modal.component';
import { DeleteTransaccionModalComponent } from './components/delete-transaccion-modal/delete-transaccion-modal.component';
import { formatCurrency, formatCurrencyWithSign } from '../../shared/utils/currency.utils';

@Component({
  selector: 'app-transacciones',
  standalone: true,
  imports: [CommonModule, DashboardSidebarComponent, CreateTransaccionModalComponent, DeleteTransaccionModalComponent],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
})
export class TransaccionesComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private transaccionesService = inject(TransaccionesService);

  user = signal<any>(null);
  // Estado del sidebar
  sidebarCollapsed = signal<boolean>(false);

  // Control del modal de creación/edición
  showCreateModal = signal<boolean>(false);

  // Control del modal de eliminación
  showDeleteModal = signal<boolean>(false);

  // Transacción seleccionada para editar (null = crear nueva)
  selectedTransaccion = signal<Transaccion | null>(null);

  // Transacción seleccionada para eliminar
  transaccionToDelete = signal<Transaccion | null>(null);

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
      this.transaccionesService.deleteTransaccion(transaccion.id);
    }
  }

  /**
   * Formatea un monto usando el helper centralizado
   * @param amount - Monto a formatear
   * @returns String formateado ej: $1.500,00
   */
  formatCurrency(amount: number): string {
    return formatCurrency(amount);
  }

  /**
   * Formatea un monto con signo según tipo
   * @param amount - Monto a formatear
   * @param tipo - Tipo de transacción
   * @returns String formateado ej: +$500,00 o $500,00
   */
  formatCurrencyWithSign(amount: number, tipo: 'ingreso' | 'gasto'): string {
    return formatCurrencyWithSign(amount, tipo);
  }

  /**
   * Formatea una fecha para mostrar
   * @param dateStr - Fecha en formato ISO
   * @returns Fecha formateada legible
   */
  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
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
}
