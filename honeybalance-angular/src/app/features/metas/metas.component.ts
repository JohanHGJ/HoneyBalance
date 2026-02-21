import {
  Component,
  OnInit,
  inject,
  signal,
  HostListener,
  computed,
  effect,
  untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  trigger,
  transition,
  style,
  animate,
  group,
  query,
  animateChild,
} from '@angular/animations';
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
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';

// ── Animación A: Card "Progreso General" ────────────────────────────────────
const progressCardEnter = trigger('progressCardEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(10px)' }),
    group([
      animate('300ms ease', style({ opacity: 1, transform: 'translateY(0)' })),
      query('@*', animateChild(), { optional: true }),
    ]),
  ]),
]);

// ── Animación A.1: Barra de progreso general ────────────────────────────────
const progressBarFill = trigger('progressBarFill', [
  transition(':enter', [
    style({ width: '0%' }),
    animate('800ms ease-out', style({ width: '{{ targetWidth }}' })),
  ], { params: { targetWidth: '0%' } }),
]);

// ── Animación B: Card de meta (fade + slide escalonado) ─────────────────────
const goalCardEnter = trigger('goalCardEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(20px)' }),
    group([
      animate(
        '{{ duration }}ms {{ delay }}ms ease-out',
        style({ opacity: 1, transform: 'translateY(0)' })
      ),
      query('@*', animateChild(), { optional: true }),
    ]),
  ], { params: { duration: 600, delay: 0 } }),
]);

// ── Animación B.1: Barra de progreso de cada meta ───────────────────────────
const goalBarFill = trigger('goalBarFill', [
  transition(':enter', [
    style({ width: '0%' }),
    animate('800ms {{ barDelay }}ms ease', style({ width: '{{ barWidth }}' })),
  ], { params: { barDelay: 0, barWidth: '0%' } }),
]);

// ── Animación B.2: Puntos de hito (scale 0 → 1) ─────────────────────────────
const milestoneEnter = trigger('milestoneEnter', [
  transition(':enter', [
    style({ transform: 'translate(-50%, -50%) scale(0)' }),
    animate(
      '300ms {{ msDelay }}ms ease',
      style({ transform: 'translate(-50%, -50%) scale(1)' })
    ),
  ], { params: { msDelay: 0 } }),
]);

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
  animations: [progressCardEnter, progressBarFill, goalCardEnter, goalBarFill, milestoneEnter],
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

  // ── Filtros, búsqueda y ordenamiento ──────────────────────
  searchTerm = signal<string>('');
  filterStatus = signal<'all' | 'en_progreso' | 'completadas'>('all');
  sortBy = signal<string>('recientes');

  // ── Paginación y animación ─────────────────────────────────
  readonly GOALS_PER_PAGE = 6;
  currentPage = signal<number>(1);
  animationKey = signal<string>('init');

  // Sidebar items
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

  // Nombre de la moneda
  currencyName = computed(() => this.prefs.currencyName());

  // Metas filtradas Y ordenadas
  filteredMetas = computed(() => {
    let list = [...this.metas()];
    const term = this.searchTerm().toLowerCase().trim();
    const status = this.filterStatus();
    const sort = this.sortBy();

    // Filtro por estado
    if (status === 'en_progreso') {
      list = list.filter((m) => this.getProgreso(m) < 100);
    } else if (status === 'completadas') {
      list = list.filter((m) => this.getProgreso(m) >= 100);
    }

    // Filtro por búsqueda
    if (term) {
      list = list.filter((m) => m.nombre.toLowerCase().includes(term));
    }

    // Ordenamiento
    switch (sort) {
      case 'progreso':
        list = list.sort((a, b) => this.getProgreso(b) - this.getProgreso(a));
        break;
      case 'monto':
        list = list.sort((a, b) => b.montoObjetivo - a.montoObjetivo);
        break;
      case 'nombre':
        list = list.sort((a, b) => a.nombre.localeCompare(b.nombre));
        break;
    }

    return list;
  });

  // ── Computed de paginación ─────────────────────────────────

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredMetas().length / this.GOALS_PER_PAGE))
  );

  startIndex = computed(() => (this.currentPage() - 1) * this.GOALS_PER_PAGE);

  endIndex = computed(() => this.startIndex() + this.GOALS_PER_PAGE);

  paginatedMetas = computed(() =>
    this.filteredMetas().slice(this.startIndex(), this.endIndex())
  );

  pageNumbers = computed(() =>
    this.getPageNumbers(this.currentPage(), this.totalPages())
  );

  // Hitos para la barra de progreso por etapas
  readonly milestones = [25, 50, 75, 100];

  constructor() {
    // Resetear página y re-disparar animaciones al cambiar filtros
    effect(() => {
      this.searchTerm();
      this.filterStatus();
      this.sortBy();
      untracked(() => {
        this.currentPage.set(1);
        this.animationKey.set(`filter-${Date.now()}`);
      });
    });
  }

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
    this.sortBy.set(sort);
  }

  // ── Paginación ─────────────────────────────────────────────

  getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
    const pages: (number | string)[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
      return pages;
    }

    if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
    }

    return pages;
  }

  goToPrev(): void {
    const prev = Math.max(1, this.currentPage() - 1);
    this.currentPage.set(prev);
    this.animationKey.set(`page-${prev}-${Date.now()}`);
  }

  goToNext(): void {
    const next = Math.min(this.totalPages(), this.currentPage() + 1);
    this.currentPage.set(next);
    this.animationKey.set(`page-${next}-${Date.now()}`);
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.animationKey.set(`page-${page}-${Date.now()}`);
  }

  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  // ── Modales ────────────────────────────────────────────────

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  onMetaCreated(meta: Meta): void {
    console.log('Meta creada:', meta);
  }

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
    }
  }

  onMoneyWithdrawn(amount: number): void {
    if (this.selectedMeta) {
      const newAmount = Math.max(this.selectedMeta.montoActual - amount, 0);
      this.metasService.actualizarMonto(this.selectedMeta.id, newAmount).subscribe();
    }
  }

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

  getMilestoneCount(meta: Meta): number {
    const progress = this.getProgreso(meta);
    return this.milestones.filter((m) => progress >= m).length;
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }
}
