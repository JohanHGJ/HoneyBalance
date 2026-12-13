import { Component, OnInit, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';

import { AuthService } from '../../core/services/auth.service';
import { HbIconComponent } from '../../shared/components/icon/hb-icon.component';
import { CurrencyInputDirective } from '../entornos-personales/directives/currency-input.directive';
import { FormatoReporte, ReportesService } from '../../core/services/reportes.service';
import { fechaEnRango, MONTO_MAX } from '../../shared/validators/fecha.validator';
import { ToastService } from '../../core/services/toast.service';
import { StoredUser } from '../../core/models/auth.models';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { TransaccionesStoreService } from './services/transacciones-store.service';
import { ColaMovimientosService } from './services/cola-movimientos.service';
import { ErrorEscaner, EscanerReciboService } from './escaner/escaner-recibo.service';
import { ReciboLeido } from './escaner/interpretar-recibo';
import {
  TransaccionResponseDto,
  TransaccionCreateDto,
  TransaccionUpdateDto,
} from '../../core/models/api-models';

/* Constantes */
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

/* Animaciones */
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

/* Componente */
@Component({
  selector: 'app-transacciones',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    HbIconComponent,
    CurrencyInputDirective,
  ],
  templateUrl: './transacciones.component.html',
  styleUrl: './transacciones.component.scss',
  animations: [sectionEnter, modalAnim],
})
export class TransaccionesComponent implements OnInit {
  /* Servicios */
  private authService = inject(AuthService);
  private router = inject(Router);
  private layoutState = inject(LayoutStateService);
  private configService = inject(ConfiguracionesUsuarioService);
  private prefs = inject(UserPreferencesService);
  private transaccionesStore = inject(TransaccionesStoreService);
  private cola = inject(ColaMovimientosService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private escaner = inject(EscanerReciboService);
  protected readonly reportes = inject(ReportesService);

  exportar(formato: FormatoReporte): Promise<void> {
    const anio = new Date().getFullYear();
    return this.reportes.descargar('transacciones', formato, { desde: `${anio}-01-01`, hasta: `${anio}-12-31` });
  }

  user = signal<StoredUser | null>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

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
    const u = this.user();
    return u?.rol === 'SuperAdmin' || u?.rol === 'Administrador'
      ? [...this.BASE_SIDEBAR_ITEMS, this.ADMIN_SIDEBAR_ITEM]
      : this.BASE_SIDEBAR_ITEMS;
  });

  /* Datos */
  lista = this.transaccionesStore.transacciones;
  loading = this.transaccionesStore.loading;
  saving = signal(false);

  /* Filtros */
  search = signal('');
  catFiltro = signal('Todos');
  tipoFiltro = signal<'todos' | 'gasto' | 'ingreso'>('todos');

  /* Estado de modales */
  showAdd = signal(false);
  editItem = signal<TransaccionResponseDto | null>(null);
  editStep = signal(0);
  confirmDeleteId = signal<number | null>(null);
  confirmarDescarteId = signal<string | null>(null);
  escaneando = signal(false);
  leido = signal<ReciboLeido | null>(null);

  /* Formularios reactivos */
  addForm!: FormGroup;
  editForm!: FormGroup;

  /* Constantes expuestas a la plantilla */
  readonly CATEGORIAS = CATEGORIAS;
  readonly CATEGORIAS_FILTRO = CATEGORIAS_FILTRO;
  readonly ITEMS_PER_PAGE = 10;

  /* Paginación */
  currentPage  = signal<number>(1);
  animationKey = signal<string>('init');

  /* Computed */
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

  totalPages     = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.ITEMS_PER_PAGE)));
  startIndex     = computed(() => (this.currentPage() - 1) * this.ITEMS_PER_PAGE);
  endIndex       = computed(() => this.startIndex() + this.ITEMS_PER_PAGE);
  paginatedItems = computed(() => this.filtered().slice(this.startIndex(), this.endIndex()));
  pageNumbers    = computed(() => this.getPageNumbers(this.currentPage(), this.totalPages()));

  /** Movimientos guardados sin conexión que aún no llegan al servidor; no entran en los totales. */
  pendientes = computed(() => {
    const s = this.search().toLowerCase();
    const cat = this.catFiltro();
    const tipo = this.tipoFiltro();
    return this.cola
      .pendientes()
      .filter((p) => p.dto.nombre.toLowerCase().includes(s))
      .filter((p) => cat === 'Todos' || p.dto.categoria === cat)
      .filter((p) => tipo === 'todos' || p.dto.tipo === tipo);
  });

  /* Ciclo de vida */
  ngOnInit(): void {
    this.initAddForm();
    this.initEditForm();
    this.authService.getUser().subscribe({
      next: (user) => {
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
      next: () => void this.cola.enviar(),
      error: () => this.toast.error('No se pudieron cargar las transacciones'),
    });
  }

  /* Handlers del sidebar */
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

  /* Acciones de filtros */
  setSearch(v: string): void {
    this.search.set(v);
    this.currentPage.set(1);
  }
  setCatFiltro(cat: string): void {
    this.catFiltro.set(cat);
    this.currentPage.set(1);
  }
  setTipoFiltro(t: 'todos' | 'gasto' | 'ingreso'): void {
    this.tipoFiltro.set(t);
    this.currentPage.set(1);
  }

  trackById(_: number, t: TransaccionResponseDto): number {
    return t.transaccionId;
  }

  /* Agregar */
  private initAddForm(): void {
    this.addForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      monto: [null, [Validators.required, Validators.min(0.01), Validators.max(MONTO_MAX)]],
      tipo: ['gasto', Validators.required],
      categoria: ['Alimentación', Validators.required],
      fecha: ['', [Validators.required, fechaEnRango]],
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
    this.leido.set(null);
    this.showAdd.set(true);
    document.dispatchEvent(new CustomEvent('hb:movement-modal-opened'));
  }

  closeAdd(): void {
    this.showAdd.set(false);
  }

  /** Lee la foto en el dispositivo y abre el formulario con lo encontrado para que el usuario lo confirme. */
  async escanear(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo || this.escaneando()) return;

    this.escaneando.set(true);
    try {
      const recibo = await this.escaner.leer(archivo);
      this.openAdd();
      this.addForm.patchValue({
        nombre: recibo.comercio ?? '',
        monto: recibo.total ?? null,
        categoria: recibo.categoria ?? 'Alimentación',
        fecha: recibo.fecha ?? this.getToday(),
      });
      const algoLeido = recibo.total != null || !!recibo.comercio || !!recibo.fecha;
      if (algoLeido) this.leido.set(recibo);
      if (!algoLeido) this.toast.info('No se encontraron datos en la foto. Revisa que esté derecha y nítida, o llena el gasto a mano.', 'Escáner');
      else if (recibo.total == null) this.toast.info('No se encontró el monto. Complétalo a mano.', 'Foto leída');
    } catch (error) {
      console.error('[Escaner] No se pudo leer la foto:', error);
      const mensajes: Record<string, string> = {
        imagen: 'Ese archivo no se pudo abrir como foto. Prueba con una captura de pantalla o una foto en JPG.',
        motor: 'No se pudo cargar el lector. Revisa tu conexión e intenta de nuevo.',
        tiempo: 'La lectura tardó demasiado. Intenta de nuevo con mejor conexión.',
      };
      const mensaje = (error instanceof ErrorEscaner && mensajes[error.fallo]) || 'No se pudo leer la foto. Intenta con más luz y el recibo completo.';
      // El gasto siempre se puede registrar: el formulario queda abierto para llenarlo a mano.
      this.openAdd();
      this.toast.warning(`${mensaje} Mientras tanto puedes llenar el gasto a mano.`, 'Escáner');
    } finally {
      this.escaneando.set(false);
    }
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

    if (!navigator.onLine) {
      this.guardarPendiente(dto, null);
      return;
    }

    this.saving.set(true);
    this.transaccionesStore.create(dto).subscribe({
      next: () => {
        this.closeAdd();
        this.saving.set(false);
        this.toast.success('Movimiento registrado');
      },
      error: (err) => {
        this.saving.set(false);
        if (err?.status !== 0) {
          this.toast.error('Error al guardar el movimiento');
          return;
        }
        // Sin respuesta no se sabe si el servidor lo recibió: se anota el mayor id conocido para
        // reconocerlo después y no duplicarlo. Con la lista vacía no hay con qué comparar.
        const ids = this.lista().map((t) => t.transaccionId);
        this.guardarPendiente(dto, ids.length ? Math.max(...ids) : null);
      },
    });
  }

  private guardarPendiente(dto: TransaccionCreateDto, ultimoId: number | null): void {
    this.cola.encolar(dto, ultimoId);
    this.closeAdd();
    this.currentPage.set(1);
    this.toast.info('Se enviará solo cuando vuelva la conexión.', 'Guardado en este dispositivo');
  }

  descartarPendiente(idCliente: string): void {
    this.cola.descartar(idCliente);
    this.confirmarDescarteId.set(null);
    this.toast.info('Movimiento pendiente descartado');
  }

  /* Editar */
  private initEditForm(): void {
    this.editForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      monto: [null, [Validators.required, Validators.min(0.01), Validators.max(MONTO_MAX)]],
      tipo: ['gasto', Validators.required],
      categoria: ['Alimentación', Validators.required],
      fecha: ['', [Validators.required, fechaEnRango]],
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

  /* Eliminar */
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

  /* Paginación */
  getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    if (currentPage <= 3)                   pages.push(1, 2, 3, 4, '...', totalPages);
    else if (currentPage >= totalPages - 2) pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    else                                    pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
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

  isEllipsis(page: number | string): boolean { return page === '...'; }

  min(a: number, b: number): number { return Math.min(a, b); }

  /* Utilidades */
  getCatIcon(cat: string | undefined): string {
    return CAT_ICON[cat ?? ''] ?? 'dollar-sign';
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(Math.abs(amount));
  }

  formatMontoDisplay(t: Pick<TransaccionResponseDto, 'monto' | 'tipo'>): string {
    const f = this.formatCurrency(t.monto);
    return t.tipo === 'ingreso' ? `+${f}` : `-${f}`;
  }

  private getToday(): string {
    return new Date().toISOString().split('T')[0];
  }
}
