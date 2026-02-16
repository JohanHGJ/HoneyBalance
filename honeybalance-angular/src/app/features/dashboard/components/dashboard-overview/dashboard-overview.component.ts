import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartType } from 'chart.js';
import { COLORS, SHADOWS, BG_RGBA, BORDER_RGBA } from '../../../../core/constants/design-tokens';
import { UiStatCardComponent } from '../../../../shared/components/ui/stat-card/stat-card.component';
import { UiKpiCardComponent } from '../../../../shared/components/ui/kpi-card/kpi-card.component';
import { UiTransactionItemComponent } from '../../../../shared/components/ui/transaction-item/transaction-item.component';
import { UiCategoryBarComponent } from '../../../../shared/components/ui/category-bar/category-bar.component';
import { UiGoalCardComponent } from '../../../../shared/components/ui/goal-card/goal-card.component';

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [
    CommonModule,
    BaseChartDirective,
    UiStatCardComponent,
    UiKpiCardComponent,
    UiTransactionItemComponent,
    UiCategoryBarComponent,
    UiGoalCardComponent,
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent implements OnInit {
  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

  // Exponer constantes para el template
  COLORS = COLORS;
  SHADOWS = SHADOWS;
  BG_RGBA = BG_RGBA;
  BORDER_RGBA = BORDER_RGBA;

  // Estados
  selectedMonth = 'Febrero';
  selectedYear = 2026;
  datePickerOpen = false;
  isLoading = false;
  compareMode = false;
  fabOpen = false;

  // Chart state
  chartType: 'line' | 'area' | 'bar' = 'area';
  showComparison = false;
  showAverage = false;
  showValues = false;

  // Evolution data con variaciones mas dramaticas para visualizacion
  evolutionData = [
    { day: '1', balance: 3200, balancePrevious: 2800, average: 8500 },
    { day: '3', balance: 4500, balancePrevious: 3200, average: 8500 },
    { day: '5', balance: 5800, balancePrevious: 4800, average: 8500 },
    { day: '7', balance: 7200, balancePrevious: 6100, average: 8500 },
    { day: '9', balance: 6500, balancePrevious: 5800, average: 8500 },  // Caida
    { day: '11', balance: 8100, balancePrevious: 7200, average: 8500 },
    { day: '13', balance: 9800, balancePrevious: 8500, average: 8500 },
    { day: '15', balance: 11200, balancePrevious: 9200, average: 8500 }, // Cruza promedio
    { day: '17', balance: 10500, balancePrevious: 8800, average: 8500 }, // Caida leve
    { day: '19', balance: 12800, balancePrevious: 10500, average: 8500 },
    { day: '21', balance: 13500, balancePrevious: 11200, average: 8500 },
    { day: '23', balance: 12900, balancePrevious: 10800, average: 8500 },
    { day: '25', balance: 14200, balancePrevious: 12100, average: 8500 },
    { day: '27', balance: 15800, balancePrevious: 13200, average: 8500 },
    { day: '29', balance: 16500, balancePrevious: 14000, average: 8500 },
  ];

  // Chart.js configuration
  public lineChartType: ChartType = 'line';
  public chartData: ChartConfiguration['data'] = {
    labels: [],
    datasets: []
  };
  public chartOptions: ChartConfiguration['options'] = {};

  // Datos mock
  stats = {
    ingresos: 45000,
    gastos: 32500,
    balance: 12500,
    transacciones: 47,
    promedioDiario: 1083,
    cambioMesAnterior: 8.5,
    metasCompletadas: 2,
    totalMetas: 5,
  };

  recentTransactions: { name: string; category: string; amount: number; date: string; type: 'ingreso' | 'gasto' }[] = [
    { name: 'Supermercado Walmart', category: 'Alimentacion', amount: -850, date: '29 Feb', type: 'gasto' },
    { name: 'Salario Mensual', category: 'Trabajo', amount: 15000, date: '28 Feb', type: 'ingreso' },
    { name: 'Netflix', category: 'Entretenimiento', amount: -199, date: '27 Feb', type: 'gasto' },
    { name: 'Uber', category: 'Transporte', amount: -250, date: '26 Feb', type: 'gasto' },
    { name: 'Freelance', category: 'Trabajo', amount: 5000, date: '25 Feb', type: 'ingreso' },
  ];

  categoryData = [
    { name: 'Alimentacion', value: 8500, color: '#EF4444' },
    { name: 'Transporte', value: 6200, color: '#F59E0B' },
    { name: 'Entretenimiento', value: 5800, color: '#A855F7' },
    { name: 'Servicios', value: 7000, color: '#3B82F6' },
    { name: 'Otros', value: 5000, color: '#71717A' },
  ];

  goals: { name: string; current: number; target: number; progress: number; color: 'blue' | 'green' | 'purple' }[] = [
    { name: 'Vacaciones 2026', current: 12500, target: 30000, progress: 41.6, color: 'blue' },
    { name: 'Fondo de Emergencia', current: 18000, target: 20000, progress: 90, color: 'green' },
    { name: 'Nueva Laptop', current: 8500, target: 25000, progress: 34, color: 'purple' },
  ];

  months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  years = [2024, 2025, 2026];

  monthActivity: Record<string, 'high' | 'medium' | 'low'> = {
    'Enero-2026': 'high',
    'Febrero-2026': 'high',
    'Diciembre-2025': 'medium',
    'Noviembre-2025': 'high',
    'Octubre-2025': 'low',
  };

  // Lifecycle
  ngOnInit(): void {
    this.initializeChart();
  }

  // Initialize Chart.js configuration
  private initializeChart(): void {
    this.chartData = {
      labels: this.evolutionData.map(d => d.day),
      datasets: [{
        label: 'Balance Actual',
        data: this.evolutionData.map(d => d.balance),
        borderColor: COLORS.primary,
        backgroundColor: this.hexToRgba(COLORS.primary, 0.1),
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: COLORS.primary,
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
      }]
    };

    this.chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          enabled: true,
          backgroundColor: '#0E0E14',
          titleColor: '#A1A1B5',
          bodyColor: '#E7E7F0',
          borderColor: this.hexToRgba(COLORS.primary, 0.25),
          borderWidth: 1,
          padding: 12,
          displayColors: true,
          callbacks: {
            label: (context) => {
              const label = context.dataset.label || '';
              const value = context.parsed.y !== null ? this.formatCurrency(context.parsed.y) : 'N/A';
              return `${label}: ${value}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: '#9CA3AF',
            font: {
              size: 11
            }
          }
        },
        y: {
          grid: {
            color: this.hexToRgba(COLORS.primary, 0.1)
          },
          ticks: {
            color: '#9CA3AF',
            font: {
              size: 11
            },
            callback: (value) => {
              return `$${(Number(value) / 1000).toFixed(0)}k`;
            }
          }
        }
      }
    };

    this.updateChartType();
  }

  // Helper function to convert hex to rgba
  private hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // Computed properties
  get isCurrentMonth(): boolean {
    return this.selectedMonth === 'Febrero' && this.selectedYear === 2026;
  }

  get previousMonth(): string {
    const currentIndex = this.months.indexOf(this.selectedMonth);
    if (currentIndex > 0) {
      return `${this.months[currentIndex - 1]} ${this.selectedYear}`;
    }
    return `Diciembre ${this.selectedYear - 1}`;
  }

  get microInsight(): string {
    if (this.isCurrentMonth) {
      if (this.stats.cambioMesAnterior > 0) {
        return `Tu balance crecio +${this.stats.cambioMesAnterior}% este mes`;
      } else if (this.stats.cambioMesAnterior < 0) {
        return `Tu balance bajo ${this.stats.cambioMesAnterior}% este mes`;
      } else {
        return `Has registrado ${this.stats.transacciones} transacciones`;
      }
    } else {
      return `Viendo datos de ${this.selectedMonth} ${this.selectedYear}`;
    }
  }

  get totalAhorros(): number {
    return this.goals.reduce((sum, goal) => sum + goal.current, 0);
  }

  get categoryDataWithPercentages() {
    const total = this.categoryData.reduce((sum, cat) => sum + cat.value, 0);
    return this.categoryData.map(cat => ({
      ...cat,
      percentage: Number(((cat.value / total) * 100).toFixed(1)),
    }));
  }

  // Chart methods
  setChartType(type: 'line' | 'area' | 'bar'): void {
    this.chartType = type;
    this.updateChartType();
  }

  toggleComparison(): void {
    this.showComparison = !this.showComparison;
    this.updateChart();
  }

  toggleAverage(): void {
    this.showAverage = !this.showAverage;
    this.updateChart();
  }

  toggleValues(): void {
    this.showValues = !this.showValues;
    this.updateChart();
  }

  private updateChartType(): void {
    // Update the Chart.js type based on selection
    if (this.chartType === 'line') {
      this.lineChartType = 'line';
    } else if (this.chartType === 'area') {
      this.lineChartType = 'line'; // Chart.js uses 'line' with fill:true for area
    } else {
      this.lineChartType = 'bar';
    }

    this.updateChart();
  }

  private updateChart(): void {
    const datasets: any[] = [{
      label: 'Balance Actual',
      data: this.evolutionData.map(d => d.balance),
      borderColor: COLORS.primary,
      backgroundColor: this.chartType === 'bar'
        ? COLORS.secondary
        : this.hexToRgba(COLORS.primary, 0.1),
      fill: this.chartType !== 'line',
      tension: this.chartType === 'bar' ? 0 : 0.4,
      borderWidth: this.chartType === 'bar' ? 0 : 3,
      pointRadius: 0,
      pointHoverRadius: this.chartType === 'bar' ? 0 : 6,
      pointHoverBackgroundColor: COLORS.primary,
      pointHoverBorderColor: '#fff',
      pointHoverBorderWidth: 2,
      barThickness: this.showComparison ? undefined : 20,
      maxBarThickness: 30,
    }];

    // Add comparison dataset if enabled (not for line chart)
    if (this.showComparison && this.chartType !== 'line') {
      datasets.push({
        label: 'Mes Anterior',
        data: this.evolutionData.map(d => d.balancePrevious),
        borderColor: '#71717A',
        backgroundColor: this.chartType === 'bar'
          ? '#71717A'
          : this.hexToRgba('#71717A', 0.1),
        fill: this.chartType === 'area',
        tension: this.chartType === 'bar' ? 0 : 0.4,
        borderWidth: this.chartType === 'bar' ? 0 : 2,
        pointRadius: 0,
        pointHoverRadius: this.chartType === 'bar' ? 0 : 6,
        borderDash: this.chartType === 'area' ? [5, 5] : undefined,
        barThickness: undefined,
        maxBarThickness: 30,
      });
    }

    this.chartData = {
      labels: this.evolutionData.map(d => d.day),
      datasets: datasets
    };

    // Update options to show average line annotation if enabled
    if (this.chartOptions && this.chartOptions.plugins) {
      const annotation = this.showAverage ? {
        annotations: {
          averageLine: {
            type: 'line' as const,
            yMin: 8500,
            yMax: 8500,
            borderColor: COLORS.purpleLight,
            borderWidth: 2,
            borderDash: [5, 5],
            label: {
              display: false
            }
          }
        }
      } : {};

      // Update plugins with or without annotation
      this.chartOptions = {
        ...this.chartOptions,
        plugins: {
          ...this.chartOptions.plugins,
          ...annotation
        }
      };
    }

    // Update chart if it exists
    this.chart?.update();
  }

  private formatCompact(value: number): string {
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`;
    return `$${value}`;
  }

  // Metodos del selector de fecha
  isMonthDisabled(month: string, year: number): boolean {
    const monthIndex = this.months.indexOf(month);
    if (year > 2026) return true;
    if (year === 2026 && monthIndex > 1) return true; // Febrero 2026 es el actual
    return false;
  }

  isMonthSelected(month: string, year: number): boolean {
    return this.selectedMonth === month && this.selectedYear === year;
  }

  getMonthBg(month: string, year: number): string {
    return this.isMonthSelected(month, year) ? BG_RGBA.goldenMedium : 'transparent';
  }

  getMonthBorder(month: string, year: number): string {
    const color = this.isMonthSelected(month, year)
      ? BORDER_RGBA.goldenStronger
      : BORDER_RGBA.goldenSubtle;
    return `1px solid ${color}`;
  }

  getMonthColor(month: string, year: number): string {
    if (this.isMonthDisabled(month, year)) return '#3f3f46';
    return this.isMonthSelected(month, year) ? COLORS.primary : COLORS.textSecondary;
  }

  getActivityColor(month: string, year: number): string | null {
    const key = `${month}-${year}`;
    const activity = this.monthActivity[key];
    if (!activity) return null;

    switch (activity) {
      case 'high': return COLORS.activityHigh;
      case 'medium': return COLORS.activityMedium;
      case 'low': return COLORS.activityLow;
      default: return null;
    }
  }

  selectMonth(month: string, year: number): void {
    if (this.isMonthDisabled(month, year)) return;

    this.isLoading = true;
    this.selectedMonth = month;
    this.selectedYear = year;
    this.datePickerOpen = false;

    setTimeout(() => {
      this.isLoading = false;
    }, 400);
  }

  // Formato de moneda
  formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }

  // Handlers de eventos
  onTransactionClick(transaction: any): void {
    console.log('Transaction clicked:', transaction);
  }

  onGoalClick(goal: any): void {
    console.log('Goal clicked:', goal);
  }

  onNewTransaction(): void {
    this.fabOpen = false;
    console.log('Nueva transaccion');
  }

  onNewTemplate(): void {
    this.fabOpen = false;
    console.log('Nueva plantilla');
  }

  onNewGoal(): void {
    this.fabOpen = false;
    console.log('Nueva meta');
  }

  onGenerateReport(): void {
    this.fabOpen = false;
    console.log('Generar reporte');
  }

  // Iconos SVG paths
  getIconPath(icon: string): string {
    const icons: Record<string, string> = {
      'trending-up': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
      'trending-down': 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6',
      'arrow-up-right': 'M7 17L17 7M17 7H7M17 7v10',
      'arrow-down-right': 'M7 7l10 10M17 17H7M17 17V7',
      calendar: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
      'chevron-down': 'M19 9l-7 7-7-7',
      plus: 'M12 4v16m8-8H4',
      x: 'M6 18L18 6M6 6l12 12',
      'file-text': 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      target: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
      send: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
    };
    return icons[icon] || '';
  }
}
