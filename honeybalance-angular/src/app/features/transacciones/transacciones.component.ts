import { Component, OnInit, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { ScrollingModule } from '@angular/cdk/scrolling';

import { AuthService } from '../../core/services/auth.service';
import { HbIconComponent } from '../../shared/components/icon/hb-icon.component';
import { ToastService } from '../../core/services/toast.service';
import { User } from '../../core/models/auth.models';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { TransaccionesStoreService } from './services/transacciones-store.service';
import {
  TransaccionResponseDto,
  TransaccionCreateDto,
  TransaccionUpdateDto,
} from '../../core/models/api-models';

/* ─── Constants ─── */
const CATEGORIAS: string[] = [
  'Alimentación',
  'Transporte',
  'Casa / Renta',
  'Entretenimiento',
  'Salud',
  'Ropa',
  'Educación',
  'Suscripciones',
  'Ahorro',
  'Deudas',
  'Freelance',
  'Nómina',
];

const CATEGORIAS_FILTRO = ['Todos', ...CATEGORIAS];

const CAT_ICON: Record<string, string> = {
  Alimentación: 'utensils',
  Transporte: 'car',
  'Casa / Renta': 'home',
  Entretenimiento: 'gamepad-2',
  Salud: 'heart-pulse',
  Ropa: 'shopping-bag',
  Educación: 'book-open',
  Suscripciones: 'smartphone',
  Ahorro: 'piggy-bank',
  Deudas: 'credit-card',
  Freelance: 'laptop',
  Nómina: 'building-2',
};

/* ─── Animations ─── */
const sectionEnter = trigger('sectionEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(12px)' }),
    animate(
      '{{ duration }}ms {{ delay }}ms ease-out',
      style({ opacity: 1, transform: 'translateY(0)' }),
    ),
  ], { params: { duration: 300, delay: 0 } }),
]);

const modalAnim = trigger('modalAnim', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.92) translateY(20px)' }),
    animate(
      '280ms cubic-bezier(0.34, 1.3, 0.64, 1)',
      style({ opacity: 1, transform: 'scale(1) translateY(0)' }),
    ),
  ]),
]);

/* ─── Component ─── */
@Component({
  selector: 'app-transacciones',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    ScrollingModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    HbIconComponent,
  ],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
  animations: [sectionEnter, modalAnim],
})
export class TransaccionesComponent implements OnInit {
  /* ── Services ── */
  private authService = inject(AuthService);
  private router = inject(Router);
  private layoutState = inject(LayoutStateService);
  private configService = inject(ConfiguracionesUsuarioService);
  private transaccionesStore = inject(TransaccionesStoreService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  user = signal<User | null>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos', icon: 'receipt', route: '/dashboard/transacciones' },
    { id: 'goals', label: 'Ahorro', icon: 'target', route: '/dashboard/ahorro' },
    { id: 'entornos', label: 'Entornos', icon: 'compass', route: '/dashboard/entornos' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  /* ── Data ── */
  lista = this.transaccionesStore.transacciones;
  loading = this.transaccionesStore.loading;
  saving = signal(false);

  /* ── Filters ── */
  search = signal('');
  catFiltro = signal('Todos');
  tipoFiltro = signal<'todos' | 'gasto' | 'ingreso'>('todos');

  /* ── Modal state ── */
  showAdd = signal(false);
  editItem = signal<TransaccionResponseDto | null>(null);
  editStep = signal(0);
  confirmDeleteId = signal<number | null>(null);

  /* ── Reactive forms ── */
  addForm!: FormGroup;
  editForm!: FormGroup;

  /* ── Constants exposed to template ── */
  readonly CATEGORIAS = CATEGORIAS;
  readonly CATEGORIAS_FILTRO = CATEGORIAS_FILTRO;

  /* ── Computed ── */
  filtered = computed(() => {
    const s = this.search().toLowerCase();
    const cat = this.catFiltro();
    const tipo = this.tipoFiltro();
    return this.lista()
      .filter((t) => t.nombre.toLowerCase().includes(s))
      .filter((t) => cat === 'Todos' || t.categoria === cat)
      .filter((t) => (tipo === 'todos' ? true : t.tipo === tipo));
  });

  totalGastos = computed(() =>
    this.filtered()
      .filter((t) => t.tipo === 'gasto')
      .reduce((a, t) => a + t.monto, 0),
  );
  totalIngresos = computed(() =>
    this.filtered()
      .filter((t) => t.tipo === 'ingreso')
      .reduce((a, t) => a + t.monto, 0),
  );
  diferencia = computed(() => this.totalIngresos() - this.totalGastos());

  /* ── Lifecycle ── */
  ngOnInit(): void {
    this.initAddForm();
    this.initEditForm();
    this.authService.getUser().subscribe({
      next: (user: any) => {
        this.user.set(user);
        if (!user) {
          this.router.navigate(['/']);
          return;
        }
        this.cargarTransacciones();
      },
      error: () => this.router.navigate(['/']),
    });
    const saved = this.configService.obtenerAvatar();
    if (saved) this.userAvatar.set(saved);
  }

  private cargarTransacciones(): void {
    this.transaccionesStore.loadAll().subscribe({
      error: () => this.toast.error('No se pudieron cargar las transacciones'),
    });
  }

  /* ── Sidebar handlers ── */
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
  onPhotoChanged(p: string): void {
    this.userAvatar.set(p);
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  }

  /* ── Filter actions ── */
  setSearch(v: string): void {
    this.search.set(v);
  }
  setCatFiltro(cat: string): void {
    this.catFiltro.set(cat);
  }
  setTipoFiltro(t: 'todos' | 'gasto' | 'ingreso'): void {
    this.tipoFiltro.set(t);
  }

  trackById(_: number, t: TransaccionResponseDto): number {
    return t.transaccionId;
  }

  /* ── Add ── */
  private initAddForm(): void {
    this.addForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      monto: [null, [Validators.required, Validators.min(0.01)]],
      tipo: ['gasto', Validators.required],
      categoria: ['Alimentación', Validators.required],
      fecha: ['', Validators.required],
    });
  }

  isAddFieldInvalid(field: string): boolean {
    const ctrl = this.addForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  openAdd(): void {
    this.addForm.reset({
      nombre: '',
      monto: null,
      tipo: 'gasto',
      categoria: 'Alimentación',
      fecha: this.getToday(),
    });
    this.showAdd.set(true);
    document.dispatchEvent(new CustomEvent('hb:movement-modal-opened'));
  }

  closeAdd(): void {
    this.showAdd.set(false);
  }

  handleAdd(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }

    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      this.toast.error('Sesión expirada. Inicia sesión de nuevo.');
      return;
    }

    const v = this.addForm.value;
    const dto: TransaccionCreateDto = {
      nombre: v.nombre.trim(),
      monto: Math.abs(parseFloat(v.monto)),
      tipo: v.tipo,
      fecha: v.fecha,
      categoria: v.categoria,
      usuarioId: userId,
    };

    this.saving.set(true);
    this.transaccionesStore.create(dto).subscribe({
      next: () => {
        this.closeAdd();
        this.saving.set(false);
        this.toast.success('Movimiento registrado');
      },
      error: () => {
        this.toast.error('Error al guardar el movimiento');
        this.saving.set(false);
      },
    });
  }

  /* ── Edit ── */
  private initEditForm(): void {
    this.editForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      monto: [null, [Validators.required, Validators.min(0.01)]],
      tipo: ['gasto', Validators.required],
      categoria: ['Alimentación', Validators.required],
      fecha: ['', Validators.required],
    });
  }

  isEditFieldInvalid(field: string): boolean {
    const ctrl = this.editForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  openEdit(t: TransaccionResponseDto): void {
    this.editForm.reset({
      nombre: t.nombre,
      monto: t.monto,
      tipo: t.tipo,
      categoria: t.categoria ?? 'Alimentación',
      fecha: t.fecha,
    });
    this.editStep.set(0);
    this.editItem.set(t);
  }

  closeEdit(): void {
    this.editItem.set(null);
  }

  nextEditStep(): void {
    const step1Fields = ['nombre', 'tipo'];
    step1Fields.forEach(f => this.editForm.get(f)?.markAsTouched());
    if (step1Fields.some(f => this.editForm.get(f)?.invalid)) return;
    this.editStep.set(1);
  }

  prevEditStep(): void {
    this.editStep.set(0);
  }

  handleEdit(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    const id = this.editItem()!.transaccionId;
    const v = this.editForm.value;
    const dto: TransaccionUpdateDto = {
      nombre: v.nombre.trim(),
      monto: Math.abs(parseFloat(v.monto)),
      tipo: v.tipo,
      categoria: v.categoria,
      fecha: v.fecha,
    };

    this.saving.set(true);
    this.transaccionesStore.update(id, dto).subscribe({
      next: () => {
        this.closeEdit();
        this.saving.set(false);
        this.toast.success('Movimiento actualizado');
      },
      error: () => {
        this.toast.error('Error al actualizar el movimiento');
        this.saving.set(false);
      },
    });
  }

  /* ── Delete ── */
  startDelete(id: number): void {
    this.confirmDeleteId.set(id);
  }
  cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }
  confirmDelete(id: number): void {
    this.transaccionesStore.remove(id).subscribe({
      next: () => {
        this.confirmDeleteId.set(null);
        this.toast.success('Movimiento eliminado');
      },
      error: () => {
        this.toast.error('Error al eliminar el movimiento');
        this.confirmDeleteId.set(null);
      },
    });
  }

  /* ── Utilities ── */
  getCatIcon(cat: string | undefined): string {
    return CAT_ICON[cat ?? ''] ?? 'dollar-sign';
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.abs(amount));
  }

  formatMontoDisplay(t: TransaccionResponseDto): string {
    const f = this.formatCurrency(t.monto);
    return t.tipo === 'ingreso' ? `+${f}` : `-${f}`;
  }

  private getToday(): string {
    return new Date().toISOString().split('T')[0];
  }
}
