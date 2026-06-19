import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DatePipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { forkJoin, Subject, EMPTY, switchMap, tap, catchError, map } from 'rxjs';
import { AnalyticsService, ChurnedUser } from '../../services/analytics.service';

Chart.register(...registerables);

interface TopMetric {
  label: string;
  value: string;
  sub: string;
  color: string;
  colorDim: string;
}

const METRIC_BASE: TopMetric[] = [
  { label: 'MAU',         value: '—', sub: 'Usuarios activos al mes',   color: '#FFD8A9', colorDim: 'rgba(255,216,169,0.12)' },
  { label: 'DAU',         value: '—', sub: 'Usuarios activos al día',   color: '#8B5CF6', colorDim: 'rgba(139,92,246,0.12)' },
  { label: 'Churn Rate',  value: '—', sub: 'Usuarios perdidos / mes',   color: '#F43F5E', colorDim: 'rgba(244,63,94,0.12)' },
  { label: 'Avg Session', value: '—', sub: 'Tiempo promedio de sesión', color: '#10B981', colorDim: 'rgba(16,185,129,0.12)' },
];

@Component({
  selector: 'app-admin-analiticas',
  standalone: true,
  imports: [CommonModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-analiticas.component.html',
  styleUrl: './admin-analiticas.component.scss',
})
export class AdminAnaliticasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('retentionChartRef') retentionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('usageChartRef') usageChartRef!: ElementRef<HTMLCanvasElement>;

  private analyticsService = inject(AnalyticsService);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);

  topMetrics = signal<TopMetric[]>([...METRIC_BASE]);
  loading = signal(true);
  churnedUsers = signal<ChurnedUser[]>([]);
  inactivityDays = signal<number>(30);

  usagePersonal = signal(0);
  usageEmpresarial = signal(0);

  private retentionChart: Chart<'line', number[], string> | null = null;
  private usageChart: Chart<'doughnut', number[], string> | null = null;

  // ponytail: switchMap cancela el forkJoin anterior cuando llega un nuevo umbral (fix race condition 30d/60d/90d)
  private loadSubject$ = new Subject<number>();

  constructor() {
    this.loadSubject$.pipe(
      tap(() => this.loading.set(true)),
      switchMap(days =>
        forkJoin({
          kpis: this.analyticsService.getAnaliticasKpis(days),
          retention: this.analyticsService.getRetention(12),
          usage: this.analyticsService.getUsageSplit(),
          churnDetail: this.analyticsService.getChurnDetail(days),
        }).pipe(
          map(result => ({ result, days })),
          catchError(() => {
            this.loading.set(false);
            this.cdr.markForCheck();
            return EMPTY;
          })
        )
      ),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ result: { kpis, retention, usage, churnDetail }, days }) => {
      const avgSession = kpis.avg_session_minutes < 1 && kpis.avg_session_minutes > 0
        ? '< 1 min'
        : `${Math.max(0, Math.round(kpis.avg_session_minutes))} min`;

      this.topMetrics.set([
        { ...METRIC_BASE[0], value: kpis.mau.toLocaleString('es-ES') },
        { ...METRIC_BASE[1], value: kpis.dau.toLocaleString('es-ES') },
        { ...METRIC_BASE[2], value: `${kpis.churn_rate}%`, sub: `Sin actividad en ${days} días` },
        { ...METRIC_BASE[3], value: avgSession },
      ]);
      this.usagePersonal.set(usage.personal);
      this.usageEmpresarial.set(usage.empresarial);
      this.churnedUsers.set(churnDetail);

      if (this.retentionChart && retention.length) {
        this.retentionChart.data.labels = retention.map((p) => p.label);
        this.retentionChart.data.datasets[0].data = retention.map((p) => p.value);
        this.retentionChart.update();
      }

      if (this.usageChart) {
        this.usageChart.data.datasets[0].data = [usage.personal, usage.empresarial];
        this.usageChart.update();
      }

      this.loading.set(false);
      this.cdr.markForCheck();
    });
  }

  ngAfterViewInit(): void {
    this.buildRetentionChart([], []);
    this.buildUsageChart(50, 50);
    this.loadSubject$.next(this.inactivityDays());
  }

  ngOnDestroy(): void {
    this.retentionChart?.destroy();
    this.usageChart?.destroy();
  }

  onUmbralChange(days: number): void {
    this.inactivityDays.set(days);
    this.loadSubject$.next(days);
  }

  private buildRetentionChart(labels: string[], data: number[]): void {
    if (!this.retentionChartRef?.nativeElement) return;
    this.retentionChart = new Chart(this.retentionChartRef.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Retención %',
          data,
          borderColor: '#10B981',
          backgroundColor: 'rgba(16,185,129,0.08)',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#10B981',
          tension: 0.4,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            borderColor: 'rgba(16,185,129,0.3)',
            borderWidth: 1,
            padding: 10,
            callbacks: { label: (ctx) => ` ${ctx.parsed.y}% retención` },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#707085', font: { size: 11, family: 'Inter' } }, border: { display: false } },
          y: {
            min: 0, max: 100,
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#707085', font: { size: 11, family: 'Inter' }, callback: (v) => v + '%' },
            border: { display: false },
          },
        },
      },
    });
  }

  private buildUsageChart(personal: number, empresarial: number): void {
    if (!this.usageChartRef?.nativeElement) return;
    this.usageChart = new Chart(this.usageChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Módulo Personal', 'Módulo Empresarial'],
        datasets: [{
          data: [personal, empresarial],
          backgroundColor: ['rgba(255,216,169,0.85)', 'rgba(245,158,11,0.75)'],
          borderColor: ['#FFD8A9', '#F59E0B'],
          borderWidth: 2,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#A1A1B5', font: { size: 12, family: 'Inter' }, padding: 16 },
          },
          tooltip: {
            backgroundColor: '#0A0A0A',
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            borderColor: 'rgba(255,216,169,0.2)',
            borderWidth: 1,
            padding: 10,
            callbacks: { label: (ctx) => ` ${ctx.parsed}% del total` },
          },
        },
      },
    });
  }
}
