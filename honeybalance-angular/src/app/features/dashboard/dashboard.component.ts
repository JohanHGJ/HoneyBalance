import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/services/api.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import {
  StatsCardComponent,
  StatsCardData,
} from '../../shared/components/dashboard/stats-card/stats-card.component';
import {
  TransactionItemComponent,
  Transaction,
} from '../../shared/components/dashboard/transaction-item/transaction-item.component';
import { Goal } from '../../shared/components/dashboard/goal-item/goal-item.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { FormsModule } from '@angular/forms';
import { EstadisticasService } from '../../core/services/estadisticas.service';
import { TransaccionesService } from '../transacciones/services/transacciones.service';
import { MetasService } from '../metas/services/metas.service';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { MatSelectModule } from '@angular/material/select';
import { fadeInUp, staggerFadeIn, progressBarExpense, progressBarGoal } from '../../shared/animations';
import { EvolutionChartComponent } from '../../shared/components/ui/evolution-chart/evolution-chart.component';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { FabComponent } from '../../shared/components/ui/fab/fab.component';
import { trigger, transition, style, animate } from '@angular/animations';

const contentFade = trigger('contentFade', [
  // Fires when the dashboard section is first loaded
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(10px)' }),
    animate('350ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  // Prevent Angular from playing any animation when the component is destroyed
  transition(':leave', [
    animate('1ms', style({ opacity: 1 })),
  ]),
  // Fires when the user selects a different date
  transition('* => *', [
    style({ opacity: 0, transform: 'translateY(8px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    StatsCardComponent,
    TransactionItemComponent,
    MatSelectModule,
    FormsModule,
    EvolutionChartComponent,
    FabComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  animations: [fadeInUp, staggerFadeIn, progressBarExpense, progressBarGoal, contentFade],
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private estadisticasService = inject(EstadisticasService);
  private transaccionesService = inject(TransaccionesService);
  private metasService = inject(MetasService);
  prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);

  user = signal<User | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;
  userAvatar = signal<string | null>(null);

  // =====================================
  // FILTROS DE PERIODO
  // =====================================
  readonly months = [
    { value: 0, label: 'Todos' },
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' },
  ];

  selectedMonth = signal<number>(new Date().getMonth() + 1);
  selectedYear = signal<number>(new Date().getFullYear());

  // =====================================
  // NUEVAS CARACTERÍSTICAS DEL DASHBOARD
  // =====================================

  /** Tipo de gráfica seleccionado (línea, área, barras) */
  chartType = signal<'line' | 'area' | 'bar'>('area');

  /** Fecha formateada para el selector (Ej: "Febrero 2026") */
  selectedDateLabel = computed(() => {
    const month = this.months.find(m => m.value === this.selectedMonth());
    return `${month?.label || 'Mes'} ${this.selectedYear()}`;
  });

  /** Total de transacciones en el periodo */
  totalTransactions = computed(() => {
    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    const mes = this.selectedMonth();
    const anio = this.selectedYear();

    return transacciones.filter((t) => {
      if (!t.fecha) return false;
      const fecha = new Date(t.fecha);
      const yearMatch = fecha.getFullYear() === anio;
      const monthMatch = mes === 0 || fecha.getMonth() + 1 === mes;
      return yearMatch && monthMatch;
    }).length;
  });

  /** Promedio por día */
  averagePerDay = computed(() => {
    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    const mes = this.selectedMonth();
    const anio = this.selectedYear();

    const filtradas = transacciones.filter((t) => {
      if (!t.fecha) return false;
      const fecha = new Date(t.fecha);
      const yearMatch = fecha.getFullYear() === anio;
      const monthMatch = mes === 0 || fecha.getMonth() + 1 === mes;
      return yearMatch && monthMatch;
    });

    const total = filtradas.reduce((sum, t) => sum + Math.abs(t.monto || 0), 0);
    const daysInMonth = mes === 0 ? 365 : new Date(anio, mes, 0).getDate();

    return daysInMonth > 0 ? total / daysInMonth : 0;
  });

  /** Metas completadas */
  completedGoals = computed(() => {
    const metas = this.metasService.metas();
    const completed = metas.filter(m => m.completada || m.montoActual >= m.montoObjetivo).length;
    const total = metas.length;
    return { completed, total };
  });

  /** Total ahorrado en metas */
  totalSaved = computed(() => {
    const metas = this.metasService.metas();
    return metas.reduce((sum, m) => sum + (m.montoActual || 0), 0);
  });

  /** Promedio del balance en evolutionData */
  averageBalance = computed(() => {
    const sum = this.evolutionData.reduce((acc, d) => acc + d.balance, 0);
    return sum / this.evolutionData.length;
  });

  /** Comparación con mes anterior (%) */
  vsLastMonth = signal<number>(8.5);

  /** Estado del menú FAB */
  fabMenuOpen = signal<boolean>(false);

  /** Clave de animación — se incrementa sólo cuando el usuario cambia la fecha */
  animationKey = signal<number>(0);

  /** Estado del dropdown de selector de fecha */
  dateDropdownOpen = signal<boolean>(false);

  /** Estado de carga al cambiar fecha */
  loadingDateChange = signal<boolean>(false);

  /** Estado para mostrar comparación con mes anterior */
  showComparison = signal<boolean>(false);

  /** Estado para mostrar línea de promedio */
  showAverage = signal<boolean>(false);

  /** Estado para mostrar valores en las barras */
  showValues = signal<boolean>(false);

  /** Verifica si estamos viendo el mes actual */
  isCurrentMonth = computed(() => {
    const now = new Date();
    return this.selectedMonth() === (now.getMonth() + 1) && this.selectedYear() === now.getFullYear();
  });

  /** Micro-insight dinámico según contexto */
  microInsight = computed(() => {
    const transactions = this.totalTransactions();
    const vsLast = this.vsLastMonth();

    // Si es mes histórico
    if (!this.isCurrentMonth()) {
      const month = this.months.find(m => m.value === this.selectedMonth());
      return `Viendo datos de ${month?.label || 'Mes'} ${this.selectedYear()}`;
    }

    // Si es mes actual
    if (vsLast > 0) {
      return `Tu balance creció +${vsLast.toFixed(1)}% este mes`;
    } else if (vsLast < 0) {
      return `Tu balance bajó ${vsLast.toFixed(1)}% este mes`;
    } else {
      return `Has registrado ${transactions} transacciones`;
    }
  });

  /** Años disponibles basados en las transacciones */
  availableYears = computed<number[]>(() => {
    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    const years = new Set<number>();
    const currentYear = new Date().getFullYear();
    years.add(currentYear);

    transacciones.forEach((t) => {
      if (t.fecha) {
        const year = new Date(t.fecha).getFullYear();
        if (!isNaN(year)) years.add(year);
      }
    });

    return Array.from(years).sort((a, b) => b - a);
  });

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

  // =====================================
  // DATOS REACTIVOS DESDE TransaccionesService
  // =====================================

  /** Nombre de la moneda actual para mostrar en UI */
  currencyName = computed(() => this.prefs.currencyName());

  /** Stats cards conectadas a datos reales del TransaccionesService, filtradas por periodo */
  statsCards = computed<StatsCardData[]>(() => {
    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    const mes = this.selectedMonth();
    const anio = this.selectedYear();
    const moneda = this.prefs.currencyName();

    // Filtrar transacciones por periodo seleccionado
    const filtradas = transacciones.filter((t) => {
      if (!t.fecha) return false;
      const fecha = new Date(t.fecha);
      const yearMatch = fecha.getFullYear() === anio;
      const monthMatch = mes === 0 || fecha.getMonth() + 1 === mes;
      return yearMatch && monthMatch;
    });

    // Calcular totales filtrados
    const ingresos = filtradas
      .filter((t) => t.tipo === 'ingreso')
      .reduce((sum, t) => sum + (t.monto || 0), 0);
    const gastos = filtradas
      .filter((t) => t.tipo === 'gasto')
      .reduce((sum, t) => sum + (t.monto || 0), 0);
    const balance = ingresos - gastos;

    // Calcular ahorros acumulados y metas completadas
    const ahorros = this.totalSaved();
    const metasInfo = this.completedGoals();
    const metasText = `${metasInfo.completed}/${metasInfo.total} metas alcanzadas`;

    return [
      {
        title: 'Ingresos Mensuales',
        value: this.prefs.formatCurrency(ingresos),
        icon: 'trending-up',
        color: '#6B9B6E',
        trend: 12.5,
        trendUp: true,
        clickable: true,
      },
      {
        title: 'Gastos Mensuales',
        value: this.prefs.formatCurrency(gastos),
        icon: 'trending-down',
        color: '#CC6B6B',
        trend: -5.2,
        trendUp: false,
        clickable: true,
      },
      {
        title: 'Balance Total',
        value: this.prefs.formatCurrency(balance),
        icon: 'wallet',
        color: '#C4A574',
        trend: 8.5,
        trendUp: true,
        clickable: true,
      },
      {
        title: 'Ahorros Acumulados',
        value: this.prefs.formatCurrency(ahorros),
        icon: 'piggy-bank',
        color: '#4A9EFF',
        trend: metasText,
        trendUp: true,
        clickable: true,
      },
    ];
  });

  /** Transacciones recientes desde el servicio (últimas 5) */
  recentTransactions = computed<Transaction[]>(() => {
    return this.transaccionesService.ultimasTransacciones().map((t, index) => ({
      id: index + 1,
      descripcion: t.nombre,
      monto: t.monto,
      tipo: t.tipo,
      fecha: t.fecha,
      categoria: t.categoria || 'Sin categoría',
    }));
  });

  /** Metas de ahorro desde el servicio (últimas 3) */
  savingsGoals = computed<Goal[]>(() => {
    return this.metasService
      .metas()
      .slice(0, 3)
      .map((meta, index) => ({
        id: index + 1,
        nombre: meta.nombre,
        montoObjetivo: meta.montoObjetivo,
        montoActual: meta.montoActual,
        color: meta.color,
      }));
  });

  /** Distribución de gastos por categoría */
  expenseDistribution = computed(() => {
    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    const mes = this.selectedMonth();
    const anio = this.selectedYear();

    // Filtrar solo gastos del periodo seleccionado
    const gastos = transacciones.filter((t) => {
      if (t.tipo !== 'gasto' || !t.fecha) return false;
      const fecha = new Date(t.fecha);
      const yearMatch = fecha.getFullYear() === anio;
      const monthMatch = mes === 0 || fecha.getMonth() + 1 === mes;
      return yearMatch && monthMatch;
    });

    // Calcular total de gastos
    const totalGastos = gastos.reduce((sum, t) => sum + (t.monto || 0), 0);

    // Agrupar por categoría
    const categorias = new Map<string, number>();
    gastos.forEach((t) => {
      const cat = t.categoria || 'Otros';
      categorias.set(cat, (categorias.get(cat) || 0) + (t.monto || 0));
    });

    // Convertir a array con porcentajes y colores
    const coloresCategorias: Record<string, string> = {
      'Alimentación': '#EF4444',
      'Transporte': '#F59E0B',
      'Entretenimiento': '#A855F7',
      'Servicios': '#3B82F6',
      'Otros': '#6B7280',
    };

    return Array.from(categorias.entries())
      .map(([categoria, monto]) => ({
        categoria,
        monto,
        porcentaje: totalGastos > 0 ? (monto / totalGastos) * 100 : 0,
        color: coloresCategorias[categoria] || '#6B7280',
      }))
      .sort((a, b) => b.monto - a.monto);
  });

  ngOnInit(): void {
    // Obtener el usuario actual
    this.authService.getUser().subscribe({
      next: (user: any) => {
        this.user.set(user);
        if (!user) {
          // Si no hay usuario, redirigir al home
          this.router.navigate(['/']);
        }
      },
      error: () => {
        // En caso de error, redirigir al home
        this.router.navigate(['/']);
      },
    });

    // Cargar avatar del usuario
    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }

    // Cargar datos del dashboard (gráficas)
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      return;
    }

    const now = new Date();
    const year = now.getFullYear();

    // Gráfica 1: Ingresos vs Gastos (línea)
    this.loadIngresosVsGastos(userId, year);

    // Gráfica por categorías eliminada (dependía de plantillas)
  }

  onSidebarToggle(collapsed: boolean): void {
    this.layoutState.toggle(collapsed);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.toast.success('Foto de perfil actualizada');
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  // ==============================
  // Métodos para nuevas características
  // ==============================

  setChartType(type: 'line' | 'area' | 'bar'): void {
    this.chartType.set(type);
    this.updateChartOptions();
  }

  // Actualizar opciones de la gráfica según el tipo
  updateChartOptions(): void {
    // TODO: Implement Chart.js options update during migration
    // Temporarily disabled to allow build to pass
  }

  toggleCompareMonths(): void {
    this.showComparison.set(!this.showComparison());
  }

  toggleAverage(): void {
    this.showAverage.set(!this.showAverage());
  }

  toggleValues(): void {
    this.showValues.set(!this.showValues());
    this.updateChartOptions();
  }

  openCreateModal(): void {
    // Método para abrir el modal de creación (se implementará después)
    this.toast.success('Función de creación próximamente');
  }

  // Handlers del header estático
  onThemeClick(): void {
    // Solo visual por ahora
    console.log('Theme clicked');
  }

  onLanguageClick(): void {
    // Solo visual por ahora
    console.log('Language clicked');
  }

  onNotificationsClick(): void {
    // Solo visual por ahora
    console.log('Notifications clicked');
  }

  onUserClick(): void {
    // Redirigir a configuración o mostrar menú
    this.router.navigate(['/dashboard/settings']);
  }

  // ==============================
  // FAB Menu
  // ==============================

  toggleFabMenu(): void {
    this.fabMenuOpen.set(!this.fabMenuOpen());
  }

  onFabNavigate(id: string): void {
    switch (id) {
      case 'transaction': this.router.navigate(['/dashboard/transacciones']); break;
      case 'template':    this.router.navigate(['/dashboard/templates']);     break;
      case 'goal':        this.router.navigate(['/dashboard/metas']);         break;
      case 'report':      this.toast.info('Función de reportes próximamente'); break;
    }
  }

  createTransaction(): void {
    this.fabMenuOpen.set(false);
    this.router.navigate(['/dashboard/transacciones']);
  }

  createTemplate(): void {
    this.fabMenuOpen.set(false);
    this.router.navigate(['/dashboard/templates']);
  }

  createGoal(): void {
    this.fabMenuOpen.set(false);
    this.router.navigate(['/dashboard/metas']);
  }

  generateReport(): void {
    this.fabMenuOpen.set(false);
    this.toast.info('Función de reportes próximamente');
  }

  // ==============================
  // Date Selector Dropdown
  // ==============================

  toggleDateDropdown(): void {
    this.dateDropdownOpen.set(!this.dateDropdownOpen());
  }

  closeDateDropdown(): void {
    this.dateDropdownOpen.set(false);
  }

  selectMonth(monthValue: number): void {
    if (this.isFutureMonth(monthValue, this.selectedYear())) {
      return; // No permitir seleccionar meses futuros
    }

    // Activar estado de carga
    this.loadingDateChange.set(true);

    // Cambiar el mes
    this.selectedMonth.set(monthValue);

    // Incrementar clave de animación para re-disparar contentFade
    this.animationKey.update(k => k + 1);

    // Simular delay de carga (400ms)
    setTimeout(() => {
      this.loadingDateChange.set(false);
      this.closeDateDropdown();
    }, 400);
  }

  getMonthActivity(monthValue: number, year: number): number {
    if (monthValue === 0) return 0; // "Todos" no tiene actividad

    const transacciones = this.transaccionesService.transaccionesOrdenadas();
    return transacciones.filter(t => {
      if (!t.fecha) return false;
      const fecha = new Date(t.fecha);
      return fecha.getFullYear() === year && fecha.getMonth() + 1 === monthValue;
    }).length;
  }

  getActivityLevel(activity: number): 'high' | 'medium' | 'low' | 'none' {
    if (activity === 0) return 'none';
    if (activity >= 10) return 'high';
    if (activity >= 5) return 'medium';
    return 'low';
  }

  getActivityColor(level: 'high' | 'medium' | 'low' | 'none'): string {
    switch (level) {
      case 'high': return '#10B981'; // green
      case 'medium': return '#F59E0B'; // yellow
      case 'low': return '#6B7280'; // gray
      default: return 'transparent';
    }
  }

  isFutureMonth(monthValue: number, year: number): boolean {
    if (monthValue === 0) return false; // "Todos" siempre disponible

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    if (year > currentYear) return true;
    if (year === currentYear && monthValue > currentMonth) return true;
    return false;
  }

  isCurrentMonthInDropdown(monthValue: number): boolean {
    const now = new Date();
    return monthValue === (now.getMonth() + 1) && this.selectedYear() === now.getFullYear();
  }

  // ==============================
  // Handlers de click en stats cards
  // ==============================

  handleStatsCardClick(cardTitle: string): void {
    switch (cardTitle) {
      case 'Ingresos Mensuales':
        this.router.navigate(['/dashboard/transacciones'], {
          queryParams: { tipo: 'ingreso' },
        });
        break;
      case 'Gastos Mensuales':
        this.router.navigate(['/dashboard/transacciones'], {
          queryParams: { tipo: 'gasto' },
        });
        break;
      case 'Balance Total':
        // Mostrar modal con desglose (implementar después)
        this.toast.info('Desglose detallado próximamente');
        break;
      case 'Ahorros Acumulados':
        this.router.navigate(['/dashboard/metas']);
        break;
    }
  }

  // ==============================
  // Handlers de click en transacciones
  // ==============================

  onTransactionClick(transaction: Transaction): void {
    // Por ahora mostramos un toast, el modal se implementará después
    this.toast.info('Modal de detalles próximamente');
    // TODO: Abrir modal con detalles de la transacción
    // - Mostrar información completa
    // - Permitir editar
    // - Permitir eliminar
  }

  onExpenseCategoryClick(categoria: string): void {
    // Navegar a la página de transacciones filtrada por categoría
    this.router.navigate(['/dashboard/transacciones'], {
      queryParams: { categoria: categoria },
    });
  }

  // ==============================
  // Gráficas (ApexCharts)
  // ==============================

  /** Datos de evolución del balance (últimos 30 días) */
  evolutionData = [
    { day: '1', balance: 2000, balancePrevious: 1700, average: 7700 },
    { day: '3', balance: 3500, balancePrevious: 2975, average: 7700 },
    { day: '5', balance: 4200, balancePrevious: 3570, average: 7700 },
    { day: '7', balance: 5800, balancePrevious: 4930, average: 7700 },
    { day: '9', balance: 5200, balancePrevious: 4420, average: 7700 },
    { day: '11', balance: 6500, balancePrevious: 5525, average: 7700 },
    { day: '13', balance: 7800, balancePrevious: 6630, average: 7700 },
    { day: '15', balance: 8200, balancePrevious: 6970, average: 7700 },
    { day: '17', balance: 9100, balancePrevious: 7735, average: 7700 },
    { day: '19', balance: 10200, balancePrevious: 8670, average: 7700 },
    { day: '21', balance: 11000, balancePrevious: 9350, average: 7700 },
    { day: '23', balance: 10800, balancePrevious: 9180, average: 7700 },
    { day: '25', balance: 11500, balancePrevious: 9775, average: 7700 },
    { day: '27', balance: 12000, balancePrevious: 10200, average: 7700 },
    { day: '29', balance: 12500, balancePrevious: 10625, average: 7700 },
  ];

  /** Almacenamiento interno de series de la gráfica */
  private _lineSeriesData: any[] = [];

  private loadIngresosVsGastos(usuarioId: number, anio: number): void {
    this.estadisticasService.getByAnio(usuarioId, anio).subscribe({
      next: (stats) => {
        // Inicializar 12 meses con 0
        const ingresos = new Array(12).fill(0);
        const gastos = new Array(12).fill(0);

        stats.forEach((s) => {
          const idx = (s.mes ?? 0) - 1;
          if (idx >= 0 && idx < 12) {
            ingresos[idx] = s.totalIngresos ?? 0;
            gastos[idx] = s.totalGastos ?? 0;
          }
        });

        // Sin datos de prueba: usar únicamente los valores retornados (incluyendo ceros)
        this._lineSeriesData = [
          { name: 'Ingresos', data: ingresos },
          { name: 'Gastos', data: gastos },
        ];
      },
      error: () => {
        // Datos de prueba cuando no hay conexión al backend
        this._lineSeriesData = [
          {
            name: 'Ingresos',
            data: [
              2800000, 3100000, 2950000, 3400000, 3200000, 3600000, 3100000, 3500000, 3800000,
              4200000, 3900000, 4500000,
            ],
          },
          {
            name: 'Gastos',
            data: [
              1900000, 2100000, 1850000, 2300000, 2100000, 2400000, 2200000, 2500000, 2700000,
              2800000, 2600000, 2900000,
            ],
          },
        ];
      },
    });
  }

  // Método loadGastosPorCategoria eliminado
}
