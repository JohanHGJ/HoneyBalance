import { Component, OnInit, inject, signal } from '@angular/core';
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
import { EstadisticasService } from '../../core/services/estadisticas.service';
// Eliminado uso de Templates
import { NgApexchartsModule } from 'ng-apexcharts';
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
    NgApexchartsModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private estadisticasService = inject(EstadisticasService);
  // TemplatesService eliminado

  user = signal<User | null>(null);
  sidebarCollapsed = signal<boolean>(false);

  // Sidebar items
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/metas' },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  // Stats cards data (mock data - reemplazar con datos reales del backend)
  statsCards: StatsCardData[] = [
    {
      title: 'Balance Total',
      value: '$2,450,000',
      icon: 'wallet',
      trend: 12.5,
      color: '#FFD8A9',
    },
    {
      title: 'Ingresos del Mes',
      value: '$3,200,000',
      icon: 'trending-up',
      trend: 8.2,
      color: '#4ADE80',
    },
    {
      title: 'Gastos del Mes',
      value: '$1,750,000',
      icon: 'trending-down',
      trend: -3.1,
      color: '#EF4444',
    },
  ];

  // Transacciones recientes (mock data)
  recentTransactions: Transaction[] = [
    {
      id: 1,
      descripcion: 'Salario Mensual',
      monto: 4500000,
      tipo: 'ingreso',
      fecha: '2025-12-05',
      categoria: 'Salario',
    },
    {
      id: 2,
      descripcion: 'Arriendo Apartamento',
      monto: 1200000,
      tipo: 'gasto',
      fecha: '2025-12-03',
      categoria: 'Vivienda',
    },
    {
      id: 3,
      descripcion: 'Supermercado Éxito',
      monto: 350000,
      tipo: 'gasto',
      fecha: '2025-12-02',
      categoria: 'Alimentación',
    },
    {
      id: 4,
      descripcion: 'Freelance Diseño Web',
      monto: 800000,
      tipo: 'ingreso',
      fecha: '2025-12-01',
      categoria: 'Freelance',
    },
    {
      id: 5,
      descripcion: 'Netflix + Spotify',
      monto: 45000,
      tipo: 'gasto',
      fecha: '2025-11-30',
      categoria: 'Suscripciones',
    },
  ];

  // Metas de ahorro (mock data)
  savingsGoals: Goal[] = [
    {
      id: 1,
      nombre: 'Fondo de Emergencia',
      montoObjetivo: 5000000,
      montoActual: 3200000,
      color: '#4ADE80',
    },
    {
      id: 2,
      nombre: 'Vacaciones 2025',
      montoObjetivo: 3000000,
      montoActual: 1500000,
      color: '#3B82F6',
    },
    {
      id: 3,
      nombre: 'Nuevo Portátil',
      montoObjetivo: 2500000,
      montoActual: 800000,
      color: '#8B5CF6',
    },
  ];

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
      foreColor: '#EAEAEA',
      background: 'transparent',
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
      axisBorder: { color: 'rgba(255,216,169,0.2)' },
      axisTicks: { color: 'rgba(255,216,169,0.2)' },
    },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    legend: { position: 'top', labels: { colors: '#FFD8A9' } },
    grid: {
      borderColor: 'rgba(255,216,169,0.12)',
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    markers: { size: 0 },
    tooltip: { theme: 'dark' },
    colors: ['#22c55e', '#ef4444'],
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'dark',
        shadeIntensity: 0.3,
        opacityFrom: 0.25,
        opacityTo: 0.05,
        stops: [0, 90, 100],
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
            foreColor: '#EAEAEA',
            background: 'transparent',
          },
          colors: ['#22c55e', '#ef4444'],
          stroke: { curve: 'smooth', width: 3 },
          dataLabels: { enabled: false },
          markers: { size: 0 },
          grid: {
            borderColor: 'rgba(255,216,169,0.12)',
            xaxis: { lines: { show: false } },
            yaxis: { lines: { show: true } },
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
            axisBorder: { color: 'rgba(255,216,169,0.2)' },
            axisTicks: { color: 'rgba(255,216,169,0.2)' },
          },
          tooltip: {
            theme: 'dark',
            y: {
              formatter: (val: number) =>
                new Intl.NumberFormat('es-CO', {
                  style: 'currency',
                  currency: 'COP',
                  maximumFractionDigits: 0,
                }).format(val),
            },
          },
          fill: {
            type: 'gradient',
            gradient: {
              shade: 'dark',
              shadeIntensity: 0.3,
              opacityFrom: 0.25,
              opacityTo: 0.05,
              stops: [0, 90, 100],
            },
          },
          legend: {
            position: 'top',
            labels: { colors: '#FFD8A9' },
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
