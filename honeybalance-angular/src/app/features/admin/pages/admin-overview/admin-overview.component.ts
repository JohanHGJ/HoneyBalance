import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface MetricCard {
  label: string;
  value: string;
  trend: string;
  positive: boolean;
  iconPath: string;
  color: string;
  colorDim: string;
}

interface ActivityItem {
  initials: string;
  name: string;
  action: string;
  time: string;
  color: string;
}

interface Shortcut {
  label: string;
  route: string;
  iconPath: string;
  color: string;
  colorDim: string;
}

const METRIC_CARDS: MetricCard[] = [
  {
    label: 'Total Usuarios',
    value: '1,284',
    trend: '▲ +5.2%',
    positive: true,
    iconPath: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
    color: '#FFD8A9',
    colorDim: 'rgba(255,216,169,0.12)',
  },
  {
    label: 'Usuarios Activos',
    value: '847',
    trend: '▲ +3.1%',
    positive: true,
    iconPath: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8M16 11l2 2 4-4',
    color: '#10B981',
    colorDim: 'rgba(16,185,129,0.12)',
  },
  {
    label: 'Reportes Pendientes',
    value: '23',
    trend: '▼ −2 hoy',
    positive: false,
    iconPath: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
    color: '#F59E0B',
    colorDim: 'rgba(245,158,11,0.12)',
  },
  {
    label: 'Contactos Sin Revisar',
    value: '8',
    trend: '▲ +3 nuevos',
    positive: false,
    iconPath: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
    color: '#F43F5E',
    colorDim: 'rgba(244,63,94,0.12)',
  },
  {
    label: 'Uptime Sistema',
    value: '99.8%',
    trend: '▲ estable',
    positive: true,
    iconPath: 'M22 12h-4l-3 9L9 3l-3 9H2',
    color: '#10B981',
    colorDim: 'rgba(16,185,129,0.12)',
  },
];

const RECENT_ACTIVITY: ActivityItem[] = [
  { initials: 'MA', name: 'María Almanza', action: 'Cambió rol de usuario a Admin', time: 'Hace 5 min', color: '#8B5CF6' },
  { initials: 'JR', name: 'Juan Rodríguez', action: 'Nuevo reporte enviado al sistema', time: 'Hace 22 min', color: '#FFD8A9' },
  { initials: 'SI', name: 'Sistema', action: 'Backup automático completado (4.2 GB)', time: 'Hace 1h', color: '#10B981' },
  { initials: 'CG', name: 'Carlos García', action: 'Inició sesión desde nuevo dispositivo', time: 'Hace 2h', color: '#F59E0B' },
  { initials: 'LP', name: 'Laura Pérez', action: 'Cuenta desactivada por inactividad', time: 'Hace 3h', color: '#F43F5E' },
];

const SHORTCUTS: Shortcut[] = [
  { label: 'Nuevo Usuario', route: '/admin/usuarios', iconPath: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8M19 8v6M22 11h-6', color: '#8B5CF6', colorDim: 'rgba(139,92,246,0.1)' },
  { label: 'Ver Analíticas', route: '/admin/analiticas', iconPath: 'M18 20V10M12 20V4M6 20v-6', color: '#10B981', colorDim: 'rgba(16,185,129,0.1)' },
  { label: 'Gestionar Roles', route: '/admin/roles', iconPath: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', color: '#FFD8A9', colorDim: 'rgba(255,216,169,0.1)' },
  { label: 'Logs de Auditoría', route: '/admin/analiticas', iconPath: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8', color: '#F59E0B', colorDim: 'rgba(245,158,11,0.1)' },
];

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-overview.component.html',
  styleUrl: './admin-overview.component.scss',
})
export class AdminOverviewComponent implements AfterViewInit, OnDestroy {
  @ViewChild('usersChartRef') usersChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('activityChartRef') activityChartRef!: ElementRef<HTMLCanvasElement>;

  metricCards = METRIC_CARDS;
  recentActivity = RECENT_ACTIVITY;
  shortcuts = SHORTCUTS;

  today = new Date().toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  private usersChart: Chart<'line', number[], string> | null = null;
  private activityChart: Chart<'bar', number[], string> | null = null;

  ngAfterViewInit(): void {
    this.buildUsersChart();
    this.buildActivityChart();
  }

  ngOnDestroy(): void {
    this.usersChart?.destroy();
    this.activityChart?.destroy();
  }

  private buildUsersChart(): void {
    if (!this.usersChartRef?.nativeElement) return;
    this.usersChart = new Chart(this.usersChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: ['Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr'],
        datasets: [
          {
            label: 'Usuarios',
            data: [920, 980, 1050, 1100, 1210, 1284],
            borderColor: '#FFD8A9',
            backgroundColor: 'rgba(255,216,169,0.08)',
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#FFD8A9',
            pointBorderColor: '#FFD8A9',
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
            borderColor: 'rgba(255,216,169,0.2)',
            borderWidth: 1,
            padding: 10,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#707085', font: { size: 11, family: 'Inter' } },
            border: { display: false },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#707085', font: { size: 11, family: 'Inter' } },
            border: { display: false },
          },
        },
      },
    });
  }

  private buildActivityChart(): void {
    if (!this.activityChartRef?.nativeElement) return;
    this.activityChart = new Chart(this.activityChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
        datasets: [
          {
            label: 'Acciones',
            data: [142, 198, 165, 230, 187, 74, 42],
            backgroundColor: 'rgba(255,216,169,0.65)',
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
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            borderColor: 'rgba(255,216,169,0.2)',
            borderWidth: 1,
            padding: 10,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#707085', font: { size: 11, family: 'Inter' } },
            border: { display: false },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#707085', font: { size: 11, family: 'Inter' } },
            border: { display: false },
          },
        },
      },
    });
  }
}
