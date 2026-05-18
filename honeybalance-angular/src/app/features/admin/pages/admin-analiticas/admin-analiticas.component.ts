import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';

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

const TOP_METRICS: TopMetric[] = [
  { label: 'MAU',         value: '847',    sub: 'Usuarios activos al mes',    color: '#FFD8A9', colorDim: 'rgba(255,216,169,0.12)' },
  { label: 'DAU',         value: '312',    sub: 'Usuarios activos al día',    color: '#8B5CF6', colorDim: 'rgba(139,92,246,0.12)' },
  { label: 'Churn Rate',  value: '2.3%',   sub: 'Usuarios perdidos / mes',    color: '#F43F5E', colorDim: 'rgba(244,63,94,0.12)' },
  { label: 'Avg Session', value: '18 min', sub: 'Tiempo promedio de sesión',  color: '#10B981', colorDim: 'rgba(16,185,129,0.12)' },
];

const AUDIT_LOGS: AuditLog[] = [
  { timestamp: '2025-05-14 10:32:41', usuario: 'María A.',    accion: 'ROLE_CHANGE',   modulo: 'Admin',    detalle: 'Usuario #42 promovido a Admin',            severity: 'warning' },
  { timestamp: '2025-05-14 10:28:15', usuario: 'Sistema',     accion: 'BACKUP',        modulo: 'Sistema',  detalle: 'Backup diario completado (4.2 GB)',         severity: 'info' },
  { timestamp: '2025-05-14 09:55:02', usuario: 'Juan R.',     accion: 'LOGIN_FAIL',    modulo: 'Auth',     detalle: '3er intento fallido de inicio de sesión',   severity: 'danger' },
  { timestamp: '2025-05-14 09:41:18', usuario: 'Carlos G.',   accion: 'USER_UPDATE',   modulo: 'Usuarios', detalle: 'Perfil actualizado correctamente',           severity: 'info' },
  { timestamp: '2025-05-14 08:20:05', usuario: 'Sistema',     accion: 'MAINTENANCE',   modulo: 'Sistema',  detalle: 'Optimización de base de datos completada',   severity: 'info' },
  { timestamp: '2025-05-13 22:11:34', usuario: 'Laura P.',    accion: 'ACCOUNT_DEACT', modulo: 'Usuarios', detalle: 'Cuenta desactivada por 90 días de inactividad', severity: 'warning' },
  { timestamp: '2025-05-13 18:05:22', usuario: 'Andrés S.',   accion: 'EXPORT',        modulo: 'Reportes', detalle: 'Exportación de reporte Q1 a PDF',           severity: 'info' },
  { timestamp: '2025-05-13 15:44:07', usuario: 'Sistema',     accion: 'ALERT',         modulo: 'Monitor',  detalle: 'CPU > 85% detectado durante 5 min',          severity: 'warning' },
  { timestamp: '2025-05-13 14:02:59', usuario: 'Diego M.',    accion: 'ROLE_CHANGE',   modulo: 'Admin',    detalle: 'Usuario #77 degradado a Solo Lectura',        severity: 'warning' },
  { timestamp: '2025-05-13 11:30:45', usuario: 'Sistema',     accion: 'BACKUP',        modulo: 'Sistema',  detalle: 'Snapshot semanal almacenado (12.8 GB)',       severity: 'info' },
  { timestamp: '2025-05-13 09:15:33', usuario: 'Sofía V.',    accion: 'LOGIN',         modulo: 'Auth',     detalle: 'Inicio de sesión desde nuevo dispositivo',   severity: 'warning' },
  { timestamp: '2025-05-12 20:08:14', usuario: 'Roberto F.',  accion: 'USER_DELETE',   modulo: 'Usuarios', detalle: 'Cuenta #103 eliminada permanentemente',       severity: 'danger' },
  { timestamp: '2025-05-12 16:55:01', usuario: 'Sistema',     accion: 'UPDATE',        modulo: 'Sistema',  detalle: 'Actualización de seguridad v2.8.1 aplicada',  severity: 'info' },
  { timestamp: '2025-05-12 13:20:48', usuario: 'María A.',    accion: 'CONFIG_CHANGE', modulo: 'Admin',    detalle: 'Política de contraseñas actualizada',         severity: 'warning' },
  { timestamp: '2025-05-12 10:45:30', usuario: 'Juan R.',     accion: 'EXPORT',        modulo: 'Reportes', detalle: 'Exportación masiva de usuarios (CSV)',        severity: 'info' },
  { timestamp: '2025-05-11 17:33:22', usuario: 'Sistema',     accion: 'LOGIN_FAIL',    modulo: 'Auth',     detalle: 'Múltiples intentos fallidos desde IP sospechosa', severity: 'danger' },
  { timestamp: '2025-05-11 09:10:05', usuario: 'Ana C.',      accion: 'USER_UPDATE',   modulo: 'Usuarios', detalle: 'Correo electrónico actualizado',              severity: 'info' },
];

const SEVERITY_CONFIG: Record<LogSeverity, { label: string; color: string; bg: string }> = {
  info:    { label: 'Info',     color: '#FFD8A9', bg: 'rgba(255,216,169,0.14)' },
  warning: { label: 'Aviso',   color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
  danger:  { label: 'Crítico', color: '#F43F5E', bg: 'rgba(244,63,94,0.14)' },
};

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

  activeTab = signal<TabId>('metricas');

  topMetrics = TOP_METRICS;
  auditLogs = AUDIT_LOGS;
  severityConfig = SEVERITY_CONFIG;

  logFilterAction = 'todas';
  logFilterDate = '';

  private retentionChart: Chart<'line', number[], string> | null = null;
  private usageChart: Chart<'doughnut', number[], string> | null = null;

  ngAfterViewInit(): void {
    this.buildMetricCharts();
  }

  ngOnDestroy(): void {
    this.retentionChart?.destroy();
    this.usageChart?.destroy();
  }

  setTab(tab: TabId): void {
    this.activeTab.set(tab);
    if (tab === 'metricas') {
      setTimeout(() => this.buildMetricCharts(), 0);
    }
  }

  getSeverity(log: AuditLog) {
    return this.severityConfig[log.severity];
  }

  private buildMetricCharts(): void {
    this.retentionChart?.destroy();
    this.usageChart?.destroy();

    if (this.retentionChartRef?.nativeElement) {
      this.retentionChart = new Chart(this.retentionChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: ['May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr'],
          datasets: [
            {
              label: 'Retención %',
              data: [78, 80, 77, 82, 85, 83, 87, 86, 88, 84, 89, 91],
              borderColor: '#10B981',
              backgroundColor: 'rgba(16,185,129,0.08)',
              borderWidth: 2,
              pointRadius: 4,
              pointBackgroundColor: '#10B981',
              tension: 0.4,
              fill: true,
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
              min: 60, max: 100,
              grid: { color: 'rgba(255,255,255,0.04)' },
              ticks: { color: '#707085', font: { size: 11, family: 'Inter' }, callback: (v) => v + '%' },
              border: { display: false },
            },
          },
        },
      });
    }

    if (this.usageChartRef?.nativeElement) {
      this.usageChart = new Chart(this.usageChartRef.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['Módulo Personal', 'Módulo Empresarial'],
          datasets: [
            {
              data: [68, 32],
              backgroundColor: ['rgba(255,216,169,0.85)', 'rgba(245,158,11,0.75)'],
              borderColor: ['#FFD8A9', '#F59E0B'],
              borderWidth: 2,
              hoverOffset: 8,
            },
          ],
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
}
