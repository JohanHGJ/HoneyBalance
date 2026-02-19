import { Component, OnInit, inject, signal, HostListener, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { MetasService } from './services/metas.service';
import { Meta } from './models/meta.model';
import { CreateMetaModalComponent } from './components/create-meta-modal/create-meta-modal.component';
import { ManageMoneyModalComponent } from './components/manage-money-modal/manage-money-modal.component';
import { EditMetaModalComponent } from './components/edit-meta-modal/edit-meta-modal.component';
import { DeleteMetaModalComponent } from './components/delete-meta-modal/delete-meta-modal.component';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { fadeInUp } from '../../shared/animations';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';

@Component({
  selector: 'app-metas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    CreateMetaModalComponent,
    ManageMoneyModalComponent,
    EditMetaModalComponent,
    DeleteMetaModalComponent,
  ],
  templateUrl: './metas.component.html',
  styleUrl: './metas.component.scss',
  animations: [fadeInUp],
})
export class MetasComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private metasService = inject(MetasService);
  private prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;
  showCreateModal = false;
  showManageMoneyModal = false;
  showEditModal = false;
  showDeleteModal = false;
  selectedMeta: Meta | null = null;
  openMenuId: string | null = null;

  // ── Filtros y búsqueda ─────────────────────────────────────
  searchTerm = signal<string>('');
  filterStatus = signal<'all' | 'en_progreso' | 'completadas'>('all');
  sortOrder = signal<string>('recientes');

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

  // Nombre de la moneda para mostrar en UI
  currencyName = computed(() => this.prefs.currencyName());

  // Metas filtradas según búsqueda y estado
  filteredMetas = computed(() => {
    let list = [...this.metas()];
    const term = this.searchTerm().toLowerCase().trim();
    const status = this.filterStatus();

    if (status === 'en_progreso') {
      list = list.filter((m) => this.getProgreso(m) < 100);
    } else if (status === 'completadas') {
      list = list.filter((m) => this.getProgreso(m) >= 100);
    }

    if (term) {
      list = list.filter((m) => m.nombre.toLowerCase().includes(term));
    }

    return list;
  });

  // Hitos para la barra de progreso por etapas
  readonly milestones = [25, 50, 75, 100];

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

  // Cerrar menú al hacer clic fuera
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.meta-menu') && !target.closest('.meta-dropdown')) {
      this.openMenuId = null;
    }
  }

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

  // ── Filtros ────────────────────────────────────────────────

  onSearchChange(term: string): void {
    this.searchTerm.set(term);
  }

  onFilterStatusChange(status: 'all' | 'en_progreso' | 'completadas'): void {
    this.filterStatus.set(status);
  }

  onSortChange(sort: string): void {
    this.sortOrder.set(sort);
  }

  // ── Modales ────────────────────────────────────────────────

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
      this.metasService.actualizarMonto(this.selectedMeta.id, newAmount).subscribe();
      console.log('Dinero agregado:', amount);
    }
  }

  onMoneyWithdrawn(amount: number): void {
    if (this.selectedMeta) {
      const newAmount = Math.max(this.selectedMeta.montoActual - amount, 0);
      this.metasService.actualizarMonto(this.selectedMeta.id, newAmount).subscribe();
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
      this.metasService.updateMeta(this.selectedMeta.id, updatedData).subscribe();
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
      this.metasService.deleteMeta(this.selectedMeta.id).subscribe();
      this.closeDeleteModal();
    }
  }

  // ── Helpers ────────────────────────────────────────────────

  getProgreso(meta: Meta): number {
    return this.metasService.getProgreso(meta);
  }

  isMetaVencida(meta: Meta): boolean {
    return this.metasService.isMetaVencida(meta);
  }

  isMetaCompletada(meta: Meta): boolean {
    return meta.montoActual >= meta.montoObjetivo;
  }

  /** Cuántos hitos de [25, 50, 75, 100] han sido alcanzados */
  getMilestoneCount(meta: Meta): number {
    const progress = this.getProgreso(meta);
    return this.milestones.filter((m) => progress >= m).length;
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }
}
