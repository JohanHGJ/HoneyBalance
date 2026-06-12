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
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { forkJoin } from 'rxjs';
import { AnalyticsService } from '../../services/analytics.service';
import { AdminMensajesService } from '../../services/admin-mensajes.service';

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

const METRIC_CARDS_BASE: MetricCard[] = [
  {
    label: 'Total Usuarios',
    value: '—',
    trend: '',
    positive: true,
    iconPath: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
    color: '#FFD8A9',
    colorDim: 'rgba(255,216,169,0.12)',
  },
  {
    label: 'Usuarios Activos',
    value: '—',
    trend: '',
    positive: true,
    iconPath: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8M16 11l2 2 4-4',
    color: '#10B981',
    colorDim: 'rgba(16,185,129,0.12)',
  },
  {
    label: 'Contactos Sin Revisar',
    value: '—',
    trend: '',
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


const SHORTCUTS: Shortcut[] = [
  { label: 'Ver Usuarios', route: '/admin/usuarios', iconPath: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75', color: '#8B5CF6', colorDim: 'rgba(139,92,246,0.1)' },
  { label: 'Mensajes', route: '/admin/mensajes', iconPath: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6', color: '#F43F5E', colorDim: 'rgba(244,63,94,0.1)' },
  { label: 'Gestionar Roles', route: '/admin/roles', iconPath: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', color: '#FFD8A9', colorDim: 'rgba(255,216,169,0.1)' },
  { label: 'Ver Analíticas', route: '/admin/analiticas', iconPath: 'M18 20V10M12 20V4M6 20v-6', color: '#10B981', colorDim: 'rgba(16,185,129,0.1)' },
];

function timeAgo(isoDate: string): string {
  const now = new Date();
  const then = new Date(isoDate);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Ahora';
  if (diffMins < 60) return `Hace ${diffMins} min`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Hace ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Hace ${diffDays}d`;
}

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

  private analyticsService = inject(AnalyticsService);
  private mensajesService = inject(AdminMensajesService);
  private cdr = inject(ChangeDetectorRef);

  metricCards = signal<MetricCard[]>([...METRIC_CARDS_BASE]);
  recentActivity = signal<ActivityItem[]>([]);
  shortcuts = SHORTCUTS;
  loading = signal(true);

  today = new Date().toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  private usersChart: Chart<'line', number[], string> | null = null;
  private activityChart: Chart<'bar', number[], string> | null = null;

  ngAfterViewInit(): void {
    this.buildUsersChart([], []);
    this.buildActivityChart([], []);
    this.loadData();
  }

  ngOnDestroy(): void {
    this.usersChart?.destroy();
    this.activityChart?.destroy();
  }

  private loadData(): void {
    forkJoin({
      kpis: this.analyticsService.getOverviewKpis(),
      growth: this.analyticsService.getUserGrowth(6),
      activity: this.analyticsService.getDailyActivity(7),
    }).subscribe({
      next: ({ kpis, growth, activity }) => {
        const updated = [...METRIC_CARDS_BASE];
        updated[0] = { ...updated[0], value: kpis.total_usuarios.toLocaleString('es-ES') };
        updated[1] = { ...updated[1], value: kpis.usuarios_activos.toLocaleString('es-ES') };
        updated[2] = { ...updated[2], value: String(kpis.contactos_sin_revisar) };
        this.metricCards.set(updated);

        if (this.usersChart && growth.length) {
          this.usersChart.data.labels = growth.map((p) => p.label);
          this.usersChart.data.datasets[0].data = growth.map((p) => p.count);
          this.usersChart.update();
        }

        if (this.activityChart && activity.length) {
          this.activityChart.data.labels = activity.map((p) => p.label);
          this.activityChart.data.datasets[0].data = activity.map((p) => p.count);
          this.activityChart.update();
        }

        this.loading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading.set(false);
        this.cdr.markForCheck();
      },
    });

    this.mensajesService.getMensajes(1, 5).subscribe({
      next: (data) => {
        const items: ActivityItem[] = data.items.map((m) => {
          const initials = m.nombre.split(' ').slice(0, 2).map((w: string) => w[0] ?? '').join('').toUpperCase();
          const hasReply = m.respuesta !== null;
          return {
            initials,
            name: m.nombre,
            action: hasReply ? `Respondido: ${m.asunto || 'mensaje'}` : `Nuevo mensaje: ${m.asunto || 'sin asunto'}`,
            time: timeAgo(m.fechaEnvio),
            color: hasReply ? '#10B981' : '#F43F5E',
          };
        });
        this.recentActivity.set(items);
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  private buildUsersChart(labels: string[], data: number[]): void {
    if (!this.usersChartRef?.nativeElement) return;
    this.usersChart = new Chart(this.usersChartRef.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Usuarios',
            data,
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
          x: { grid: { display: false }, ticks: { color: '#707085', font: { size: 11, family: 'Inter' } }, border: { display: false } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#707085', font: { size: 11, family: 'Inter' } }, border: { display: false } },
        },
      },
    });
  }

  private buildActivityChart(labels: string[], data: number[]): void {
    if (!this.activityChartRef?.nativeElement) return;
    this.activityChart = new Chart(this.activityChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Sesiones',
            data,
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
          x: { grid: { display: false }, ticks: { color: '#707085', font: { size: 11, family: 'Inter' } }, border: { display: false } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#707085', font: { size: 11, family: 'Inter' } }, border: { display: false } },
        },
      },
    });
  }
}
