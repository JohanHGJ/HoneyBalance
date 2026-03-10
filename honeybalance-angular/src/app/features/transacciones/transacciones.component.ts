import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideAngularModule } from 'lucide-angular';

import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/services/api.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { fadeInUp } from '../../shared/animations';

/* ─── Data model ─── */
export interface Transaccion {
  id: number;
  fecha: string;
  descripcion: string;
  monto: number;
  categoria: string;
}

/* ─── Constants ─── */
const CATEGORIAS: string[] = [
  'Alimentación', 'Transporte', 'Casa / Renta', 'Entretenimiento',
  'Salud', 'Ropa', 'Educación', 'Suscripciones',
  'Ahorro', 'Deudas', 'Freelance', 'Nómina',
];

const CATEGORIAS_FILTRO = ['Todos', ...CATEGORIAS];

const CAT_ICON: Record<string, string> = {
  'Alimentación':    'utensils',
  'Transporte':      'car',
  'Casa / Renta':    'home',
  'Entretenimiento': 'gamepad-2',
  'Salud':           'heart-pulse',
  'Ropa':            'shopping-bag',
  'Educación':       'book-open',
  'Suscripciones':   'smartphone',
  'Ahorro':          'piggy-bank',
  'Deudas':          'credit-card',
  'Freelance':       'laptop',
  'Nómina':          'building-2',
};

const MOCK_LISTA: Transaccion[] = [
  { id: 1,  fecha: '2026-02-22', descripcion: 'Super Walmart',        monto: -820,   categoria: 'Alimentación' },
  { id: 2,  fecha: '2026-02-21', descripcion: 'Nómina Empresa XYZ',   monto: 18500,  categoria: 'Nómina' },
  { id: 3,  fecha: '2026-02-20', descripcion: 'Gasolina Shell',       monto: -680,   categoria: 'Transporte' },
  { id: 4,  fecha: '2026-02-19', descripcion: 'Netflix + Spotify',    monto: -220,   categoria: 'Suscripciones' },
  { id: 5,  fecha: '2026-02-18', descripcion: 'Farmacia del Ahorro',  monto: -220,   categoria: 'Salud' },
  { id: 6,  fecha: '2026-02-17', descripcion: 'Cine con amigos',      monto: -380,   categoria: 'Entretenimiento' },
  { id: 7,  fecha: '2026-02-16', descripcion: 'Transferencia ahorro', monto: -1500,  categoria: 'Ahorro' },
  { id: 8,  fecha: '2026-02-15', descripcion: 'Ingreso freelance',    monto: 5200,   categoria: 'Freelance' },
  { id: 9,  fecha: '2026-02-14', descripcion: 'Comida La Especial',   monto: -340,   categoria: 'Alimentación' },
  { id: 10, fecha: '2026-02-13', descripcion: 'Uber / DiDi',          monto: -180,   categoria: 'Transporte' },
  { id: 11, fecha: '2026-02-12', descripcion: 'Ropa Zara',            monto: -390,   categoria: 'Ropa' },
  { id: 12, fecha: '2026-02-11', descripcion: 'Renta febrero',        monto: -7500,  categoria: 'Casa / Renta' },
  { id: 13, fecha: '2026-02-10', descripcion: 'Udemy cursos',         monto: -500,   categoria: 'Educación' },
  { id: 14, fecha: '2026-02-09', descripcion: 'Despensa Costco',      monto: -1240,  categoria: 'Alimentación' },
  { id: 15, fecha: '2026-02-08', descripcion: 'Pago mínimo tarjeta',  monto: -3000,  categoria: 'Deudas' },
];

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
      style({ opacity: 1, transform: 'scale(1) translateY(0)' })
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
  /* ── Auth & layout ── */
  private authService   = inject(AuthService);
  private router        = inject(Router);
  private layoutState   = inject(LayoutStateService);
  private configService = inject(ConfiguracionesUsuarioService);

  user             = signal<User | null>(null);
  userAvatar       = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  sidebarItems: SidebarItem[] = [
    { id: 'overview',     label: 'Dashboard',     icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos',    icon: 'receipt',          route: '/dashboard/transacciones' },
    { id: 'templates',    label: 'Plantillas',    icon: 'file-text',        route: '/dashboard/templates' },
    { id: 'goals',        label: 'Metas',         icon: 'target',           route: '/dashboard/metas' },
    { id: 'settings',     label: 'Configuración', icon: 'settings',         route: '/dashboard/settings' },
  ];

  /* ── Data ── */
  lista = signal<Transaccion[]>([...MOCK_LISTA]);

  /* ── Filters ── */
  search     = signal('');
  catFiltro  = signal('Todos');
  tipoFiltro = signal<'todos' | 'gasto' | 'ingreso'>('todos');
  page       = signal(1);
  readonly PAGE_SIZE = 10;

  /* ── Modal state ── */
  showAdd         = signal(false);
  editItem        = signal<Transaccion | null>(null);
  confirmDeleteId = signal<number | null>(null);

  /* ── Form data (plain objects for ngModel) ── */
  addFormData: { descripcion: string; monto: string; categoria: string; fecha: string } =
    { descripcion: '', monto: '', categoria: 'Alimentación', fecha: '' };
  addErrors: Record<string, string> = {};

  editFormData: { descripcion: string; monto: string; categoria: string; fecha: string } =
    { descripcion: '', monto: '', categoria: '', fecha: '' };
  editErrors: Record<string, string> = {};

  /* ── Constants exposed to template ── */
  readonly CATEGORIAS        = CATEGORIAS;
  readonly CATEGORIAS_FILTRO = CATEGORIAS_FILTRO;

  /* ── Computed ── */
  filtered = computed(() => {
    const s    = this.search().toLowerCase();
    const cat  = this.catFiltro();
    const tipo = this.tipoFiltro();
    return this.lista()
      .filter(t => t.descripcion.toLowerCase().includes(s))
      .filter(t => cat === 'Todos' || t.categoria === cat)
      .filter(t =>
        tipo === 'todos'  ? true :
        tipo === 'gasto'  ? t.monto < 0 :
                            t.monto > 0
      );
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.PAGE_SIZE)));
  safePage   = computed(() => Math.min(this.page(), this.totalPages()));

  paginated = computed(() => {
    const start = (this.safePage() - 1) * this.PAGE_SIZE;
    return this.filtered().slice(start, start + this.PAGE_SIZE);
  });

  totalGastos   = computed(() =>
    this.filtered().filter(t => t.monto < 0).reduce((a, t) => a + Math.abs(t.monto), 0)
  );
  totalIngresos = computed(() =>
    this.filtered().filter(t => t.monto > 0).reduce((a, t) => a + t.monto, 0)
  );
  diferencia    = computed(() => this.totalIngresos() - this.totalGastos());

  paginationFrom = computed(() => (this.safePage() - 1) * this.PAGE_SIZE + 1);
  paginationTo   = computed(() =>
    Math.min(this.safePage() * this.PAGE_SIZE, this.filtered().length)
  );

  pageNumbers = computed<(number | string)[]>(() => {
    const total   = this.totalPages();
    const current = this.safePage();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const result: (number | string)[] = [1];
    if (current > 3) result.push('...');
    const start = Math.max(2, current - 1);
    const end   = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) result.push(i);
    if (current < total - 2) result.push('...');
    result.push(total);
    return result;
  });

  /* ── Lifecycle ── */
  ngOnInit(): void {
    this.authService.getUser().subscribe({
      next: (user: any) => { this.user.set(user); if (!user) this.router.navigate(['/']); },
      error: () => this.router.navigate(['/'])
    });
    const saved = this.configService.obtenerAvatar();
    if (saved) this.userAvatar.set(saved);
  }

  /* ── Sidebar handlers ── */
  onSidebarToggle(collapsed: boolean): void { this.layoutState.toggle(collapsed); }
  onLogout(): void { this.authService.logout(); this.router.navigate(['/']); }
  onUserClick(): void       { this.router.navigate(['/dashboard/settings']); }
  onThemeClick(): void      {}
  onLanguageClick(): void   {}
  onNotificationsClick(): void {}
  onPhotoChanged(p: string): void { this.userAvatar.set(p); }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  }

  /* ── Filter actions ── */
  setSearch(v: string): void                          { this.search.set(v);    this.page.set(1); }
  setCatFiltro(cat: string): void                     { this.catFiltro.set(cat); this.page.set(1); }
  setTipoFiltro(t: 'todos' | 'gasto' | 'ingreso'): void { this.tipoFiltro.set(t); this.page.set(1); }
  goToPage(p: number): void { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }
  prevPage(): void           { this.goToPage(this.safePage() - 1); }
  nextPage(): void           { this.goToPage(this.safePage() + 1); }

  /* ── Add ── */
  openAdd(): void {
    this.addFormData = { descripcion: '', monto: '', categoria: 'Alimentación', fecha: this.getToday() };
    this.addErrors   = {};
    this.showAdd.set(true);
  }
  closeAdd(): void { this.showAdd.set(false); this.addErrors = {}; }

  handleAdd(): void {
    this.addErrors = this.validateForm(this.addFormData);
    if (Object.keys(this.addErrors).length > 0) return;
    this.lista.update(l => [{
      id:          Date.now(),
      fecha:       this.addFormData.fecha,
      descripcion: this.addFormData.descripcion.trim(),
      monto:       parseFloat(this.addFormData.monto),
      categoria:   this.addFormData.categoria,
    }, ...l]);
    this.page.set(1);
    this.closeAdd();
  }

  /* ── Edit ── */
  openEdit(t: Transaccion): void {
    this.editFormData = {
      descripcion: t.descripcion,
      monto:       String(t.monto),
      categoria:   t.categoria,
      fecha:       t.fecha,
    };
    this.editErrors = {};
    this.editItem.set(t);
  }
  closeEdit(): void { this.editItem.set(null); this.editErrors = {}; }

  handleEdit(): void {
    this.editErrors = this.validateForm(this.editFormData);
    if (Object.keys(this.editErrors).length > 0) return;
    const id = this.editItem()!.id;
    this.lista.update(l => l.map(t =>
      t.id !== id ? t : {
        ...t,
        descripcion: this.editFormData.descripcion.trim(),
        monto:       parseFloat(this.editFormData.monto),
        categoria:   this.editFormData.categoria,
        fecha:       this.editFormData.fecha,
      }
    ));
    this.closeEdit();
  }

  /* ── Delete ── */
  startDelete(id: number): void   { this.confirmDeleteId.set(id); }
  cancelDelete(): void            { this.confirmDeleteId.set(null); }
  confirmDelete(id: number): void {
    this.lista.update(l => l.filter(t => t.id !== id));
    this.confirmDeleteId.set(null);
  }

  /* ── Utilities ── */
  getCatIcon(cat: string): string { return CAT_ICON[cat] ?? 'dollar-sign'; }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN',
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(Math.abs(amount));
  }

  formatMontoDisplay(t: Transaccion): string {
    const f = this.formatCurrency(t.monto);
    return t.monto > 0 ? `+${f}` : `-${f}`;
  }

  private getToday(): string { return new Date().toISOString().split('T')[0]; }

  private validateForm(
    form: { descripcion: string; monto: string; categoria: string; fecha: string }
  ): Record<string, string> {
    const errors: Record<string, string> = {};
    const d = form.descripcion.trim();
    if      (!d)           errors['descripcion'] = 'Este campo es obligatorio';
    else if (d.length < 2) errors['descripcion'] = 'Mínimo 2 caracteres';
    else if (d.length > 60)errors['descripcion'] = 'Máximo 60 caracteres';

    const m = (form.monto ?? '').toString();
    if      (!m)                   errors['monto'] = 'Este campo es obligatorio';
    else if (isNaN(parseFloat(m))) errors['monto'] = 'Debe ser un número válido';
    else if (parseFloat(m) === 0)  errors['monto'] = 'El monto no puede ser cero';

    if (!form.categoria) errors['categoria'] = 'Este campo es obligatorio';
    if (!form.fecha)     errors['fecha']     = 'Este campo es obligatorio';
    return errors;
  }
}
