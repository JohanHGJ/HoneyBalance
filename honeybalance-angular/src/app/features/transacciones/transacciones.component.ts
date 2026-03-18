import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideAngularModule } from 'lucide-angular';

import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { User } from '../../core/models/auth.models';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { fadeInUp } from '../../shared/animations';
import { TransaccionesService } from './services/transacciones.service';
import {
  TransaccionResponseDto,
  TransaccionCreateDto,
  TransaccionUpdateDto,
  TipoTransaccionBackend,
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
const pageChangeTrigger = trigger('pageChange', [
  transition('* => *', [
    style({ opacity: 0, transform: 'translateY(6px)' }),
    animate('180ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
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
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    LucideAngularModule,
  ],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
  animations: [fadeInUp, pageChangeTrigger, modalAnim],
})
export class TransaccionesComponent implements OnInit {
  /* ── Services ── */
  private authService = inject(AuthService);
  private router = inject(Router);
  private layoutState = inject(LayoutStateService);
  private configService = inject(ConfiguracionesUsuarioService);
  private transaccionesSvc = inject(TransaccionesService);
  private toast = inject(ToastService);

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
  lista = signal<TransaccionResponseDto[]>([]);
  loading = signal(false);
  saving = signal(false);

  /* ── Filters ── */
  search = signal('');
  catFiltro = signal('Todos');
  tipoFiltro = signal<'todos' | 'gasto' | 'ingreso'>('todos');
  page = signal(1);
  readonly PAGE_SIZE = 10;

  /* ── Modal state ── */
  showAdd = signal(false);
  editItem = signal<TransaccionResponseDto | null>(null);
  confirmDeleteId = signal<number | null>(null);

  /* ── Form data ── */
  addFormData: {
    nombre: string;
    monto: string;
    tipo: TipoTransaccionBackend;
    categoria: string;
    fecha: string;
  } = {
    nombre: '',
    monto: '',
    tipo: 'gasto',
    categoria: 'Alimentación',
    fecha: '',
  };
  addErrors: Record<string, string> = {};

  editFormData: {
    nombre: string;
    monto: string;
    tipo: TipoTransaccionBackend;
    categoria: string;
    fecha: string;
  } = {
    nombre: '',
    monto: '',
    tipo: 'gasto',
    categoria: '',
    fecha: '',
  };
  editErrors: Record<string, string> = {};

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

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.PAGE_SIZE)));
  safePage = computed(() => Math.min(this.page(), this.totalPages()));

  paginated = computed(() => {
    const start = (this.safePage() - 1) * this.PAGE_SIZE;
    return this.filtered().slice(start, start + this.PAGE_SIZE);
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

  paginationFrom = computed(() => (this.safePage() - 1) * this.PAGE_SIZE + 1);
  paginationTo = computed(() => Math.min(this.safePage() * this.PAGE_SIZE, this.filtered().length));

  pageNumbers = computed<(number | string)[]>(() => {
    const total = this.totalPages();
    const current = this.safePage();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const result: (number | string)[] = [1];
    if (current > 3) result.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) result.push(i);
    if (current < total - 2) result.push('...');
    result.push(total);
    return result;
  });

  /* ── Lifecycle ── */
  ngOnInit(): void {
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
    this.loading.set(true);
    this.transaccionesSvc.obtenerMisTransacciones().subscribe({
      next: (data) => {
        this.lista.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('No se pudieron cargar las transacciones');
        this.loading.set(false);
      },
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
  onUserClick(): void {
    this.router.navigate(['/dashboard/settings']);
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
    this.page.set(1);
  }
  setCatFiltro(cat: string): void {
    this.catFiltro.set(cat);
    this.page.set(1);
  }
  setTipoFiltro(t: 'todos' | 'gasto' | 'ingreso'): void {
    this.tipoFiltro.set(t);
    this.page.set(1);
  }
  goToPage(p: number): void {
    if (p >= 1 && p <= this.totalPages()) this.page.set(p);
  }
  prevPage(): void {
    this.goToPage(this.safePage() - 1);
  }
  nextPage(): void {
    this.goToPage(this.safePage() + 1);
  }

  /* ── Add ── */
  openAdd(): void {
    this.addFormData = {
      nombre: '',
      monto: '',
      tipo: 'gasto',
      categoria: 'Alimentación',
      fecha: this.getToday(),
    };
    this.addErrors = {};
    this.showAdd.set(true);
  }
  closeAdd(): void {
    this.showAdd.set(false);
    this.addErrors = {};
  }

  handleAdd(): void {
    this.addErrors = this.validateForm(this.addFormData);
    if (Object.keys(this.addErrors).length > 0) return;

    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      this.toast.error('Sesión expirada. Inicia sesión de nuevo.');
      return;
    }

    const dto: TransaccionCreateDto = {
      nombre: this.addFormData.nombre.trim(),
      monto: Math.abs(parseFloat(this.addFormData.monto)),
      tipo: this.addFormData.tipo,
      fecha: this.addFormData.fecha,
      categoria: this.addFormData.categoria,
      usuarioId: userId,
    };

    this.saving.set(true);
    this.transaccionesSvc.crear(dto).subscribe({
      next: (created) => {
        this.lista.update((l) => [created, ...l]);
        this.page.set(1);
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
  openEdit(t: TransaccionResponseDto): void {
    this.editFormData = {
      nombre: t.nombre,
      monto: String(t.monto),
      tipo: t.tipo,
      categoria: t.categoria ?? '',
      fecha: t.fecha,
    };
    this.editErrors = {};
    this.editItem.set(t);
  }
  closeEdit(): void {
    this.editItem.set(null);
    this.editErrors = {};
  }

  handleEdit(): void {
    this.editErrors = this.validateForm(this.editFormData);
    if (Object.keys(this.editErrors).length > 0) return;

    const id = this.editItem()!.transaccionId;
    const dto: TransaccionUpdateDto = {
      nombre: this.editFormData.nombre.trim(),
      monto: Math.abs(parseFloat(this.editFormData.monto)),
      tipo: this.editFormData.tipo,
      categoria: this.editFormData.categoria,
      fecha: this.editFormData.fecha,
    };

    this.saving.set(true);
    this.transaccionesSvc.actualizar(id, dto).subscribe({
      next: (updated) => {
        this.lista.update((l) => l.map((t) => (t.transaccionId !== id ? t : updated)));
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
    this.transaccionesSvc.eliminar(id).subscribe({
      next: () => {
        this.lista.update((l) => l.filter((t) => t.transaccionId !== id));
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

  private validateForm(form: {
    nombre: string;
    monto: string;
    categoria: string;
    fecha: string;
  }): Record<string, string> {
    const errors: Record<string, string> = {};
    const d = form.nombre.trim();
    if (!d) errors['nombre'] = 'Este campo es obligatorio';
    else if (d.length < 2) errors['nombre'] = 'Mínimo 2 caracteres';
    else if (d.length > 60) errors['nombre'] = 'Máximo 60 caracteres';

    const m = (form.monto ?? '').toString();
    if (!m) errors['monto'] = 'Este campo es obligatorio';
    else if (isNaN(parseFloat(m))) errors['monto'] = 'Debe ser un número válido';
    else if (parseFloat(m) === 0) errors['monto'] = 'El monto no puede ser cero';

    if (!form.categoria) errors['categoria'] = 'Este campo es obligatorio';
    if (!form.fecha) errors['fecha'] = 'Este campo es obligatorio';
    return errors;
  }
}
