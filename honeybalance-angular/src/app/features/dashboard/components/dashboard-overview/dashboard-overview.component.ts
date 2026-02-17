import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { COLORS, SHADOWS, BG_RGBA, BORDER_RGBA } from '../../../../core/constants/design-tokens';
import { UiStatCardComponent } from '../../../../shared/components/ui/stat-card/stat-card.component';
import { UiKpiCardComponent } from '../../../../shared/components/ui/kpi-card/kpi-card.component';
import { UiTransactionItemComponent } from '../../../../shared/components/ui/transaction-item/transaction-item.component';
import { UiCategoryBarComponent } from '../../../../shared/components/ui/category-bar/category-bar.component';
import { UiGoalCardComponent } from '../../../../shared/components/ui/goal-card/goal-card.component';
import { EvolutionChartComponent } from '../../../../shared/components/ui/evolution-chart/evolution-chart.component';

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [
    CommonModule,
    UiStatCardComponent,
    UiKpiCardComponent,
    UiTransactionItemComponent,
    UiCategoryBarComponent,
    UiGoalCardComponent,
    EvolutionChartComponent,
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent implements OnInit {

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

  // Estados de la gráfica
  chartType: 'line' | 'area' | 'bar' = 'area';
  showComparison = true;
  showAverage = true;
  showValues = false;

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

  // Datos de la gráfica de evolución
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
    { day: '29', balance: 12500, balancePrevious: 10625, average: 7700 }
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
    // Inicialización del componente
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

  // Métodos del selector de fecha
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

  // Métodos para la gráfica
  setChartType(type: 'line' | 'area' | 'bar'): void {
    this.chartType = type;

    // Resetear toggles según el tipo
    if (type === 'line') {
      this.showComparison = false;
      this.showAverage = true;
      this.showValues = false;
    } else if (type === 'area') {
      this.showComparison = true;
      this.showAverage = false;
      this.showValues = false;
    } else if (type === 'bar') {
      this.showComparison = true;
      this.showAverage = true;
      this.showValues = false;
    }
  }

  get averageBalance(): number {
    const sum = this.evolutionData.reduce((acc, d) => acc + d.balance, 0);
    return sum / this.evolutionData.length;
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
