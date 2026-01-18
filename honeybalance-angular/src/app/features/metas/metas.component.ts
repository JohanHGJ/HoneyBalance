import { Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { MetasService } from './services/metas.service';
import { Meta } from './models/meta.model';
import { CreateMetaModalComponent } from './components/create-meta-modal/create-meta-modal.component';
import { ManageMoneyModalComponent } from './components/manage-money-modal/manage-money-modal.component';
import { EditMetaModalComponent } from './components/edit-meta-modal/edit-meta-modal.component';
import { DeleteMetaModalComponent } from './components/delete-meta-modal/delete-meta-modal.component';

@Component({
  selector: 'app-metas',
  standalone: true,
  imports: [
    CommonModule,
    DashboardSidebarComponent,
    CreateMetaModalComponent,
    ManageMoneyModalComponent,
    EditMetaModalComponent,
    DeleteMetaModalComponent,
  ],
  templateUrl: './metas.component.html',
  styleUrl: './metas.component.scss',
})
export class MetasComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private metasService = inject(MetasService);

  user = signal<any>(null);
  sidebarCollapsed = signal<boolean>(false);
  showCreateModal = false;
  showManageMoneyModal = false;
  showEditModal = false;
  showDeleteModal = false;
  selectedMeta: Meta | null = null;
  openMenuId: string | null = null;

  // Sidebar items - Menú de navegación lateral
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

  // Signals del servicio de metas
  metas = this.metasService.metas;
  totalAhorrado = this.metasService.totalAhorrado;
  totalObjetivo = this.metasService.totalObjetivo;
  progresoGeneral = this.metasService.progresoGeneral;

  ngOnInit(): void {
    // Verificar autenticación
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

  // Cerrar menú al hacer clic fuera
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.meta-menu') && !target.closest('.meta-dropdown')) {
      this.openMenuId = null;
    }
  }

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }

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

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  onMetaCreated(meta: Meta): void {
    // El servicio ya actualizó la lista automáticamente
    console.log('Meta creada:', meta);
  }

  // Manage Money Modal
  openManageMoneyModal(meta: Meta): void {
    this.selectedMeta = meta;
    this.showManageMoneyModal = true;
    this.openMenuId = null;
  }

  closeManageMoneyModal(): void {
    this.showManageMoneyModal = false;
    this.selectedMeta = null;
  }

  onMoneyAdded(amount: number): void {
    if (this.selectedMeta) {
      const newAmount = this.selectedMeta.montoActual + amount;
      this.metasService.updateMeta(this.selectedMeta.id, { montoActual: newAmount });
      console.log('Dinero agregado:', amount);
    }
  }

  onMoneyWithdrawn(amount: number): void {
    if (this.selectedMeta) {
      const newAmount = Math.max(this.selectedMeta.montoActual - amount, 0);
      this.metasService.updateMeta(this.selectedMeta.id, { montoActual: newAmount });
      console.log('Dinero retirado:', amount);
    }
  }

  // Edit Meta Modal
  openEditModal(meta: Meta): void {
    this.selectedMeta = meta;
    this.showEditModal = true;
    this.openMenuId = null;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedMeta = null;
  }

  onMetaUpdated(updatedData: Partial<Meta>): void {
    if (this.selectedMeta) {
      this.metasService.updateMeta(this.selectedMeta.id, updatedData);
      console.log('Meta actualizada:', updatedData);
    }
  }

  toggleMenu(metaId: string): void {
    this.openMenuId = this.openMenuId === metaId ? null : metaId;
  }

  openDeleteModal(meta: Meta): void {
    this.selectedMeta = meta;
    this.showDeleteModal = true;
    this.openMenuId = null;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedMeta = null;
  }

  onDeleteConfirmed(): void {
    if (this.selectedMeta) {
      this.metasService.deleteMeta(this.selectedMeta.id);
      this.closeDeleteModal();
    }
  }

  getProgreso(meta: Meta): number {
    return this.metasService.getProgreso(meta);
  }

  isMetaVencida(meta: Meta): boolean {
    return this.metasService.isMetaVencida(meta);
  }

  isMetaCompletada(meta: Meta): boolean {
    return meta.montoActual >= meta.montoObjetivo;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}
