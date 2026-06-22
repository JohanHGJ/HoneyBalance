import { Component, OnInit, inject, signal, computed, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { devLog } from '../../core/utils/logger.util';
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { MetasService } from './services/metas.service';
import { Meta } from './models/meta.model';
import { CreateMetaModalComponent } from './components/create-meta-modal/create-meta-modal.component';
import { EditMetaModalComponent } from './components/edit-meta-modal/edit-meta-modal.component';
import { DeleteMetaModalComponent } from './components/delete-meta-modal/delete-meta-modal.component';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { CurrencyInputDirective } from '../entornos-personales/directives/currency-input.directive';

// ── Animación A: Card "Panel Resumen" ────────────────────────────────────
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
  transition(
    ':enter',
    [style({ width: '0%' }), animate('800ms ease-out', style({ width: '{{ targetWidth }}' }))],
    { params: { targetWidth: '0%' } },
  ),
]);

// ── Animación B: Card de meta (fade + slide escalonado) ─────────────────────
const goalCardEnter = trigger('goalCardEnter', [
  transition(
    ':enter',
    [
      style({ opacity: 0, transform: 'translateY(20px)' }),
      group([
        animate(
          '{{ duration }}ms {{ delay }}ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)' }),
        ),
        query('@*', animateChild(), { optional: true }),
      ]),
    ],
    { params: { duration: 600, delay: 0 } },
  ),
]);

// ── Animación B.1: Barra de progreso de cada meta ───────────────────────────
const goalBarFill = trigger('goalBarFill', [
  transition(
    ':enter',
    [
      style({ width: '0%' }),
      animate('800ms {{ barDelay }}ms ease', style({ width: '{{ barWidth }}' })),
    ],
    { params: { barDelay: 0, barWidth: '0%' } },
  ),
]);

@Component({
  selector: 'app-metas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    CreateMetaModalComponent,
    EditMetaModalComponent,
    DeleteMetaModalComponent,
    CurrencyInputDirective,
  ],
  templateUrl: './metas.component.html',
  styleUrl: './metas.component.scss',
  animations: [progressCardEnter, progressBarFill, goalCardEnter, goalBarFill],
})
export class MetasComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private metasService = inject(MetasService);
  private prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);
  private destroyRef = inject(DestroyRef);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  // ── Modales ────────────────────────────────────────────────
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  selectedMeta: Meta | null = null;

  // ── Inline aportar/retirar ─────────────────────────────────
  aportarActiveId = signal<string | null>(null);
  retirarActiveId = signal<string | null>(null);
  inlineAmount: number | null = null;

  // ── Paginación y animación ─────────────────────────────────
  readonly GOALS_PER_PAGE = 6;
  currentPage = signal<number>(1);
  animationKey = signal<string>('init');

  private readonly BASE_SIDEBAR_ITEMS: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos', icon: 'receipt', route: '/dashboard/transacciones' },
    { id: 'goals', label: 'Ahorro', icon: 'target', route: '/dashboard/ahorro' },
    { id: 'entornos', label: 'Entornos', icon: 'compass', route: '/dashboard/entornos' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  private readonly ADMIN_SIDEBAR_ITEM: SidebarItem = {
    id: 'admin', label: 'Admin', icon: 'shield', route: '/admin',
  };

  sidebarItems = computed<SidebarItem[]>(() => {
    const u = this.user() as any;
    return u?.rol === 'SuperAdmin' || u?.rol === 'Administrador'
      ? [...this.BASE_SIDEBAR_ITEMS, this.ADMIN_SIDEBAR_ITEM]
      : this.BASE_SIDEBAR_ITEMS;
  });

  // ── Signals del servicio ───────────────────────────────────
  metas = this.metasService.metas;
  totalAhorrado = this.metasService.totalAhorrado;
  totalObjetivo = this.metasService.totalObjetivo;
  progresoGeneral = this.metasService.progresoGeneral;
  porCompletar = this.metasService.porCompletar;
  completadasCount = this.metasService.completadasCount;

  currencyName = computed(() => this.prefs.currencyName());

  // ── Metas activas (simplificado, sin búsqueda/filtros) ─────
  filteredMetas = computed(() => {
    return this.metas().filter((m) => m.activa !== false && !m.pendienteEliminar);
  });

  metasActivasCount = computed(() => this.filteredMetas().length);

  // ── Computed de paginación ─────────────────────────────────

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredMetas().length / this.GOALS_PER_PAGE)),
  );

  startIndex = computed(() => (this.currentPage() - 1) * this.GOALS_PER_PAGE);

  endIndex = computed(() => this.startIndex() + this.GOALS_PER_PAGE);

  paginatedMetas = computed(() => this.filteredMetas().slice(this.startIndex(), this.endIndex()));

  pageNumbers = computed(() => this.getPageNumbers(this.currentPage(), this.totalPages()));

  ngOnInit(): void {
    this.authService.getUser().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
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
    devLog('Meta creada:', meta);
  }

  openEditModal(meta: Meta): void {
    this.selectedMeta = meta;
    this.showEditModal = true;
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

  openDeleteModal(meta: Meta): void {
    this.selectedMeta = meta;
    this.showDeleteModal = true;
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

  // ── Inline Aportar/Retirar ─────────────────────────────────

  canRetirar(meta: Meta): boolean {
    return meta.montoActual > 0;
  }

  canSubmitAportar(meta: Meta): boolean {
    const amount = this.inlineAmount;
    const max = this.getRestante(meta);
    return amount !== null && amount !== undefined && amount > 0 && amount <= max;
  }

  aporteExcedeMaximo(meta: Meta): boolean {
    // Solo mostrar error cuando el usuario excede el máximo permitido.
    const amount = this.inlineAmount;
    if (amount === null || amount === undefined) return false;
    return amount > this.getRestante(meta);
  }

  canSubmitRetirar(meta: Meta): boolean {
    const amount = this.inlineAmount;
    return amount !== null && amount !== undefined && amount > 0 && amount <= meta.montoActual;
  }

  retiroExcedeMaximo(meta: Meta): boolean {
    const amount = this.inlineAmount;
    if (amount === null || amount === undefined) return false;
    return amount > meta.montoActual;
  }

  openAportar(metaId: string): void {
    this.retirarActiveId.set(null);
    this.aportarActiveId.set(metaId);
    this.inlineAmount = null;
  }

  closeAportar(): void {
    this.aportarActiveId.set(null);
    this.inlineAmount = null;
  }

  submitAportar(meta: Meta): void {
    if (!this.canSubmitAportar(meta)) return;

    const amount = this.inlineAmount as number;
    const newAmount = meta.montoActual + amount;

    this.metasService.actualizarMonto(meta.id, newAmount).subscribe();
    this.closeAportar();
  }

  openRetirar(metaId: string): void {
    const meta = this.metasService.getMeta(metaId);
    if (meta && !this.canRetirar(meta)) {
      return;
    }

    this.aportarActiveId.set(null);
    this.retirarActiveId.set(metaId);
    this.inlineAmount = null;
  }

  closeRetirar(): void {
    this.retirarActiveId.set(null);
    this.inlineAmount = null;
  }

  submitRetirar(meta: Meta): void {
    if (!this.canSubmitRetirar(meta)) return;

    const amount = this.inlineAmount as number;
    const newAmount = meta.montoActual - amount;

    this.metasService.actualizarMonto(meta.id, newAmount).subscribe();
    this.closeRetirar();
  }

  // ── Helpers ────────────────────────────────────────────────

  getProgreso(meta: Meta): number {
    return this.metasService.getProgreso(meta);
  }

  getRestante(meta: Meta): number {
    return Math.max(meta.montoObjetivo - meta.montoActual, 0);
  }

  isMetaVencida(meta: Meta): boolean {
    return this.metasService.isMetaVencida(meta);
  }

  isMetaCompletada(meta: Meta): boolean {
    return meta.montoActual >= meta.montoObjetivo;
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }

  formatFecha(meta: Meta): string {
    if (!meta.fechaObjetivo) return 'Sin fecha';
    const date = new Date(meta.fechaObjetivo);
    const months = [
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Jul',
      'Ago',
      'Sep',
      'Oct',
      'Nov',
      'Dic',
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  }
}
