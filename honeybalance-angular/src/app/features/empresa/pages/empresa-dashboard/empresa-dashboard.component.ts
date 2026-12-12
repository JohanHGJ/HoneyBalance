import {
  Component, inject, OnInit, ViewChild, ElementRef, AfterViewInit, OnDestroy,
  ChangeDetectionStrategy, signal, computed,
} from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStatCardComponent } from '../../components/empresa-stat-card/empresa-stat-card.component';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaBadgeComponent } from '../../components/empresa-badge/empresa-badge.component';

Chart.register(...registerables);

const ICON_WALLET    = 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z';
const ICON_TREND_UP  = 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6';
const ICON_TREND_DOWN = 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6';
const ICON_DOLLAR    = 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z';

function formatDateShort(isoDate: string): string {
  try {
    return new Date(isoDate + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  } catch {
    return isoDate;
  }
}

@Component({
  selector: 'app-empresa-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, EmpresaStatCardComponent, EmpresaSectionCardComponent, EmpresaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-dashboard.component.html',
  styleUrl: './empresa-dashboard.component.scss',
})
export class EmpresaDashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('barChart')   barChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('donutChart') donutChartRef!: ElementRef<HTMLCanvasElement>;

  store = inject(EmpresaStoreService);
  cfg   = inject(EmpresaConfigService);

  ICON_WALLET     = ICON_WALLET;
  ICON_TREND_UP   = ICON_TREND_UP;
  ICON_TREND_DOWN = ICON_TREND_DOWN;
  ICON_DOLLAR     = ICON_DOLLAR;
  formatDateShort = formatDateShort;

  mesActual = new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });

  hasData    = computed(() => this.store.ingresos().length > 0 || this.store.gastos().length > 0 || this.store.cuentas().length > 0);
  isPositive = computed(() => this.store.utilidadEsteMes() >= 0);
  margen     = computed(() => {
    const ing = this.store.totalIngresosEsteMes();
    if (ing === 0) return '0';
    return ((this.store.utilidadEsteMes() / ing) * 100).toFixed(1);
  });

  alertas = computed(() => {
    const list: { msg: string; sub: string; urgent: boolean }[] = [];
    const saldoBajo = this.store.cuentas().filter(c => c.saldo > 0 && c.saldo < 2000);
    if (saldoBajo.length > 0)
      list.push({ msg: `Saldo bajo en ${saldoBajo.map(c => c.nombre).join(', ')}`, sub: 'Menos de $2,000 disponibles', urgent: true });
    const pend = this.store.ingresos().filter(i => i.estado === 'pendiente');
    if (pend.length > 0)
      list.push({ msg: `${pend.length} ingreso${pend.length > 1 ? 's' : ''} pendiente${pend.length > 1 ? 's' : ''} de cobrar`, sub: `Total: ${this.cfg.formatMonto(pend.reduce((s, i) => s + i.monto, 0))}`, urgent: false });
    if (list.length === 0 && this.hasData())
      list.push({ msg: 'Todo en orden por ahora', sub: 'Tus finanzas se ven saludables', urgent: false });
    return list;
  });

  alertasUrgentes = computed(() => this.alertas().filter(a => a.urgent).length);

  private barChart?: Chart<'bar'>;
  private donutChart?: Chart<'doughnut'>;

  ngAfterViewInit(): void {
    this.buildBarChart();
    this.buildDonutChart();
  }

  private buildBarChart(): void {
    if (!this.barChartRef?.nativeElement) return;
    const data = this.store.monthlyChartData();
    this.barChart?.destroy();
    this.barChart = new Chart(this.barChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: data.map(d => d.mes),
        datasets: [
          {
            label: 'Ingresos',
            data: data.map(d => d.ingresos),
            backgroundColor: 'rgba(16,185,129,0.75)',
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Gastos',
            data: data.map(d => d.gastos),
            backgroundColor: 'rgba(244,63,94,0.75)',
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${this.cfg.formatMonto(ctx.parsed.y ?? 0)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#4A4A4A', font: { size: 12, family: 'Inter' } },
            border: { display: false },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)', lineWidth: 1 },
            ticks: {
              color: '#4A4A4A',
              font: { size: 11, family: 'Inter' },
              callback: v => typeof v === 'number' && v > 0 ? `$${(v / 1000).toFixed(0)}k` : '$0',
            },
            border: { display: false },
          },
        },
      },
    });
  }

  private buildDonutChart(): void {
    if (!this.donutChartRef?.nativeElement) return;
    const cats = this.store.gastosCategoriasEsteMes();
    if (!cats.length) return;
    this.donutChart?.destroy();
    this.donutChart = new Chart(this.donutChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: cats.map(c => c.name),
        datasets: [{
          data: cats.map(c => c.value),
          backgroundColor: cats.map(c => c.color),
          borderWidth: 2,
          borderColor: '#000',
          hoverBorderColor: '#000',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // @ts-ignore
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: {
              label: (ctx: import('chart.js').TooltipItem<'doughnut'>) => ` ${ctx.label}: ${ctx.parsed}%`,
            },
          },
        },
      },
    });
  }

  ngOnDestroy(): void {
    this.barChart?.destroy();
    this.donutChart?.destroy();
  }
}
