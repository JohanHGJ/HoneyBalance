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
import {
  GoalItemComponent,
  Goal,
} from '../../shared/components/dashboard/goal-item/goal-item.component';
import { UserMenuComponent } from '../../shared/components/user-menu/user-menu.component';
import { EstadisticasService } from '../../core/services/estadisticas.service';
import { TransaccionesService } from '../transacciones/services/transacciones.service';
import { MetasService } from '../metas/services/metas.service';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { NgApexchartsModule } from 'ng-apexcharts';
import { MatSelectModule } from '@angular/material/select';
import { fadeInUp, staggerFadeIn } from '../../shared/animations';
import type {
  ApexAxisChartSeries,
  ApexChart,
  ApexStroke,
  ApexXAxis,
  ApexDataLabels,
  ApexTooltip,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexResponsive,
  ApexFill,
  ApexGrid,
  ApexMarkers,
} from 'ng-apexcharts';

type LineOptions = {
  chart: ApexChart;
  xaxis: ApexXAxis;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  legend: ApexLegend;
  grid: ApexGrid;
  markers: ApexMarkers;
  tooltip: ApexTooltip;
  colors: string[];
  fill: ApexFill;
};
// DonutOptions eliminado

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DashboardSidebarComponent,
    StatsCardComponent,
    TransactionItemComponent,
    GoalItemComponent,
    UserMenuComponent,
    NgApexchartsModule,
    MatSelectModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  animations: [fadeInUp, staggerFadeIn],
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private estadisticasService = inject(EstadisticasService);
  private transaccionesService = inject(TransaccionesService);
  private metasService = inject(MetasService);
  private prefs = inject(UserPreferencesService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);

  user = signal<User | null>(null);
  sidebarCollapsed = signal<boolean>(false);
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

    return [
      {
        title: `Ingresos (${moneda})`,
        value: this.prefs.formatCurrency(ingresos),
        icon: 'trending-up',
        color: '#6B9B6E',
      },
      {
        title: `Gastos (${moneda})`,
        value: this.prefs.formatCurrency(gastos),
        icon: 'trending-down',
        color: '#CC6B6B',
      },
      {
        title: `Balance (${moneda})`,
        value: this.prefs.formatCurrency(balance),
        icon: 'wallet',
        color: '#C4A574',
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
    this.sidebarCollapsed.set(collapsed);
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
  // Gráficas (ApexCharts)
  // ==============================

  lineSeries: ApexAxisChartSeries = [
    {
      name: 'Ingresos',
      data: [
        2800000, 3100000, 2950000, 3400000, 3200000, 3600000, 3100000, 3500000, 3800000, 4200000,
        3900000, 4500000,
      ],
    },
    {
      name: 'Gastos',
      data: [
        1900000, 2100000, 1850000, 2300000, 2100000, 2400000, 2200000, 2500000, 2700000, 2800000,
        2600000, 2900000,
      ],
    },
  ];
  lineChartOptions: LineOptions = {
    chart: {
      type: 'area',
      height: 320,
      toolbar: { show: false },
      foreColor: '#F9F9F9',
      background: 'transparent',
      animations: {
        enabled: true,
        speed: 1200,
        animateGradually: {
          enabled: true,
          delay: 180,
        },
        dynamicAnimation: {
          enabled: true,
          speed: 400,
        },
      },
    },
    xaxis: {
      categories: [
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
      ],
      axisBorder: {
        show: true,
        color: 'rgba(255,216,169,0.08)',
      },
      axisTicks: {
        show: true,
        color: 'rgba(255,216,169,0.08)',
      },
      labels: {
        style: {
          colors: '#F9F9F9',
          fontSize: '11px',
        },
      },
    },
    stroke: {
      curve: 'smooth',
      width: 2.5,
    },
    dataLabels: { enabled: false },
    legend: {
      position: 'top',
      labels: {
        colors: '#FFD8A9',
        useSeriesColors: false,
      },
      fontSize: '12px',
      fontWeight: 500,
    },
    grid: {
      borderColor: 'rgba(255,216,169,0.04)',
      strokeDashArray: 3,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: {
        top: 0,
        right: 10,
        bottom: 0,
        left: 10,
      },
    },
    markers: {
      size: 0,
      hover: {
        size: 6,
        sizeOffset: 3,
      },
    },
    tooltip: {
      theme: 'dark',
      style: {
        fontSize: '12px',
      },
      x: {
        show: true,
      },
      y: {
        formatter: (val: number) => this.prefs.formatCurrency(val),
      },
      marker: {
        show: true,
      },
      custom: undefined,
    },
    colors: ['#6B9B6E', '#CC6B6B'],
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'dark',
        type: 'vertical',
        shadeIntensity: 0.2,
        gradientToColors: ['#6B9B6E20', '#CC6B6B20'],
        inverseColors: false,
        opacityFrom: 0.4,
        opacityTo: 0.05,
        stops: [0, 85, 100],
      },
    },
  };

  // Donut chart eliminado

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
        this.lineSeries = [
          { name: 'Ingresos', data: ingresos },
          { name: 'Gastos', data: gastos },
        ];

        this.lineChartOptions = {
          chart: {
            type: 'area',
            height: 320,
            toolbar: { show: false },
            foreColor: '#F9F9F9',
            background: 'transparent',
            animations: {
              enabled: true,
              speed: 1200,
              animateGradually: {
                enabled: true,
                delay: 180,
              },
              dynamicAnimation: {
                enabled: true,
                speed: 400,
              },
            },
          },
          colors: ['#6B9B6E', '#CC6B6B'],
          stroke: {
            curve: 'smooth',
            width: 2.5,
          },
          dataLabels: { enabled: false },
          markers: {
            size: 0,
            hover: {
              size: 6,
              sizeOffset: 3,
            },
          },
          grid: {
            borderColor: 'rgba(255,216,169,0.04)',
            strokeDashArray: 3,
            xaxis: { lines: { show: false } },
            yaxis: { lines: { show: true } },
            padding: {
              top: 0,
              right: 10,
              bottom: 0,
              left: 10,
            },
          },
          xaxis: {
            categories: [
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
            ],
            axisBorder: {
              show: true,
              color: 'rgba(255,216,169,0.08)',
            },
            axisTicks: {
              show: true,
              color: 'rgba(255,216,169,0.08)',
            },
            labels: {
              style: {
                colors: '#F9F9F9',
                fontSize: '11px',
              },
            },
          },
          tooltip: {
            theme: 'dark',
            style: {
              fontSize: '12px',
            },
            x: {
              show: true,
            },
            y: {
              formatter: (val: number) => this.prefs.formatCurrency(val),
            },
            marker: {
              show: true,
            },
          },
          fill: {
            type: 'gradient',
            gradient: {
              shade: 'dark',
              type: 'vertical',
              shadeIntensity: 0.2,
              gradientToColors: ['#6B9B6E20', '#CC6B6B20'],
              inverseColors: false,
              opacityFrom: 0.4,
              opacityTo: 0.05,
              stops: [0, 85, 100],
            },
          },
          legend: {
            position: 'top',
            labels: {
              colors: '#FFD8A9',
              useSeriesColors: false,
            },
            fontSize: '12px',
            fontWeight: 500,
          },
        };
      },
      error: () => {
        // Datos de prueba cuando no hay conexión al backend
        this.lineSeries = [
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
