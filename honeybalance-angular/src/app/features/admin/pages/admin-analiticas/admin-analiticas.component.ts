import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { forkJoin } from 'rxjs';
import { AnalyticsService } from '../../services/analytics.service';

Chart.register(...registerables);

type TabId = 'metricas' | 'logs';
type LogSeverity = 'info' | 'warning' | 'danger';

interface TopMetric {
  label: string;
  value: string;
  sub: string;
  color: string;
  colorDim: string;
}

interface AuditLog {
  timestamp: string;
  usuario: string;
  accion: string;
  modulo: string;
  detalle: string;
  severity: LogSeverity;
}

const SEVERITY_CONFIG: Record<LogSeverity, { label: string; color: string; bg: string }> = {
  info:    { label: 'Info',     color: '#FFD8A9', bg: 'rgba(255,216,169,0.14)' },
  warning: { label: 'Aviso',   color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
  danger:  { label: 'Crítico', color: '#F43F5E', bg: 'rgba(244,63,94,0.14)' },
};

const METRIC_BASE: TopMetric[] = [
  { label: 'MAU',         value: '—', sub: 'Usuarios activos al mes',   color: '#FFD8A9', colorDim: 'rgba(255,216,169,0.12)' },
  { label: 'DAU',         value: '—', sub: 'Usuarios activos al día',   color: '#8B5CF6', colorDim: 'rgba(139,92,246,0.12)' },
  { label: 'Churn Rate',  value: '—', sub: 'Usuarios perdidos / mes',   color: '#F43F5E', colorDim: 'rgba(244,63,94,0.12)' },
  { label: 'Avg Session', value: '—', sub: 'Tiempo promedio de sesión', color: '#10B981', colorDim: 'rgba(16,185,129,0.12)' },
];

const AUDIT_LOGS: AuditLog[] = [
  { timestamp: '2025-05-14 10:32:41', usuario: 'SuperAdmin',  accion: 'ROLE_CHANGE',   modulo: 'Admin',    detalle: 'Rol cambiado a Administrador',              severity: 'warning' },
  { timestamp: '2025-05-14 10:28:15', usuario: 'Sistema',     accion: 'BACKUP',        modulo: 'Sistema',  detalle: 'Backup diario completado (4.2 GB)',          severity: 'info'    },
  { timestamp: '2025-05-14 09:55:02', usuario: 'Sistema',     accion: 'LOGIN_FAIL',    modulo: 'Auth',     detalle: '3 intentos fallidos de inicio de sesión',    severity: 'danger'  },
  { timestamp: '2025-05-14 09:41:18', usuario: 'Sistema',     accion: 'USER_UPDATE',   modulo: 'Usuarios', detalle: 'Perfil actualizado correctamente',            severity: 'info'    },
  { timestamp: '2025-05-13 22:11:34', usuario: 'Sistema',     accion: 'ACCOUNT_DEACT', modulo: 'Usuarios', detalle: 'Cuenta desactivada por inactividad',          severity: 'warning' },
  { timestamp: '2025-05-13 15:44:07', usuario: 'Sistema',     accion: 'ALERT',         modulo: 'Monitor',  detalle: 'CPU > 85% detectado durante 5 min',           severity: 'warning' },
  { timestamp: '2025-05-12 20:08:14', usuario: 'SuperAdmin',  accion: 'USER_DELETE',   modulo: 'Usuarios', detalle: 'Cuenta eliminada permanentemente',            severity: 'danger'  },
];

@Component({
  selector: 'app-admin-analiticas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-analiticas.component.html',
  styleUrl: './admin-analiticas.component.scss',
})
export class AdminAnaliticasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('retentionChartRef') retentionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('usageChartRef') usageChartRef!: ElementRef<HTMLCanvasElement>;

  private analyticsService = inject(AnalyticsService);
  private cdr = inject(ChangeDetectorRef);

  activeTab = signal<TabId>('metricas');
  topMetrics = signal<TopMetric[]>([...METRIC_BASE]);
  loading = signal(true);

  auditLogs = signal<AuditLog[]>([]);
  severityConfig = SEVERITY_CONFIG;

  usagePersonal = signal(0);
  usageEmpresarial = signal(0);

  logFilterAction = 'todas';
  logFilterDate = '';

  private retentionChart: Chart<'line', number[], string> | null = null;
  private usageChart: Chart<'doughnut', number[], string> | null = null;

  ngAfterViewInit(): void {
    this.buildRetentionChart([], []);
    this.buildUsageChart(50, 50);
    this.loadData();
  }

  ngOnDestroy(): void {
    this.retentionChart?.destroy();
    this.usageChart?.destroy();
  }

  setTab(tab: TabId): void {
    this.activeTab.set(tab);
    if (tab === 'metricas') {
      setTimeout(() => {
        const kpis = this.topMetrics();
        const currentRetentionData = this.retentionChart?.data.datasets[0].data as number[] ?? [];
        const currentRetentionLabels = this.retentionChart?.data.labels as string[] ?? [];
        const personal = parseFloat(kpis[0]?.value ?? '50');
        const empresarial = 100 - personal;
        this.retentionChart?.destroy();
        this.usageChart?.destroy();
        this.buildRetentionChart(currentRetentionLabels, currentRetentionData);
        this.buildUsageChart(personal, empresarial);
      }, 0);
    }
  }

  getSeverity(log: AuditLog) {
    return this.severityConfig[log.severity];
  }

  private loadData(): void {
    forkJoin({
      kpis: this.analyticsService.getAnaliticasKpis(),
      retention: this.analyticsService.getRetention(12),
      usage: this.analyticsService.getUsageSplit(),
    }).subscribe({
      next: ({ kpis, retention, usage }) => {
        const avgSession = kpis.avg_session_minutes < 1 && kpis.avg_session_minutes > 0
          ? '< 1 min'
          : `${Math.max(0, Math.round(kpis.avg_session_minutes))} min`;
        this.topMetrics.set([
          { ...METRIC_BASE[0], value: kpis.mau.toLocaleString('es-ES') },
          { ...METRIC_BASE[1], value: kpis.dau.toLocaleString('es-ES') },
          { ...METRIC_BASE[2], value: `${kpis.churn_rate}%` },
          { ...METRIC_BASE[3], value: avgSession },
        ]);
        this.usagePersonal.set(usage.personal);
        this.usageEmpresarial.set(usage.empresarial);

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
      },
      error: () => {
        this.loading.set(false);
        this.cdr.markForCheck();
      },
    });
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
