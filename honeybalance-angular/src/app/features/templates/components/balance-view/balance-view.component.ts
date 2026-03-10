import {
  Component,
  input,
  output,
  signal,
  computed,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';
import { PatronesTemporalesComponent } from '../balance-widgets/patrones-temporales/patrones-temporales.component';
import {
  ActivityChartComponent,
  ChartDataPoint,
  ViewMode,
  DataFilter,
} from './activity-chart/activity-chart.component';

@Component({
  selector: 'app-balance-view',
  standalone: true,
  imports: [CommonModule, PatronesTemporalesComponent, ActivityChartComponent],
  templateUrl: './balance-view.component.html',
  styleUrl: './balance-view.component.scss',
  animations: [
    trigger('fadeSlideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
  ],
})
export class BalanceViewComponent {
  template = input.required<CustomTemplate>();
  onBack = output<void>();

  // ── View state ─────────────────────────────────────────────────
  viewMode     = signal<ViewMode>('weekly');
  dataFilter   = signal<DataFilter>('all');
  selectedWeek  = signal<number>(0);
  selectedMonth = signal<number>(new Date().getMonth());
  selectedYear  = signal<number>(new Date().getFullYear());
  selectedDay   = signal<string | null>(null);

  // ── ViewChild for scroll-to ────────────────────────────────────
  @ViewChild('dayDetailsRef') dayDetailsRef?: ElementRef<HTMLDivElement>;

  // ── Computed core data ─────────────────────────────────────────
  ingresos = computed(() =>
    this.template().uses.filter((u) => u.data['Tipo'] === 'Ingreso'),
  );

  gastos = computed(() =>
    this.template().uses.filter((u) => u.data['Tipo'] === 'Gasto'),
  );

  totalIngresos = computed(() => this.calculateTotal(this.ingresos()));
  totalGastos   = computed(() => this.calculateTotal(this.gastos()));
  balance       = computed(() => this.totalIngresos() - this.totalGastos());

  recentUses = computed(() =>
    [...this.template().uses]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10),
  );

  effectivenessPercent = computed(() => {
    const ti = this.totalIngresos();
    return ti > 0 ? Math.round((this.balance() / ti) * 100) : 0;
  });

  effectivenessWidth = computed(() => {
    const ti = this.totalIngresos();
    if (ti <= 0) return 0;
    return Math.min(Math.max((this.balance() / ti) * 100, 0), 100);
  });

  chartData      = computed(() => this.buildChartData());
  chartDataSlice = computed(() => this.chartData().slice(0, 7));

  // Stats table computeds
  avgIngreso = computed(() => {
    const count = this.ingresos().length;
    return count > 0 ? this.totalIngresos() / count : 0;
  });

  avgGasto = computed(() => {
    const count = this.gastos().length;
    return count > 0 ? this.totalGastos() / count : 0;
  });

  ingAvgWidth = computed(() => {
    const ai = this.avgIngreso();
    const ag = this.avgGasto();
    return ai + ag > 0 ? Math.min((ai / (ai + ag)) * 100, 100) : 0;
  });

  gasAvgWidth = computed(() => {
    const ai = this.avgIngreso();
    const ag = this.avgGasto();
    return ai + ag > 0 ? Math.min((ag / (ai + ag)) * 100, 100) : 0;
  });

  ingRatioWidth = computed(() => {
    const ti = this.totalIngresos();
    const tg = this.totalGastos();
    return ti + tg > 0 ? (ti / (ti + tg)) * 100 : 50;
  });

  gasRatioWidth = computed(() => {
    const ti = this.totalIngresos();
    const tg = this.totalGastos();
    return ti + tg > 0 ? (tg / (ti + tg)) * 100 : 50;
  });

  // ── Chart event handlers ───────────────────────────────────────

  onDaySelected(fullDate: string): void {
    this.selectedDay.set(fullDate);
    setTimeout(() => {
      this.dayDetailsRef?.nativeElement?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  }

  getSelectedDayUses(): CustomTemplateUse[] {
    const day = this.selectedDay();
    if (!day) return [];
    const dayData = this.chartData().find(d => d.fullDate === day);
    return dayData?.uses ?? [];
  }

  // ── Private helpers ────────────────────────────────────────────
  private calculateTotal(usesList: CustomTemplateUse[]): number {
    return usesList.reduce((sum, use) => {
      const moneyFields = Object.entries(use.data).filter(([key]) =>
        key.toLowerCase().includes('total') ||
        key.toLowerCase().includes('monto') ||
        key.toLowerCase().includes('pagar') ||
        key.toLowerCase().includes('costo') ||
        key.toLowerCase().includes('cantidad') ||
        key.toLowerCase().includes('valor') ||
        key.toLowerCase().includes('precio'),
      );
      const useTotal = moneyFields.reduce((s, [, value]) => {
        const num = parseFloat(String(value));
        return s + (isNaN(num) ? 0 : num);
      }, 0);
      return sum + useTotal;
    }, 0);
  }

  private buildChartData(): ChartDataPoint[] {
    const mode = this.viewMode();
    const uses = this.template().uses;

    if (mode === 'weekly') {
      const offset = this.selectedWeek();
      const now    = new Date();
      const dow    = now.getDay();
      const mondayDelta = dow === 0 ? -6 : 1 - dow;
      const monday = new Date(now);
      monday.setDate(now.getDate() + mondayDelta - offset * 7);
      monday.setHours(0, 0, 0, 0);

      return ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((name, i) => {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        const dayUses = uses.filter(
          (u) => new Date(u.createdAt).toDateString() === day.toDateString(),
        );
        return {
          name,
          fullDate: day.toLocaleDateString('es-ES'),
          Ingresos: this.calculateTotal(dayUses.filter((u) => u.data['Tipo'] === 'Ingreso')),
          Gastos:   this.calculateTotal(dayUses.filter((u) => u.data['Tipo'] === 'Gasto')),
          usesCount: dayUses.length,
          uses: dayUses,
        };
      });
    }

    if (mode === 'monthly') {
      const month       = this.selectedMonth();
      const year        = this.selectedYear();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      return ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'].map((name, i) => {
        const startDay = 1 + i * 7;
        const endDay   = Math.min(startDay + 6, daysInMonth);
        const wStart   = new Date(year, month, startDay, 0, 0, 0);
        const wEnd     = new Date(year, month, endDay, 23, 59, 59);
        const wUses    = uses.filter((u) => {
          const d = new Date(u.createdAt);
          return d >= wStart && d <= wEnd;
        });
        return {
          name,
          Ingresos:  this.calculateTotal(wUses.filter((u) => u.data['Tipo'] === 'Ingreso')),
          Gastos:    this.calculateTotal(wUses.filter((u) => u.data['Tipo'] === 'Gasto')),
          usesCount: wUses.length,
        };
      });
    }

    // yearly
    const year = this.selectedYear();
    return [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
    ].map((name, i) => {
      const mUses = uses.filter((u) => {
        const d = new Date(u.createdAt);
        return d.getFullYear() === year && d.getMonth() === i;
      });
      return {
        name,
        Ingresos:  this.calculateTotal(mUses.filter((u) => u.data['Tipo'] === 'Ingreso')),
        Gastos:    this.calculateTotal(mUses.filter((u) => u.data['Tipo'] === 'Gasto')),
        usesCount: mUses.length,
      };
    });
  }

  // ── Public helpers used in template ───────────────────────────
  getBarHeight(value: number, data: ChartDataPoint[], field: 'Ingresos' | 'Gastos'): number {
    const max = Math.max(0, ...data.map((d) => d[field]));
    const pct = max > 0 ? (value / max) * 100 : 0;
    return Math.max(pct, 10);
  }

  // Arrow function preserves `this` context when passed as @Input
  formatCurrency = (value: number): string =>
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD' }).format(value);

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('es-ES');
  }

  getUseName(use: CustomTemplateUse): string {
    return use.data['Nombre'] || 'Sin nombre';
  }

  getUseType(use: CustomTemplateUse): string {
    return use.data['Tipo'] || '';
  }

  getUseMonetaryValue(use: CustomTemplateUse): number {
    const moneyFields = Object.entries(use.data).filter(([key]) =>
      key.toLowerCase().includes('total') ||
      key.toLowerCase().includes('monto') ||
      key.toLowerCase().includes('pagar') ||
      key.toLowerCase().includes('costo') ||
      key.toLowerCase().includes('cantidad') ||
      key.toLowerCase().includes('valor') ||
      key.toLowerCase().includes('precio'),
    );
    return moneyFields.reduce((sum, [, value]) => {
      const num = parseFloat(String(value));
      return sum + (isNaN(num) ? 0 : num);
    }, 0);
  }
}
