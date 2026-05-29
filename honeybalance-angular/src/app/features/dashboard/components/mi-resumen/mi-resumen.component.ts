import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { DashboardPersonalService, Transaccion } from '../../services/dashboard-personal.service';
import { HbIconComponent } from '../../../../shared/components/icon/hb-icon.component';
import { MetasService } from '../../../metas/services/metas.service';
import { Meta } from '../../../metas/models/meta.model';
import { KpiCardComponent } from './kpi-card/kpi-card.component';
import { GraficaFlujoComponent } from './grafica-flujo/grafica-flujo.component';
import { TransaccionesRecientesComponent } from './transacciones-recientes/transacciones-recientes.component';
import { MiResumenSkeletonComponent } from './mi-resumen-skeleton/mi-resumen-skeleton.component';
import { ConfiguracionesUsuarioService } from '../../../../core/services/configuraciones-usuario.service';

export interface KpiCardData {
  label: string;
  value: string;
  iconName: string;
  changeText: string;
  positive: boolean;
  accentColor: string;
  dimColor: string;
  showTooltip: boolean;
  tooltipTitle: string;
  tooltipText: string;
}

@Component({
  selector: 'app-mi-resumen',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    HbIconComponent,
    KpiCardComponent,
    GraficaFlujoComponent,
    TransaccionesRecientesComponent,
    MiResumenSkeletonComponent,
  ],
  templateUrl: './mi-resumen.component.html',
  styleUrl: './mi-resumen.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiResumenComponent implements OnInit, AfterViewInit, OnDestroy {
  private svc = inject(DashboardPersonalService);
  private configSvc = inject(ConfiguracionesUsuarioService);
  metasSvc = inject(MetasService);

  /** Moneda activa, reactiva desde configuración del usuario */
  readonly moneda = toSignal(this.configSvc.configLocal$, {
    initialValue: this.configSvc.obtenerConfiguracionCombinada(),
  });

  loading = signal(true);
  barrasAnimadas = signal(false);

  /** Computed reactivos — se actualizan automáticamente cuando cambia transacciones en Mis Gastos */
  kpiCards = computed<KpiCardData[]>(() => {
    const txs = this.svc.transacciones();
    const ingresosTxs = txs.filter((t) => t.monto > 0);
    const gastosTxs = txs.filter((t) => t.monto < 0);
    const ingreso = ingresosTxs.reduce((s, t) => s + t.monto, 0);
    const gasto = gastosTxs.reduce((s, t) => s + Math.abs(t.monto), 0);
    const ahorro = ingreso - gasto;
    const tasa = ingreso > 0 ? ((ahorro / ingreso) * 100).toFixed(1) : '0.0';
    const patrimonio = this.svc.calcularPatrimonioNeto();

    return [
      {
        label: 'Patrimonio Neto',
        value: this.fmt(patrimonio),
        iconName: 'wallet',
        changeText: 'vs mes anterior',
        positive: true,
        accentColor: '#FFD8A9',
        dimColor: 'rgba(255,216,169,0.15)',
        showTooltip: true,
        tooltipTitle: 'Patrimonio Neto',
        tooltipText:
          'Es todo lo que tienes (cuentas, ahorros, inversiones) menos todo lo que debes (deudas, préstamos). Si el número es positivo, vas bien.',
      },
      {
        label: 'Ingresos del mes',
        value: this.fmt(ingreso),
        iconName: 'trending-up',
        changeText: `${ingresosTxs.length} ingresos registrados`,
        positive: true,
        accentColor: '#10B981',
        dimColor: 'rgba(16,185,129,0.15)',
        showTooltip: false,
        tooltipTitle: '',
        tooltipText: '',
      },
      {
        label: 'Gastos del mes',
        value: this.fmt(gasto),
        iconName: 'trending-down',
        changeText: `${gastosTxs.length} gastos registrados`,
        positive: false,
        accentColor: '#F43F5E',
        dimColor: 'rgba(244,63,94,0.15)',
        showTooltip: false,
        tooltipTitle: '',
        tooltipText: '',
      },
      {
        label: 'Ahorro del mes',
        value: this.fmt(Math.abs(ahorro)),
        iconName: 'piggy-bank',
        changeText: `Tasa: ${tasa}% de ingresos`,
        positive: ahorro >= 0,
        accentColor: ahorro >= 0 ? '#10B981' : '#F43F5E',
        dimColor: ahorro >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',
        showTooltip: true,
        tooltipTitle: 'Tasa de ahorro',
        tooltipText:
          'Qué porcentaje de tus ingresos estás guardando. Lo ideal es ahorrar al menos el 20% de lo que ganas cada mes.',
      },
    ];
  });

  allTransacciones = this.svc.transacciones;

  transaccionesRecientes = computed<Transaccion[]>(() =>
    [...this.svc.transacciones()]
      .sort(
        (a, b) => this.parseLocalDate(b.fecha).getTime() - this.parseLocalDate(a.fecha).getTime(),
      )
      .slice(0, 6),
  );

  ngOnInit(): void {
    this.svc.cargarTransacciones();

    // Esperar a que el servicio termine de cargar para quitar skeleton
    const checkLoaded = setInterval(() => {
      if (!this.svc.loading()) {
        clearInterval(checkLoaded);
        this.loading.set(false);
        setTimeout(() => this.barrasAnimadas.set(true), 60);
      }
    }, 100);

    // Fallback: quitar skeleton después de 5s máximo
    setTimeout(() => {
      clearInterval(checkLoaded);
      this.loading.set(false);
      setTimeout(() => this.barrasAnimadas.set(true), 60);
    }, 5000);
  }

  ngAfterViewInit(): void {
    /* barras se activan desde ngOnInit */
  }

  ngOnDestroy(): void {
    /* cleanup placeholder */
  }

  private parseLocalDate(fecha: string): Date {
    const [y, m, d] = fecha.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  private fmt(n: number): string {
    const currency = this.moneda().moneda || 'COP';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  }

  fmtMeta(n: number): string {
    return this.fmt(n);
  }

  pct(meta: Meta): number {
    if (!meta.montoObjetivo || meta.montoObjetivo === 0) return 0;
    return Math.min(Math.round((meta.montoActual / meta.montoObjetivo) * 100), 100);
  }

  getDelay(i: number): string {
    return `${i * 80}ms`;
  }

  formatFecha(fecha?: string): string {
    if (!fecha) return '';
    const [y, m] = fecha.split('T')[0].split('-').map(Number);
    const str = new Date(y, m - 1, 1).toLocaleDateString('es-MX', {
      month: 'short',
      year: 'numeric',
    });
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/\.$/, '');
  }
}
