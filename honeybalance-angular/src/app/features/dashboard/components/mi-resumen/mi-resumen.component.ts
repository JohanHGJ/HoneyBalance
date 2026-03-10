import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DashboardPersonalService,
  MetaAhorro,
  Transaccion,
} from '../../services/dashboard-personal.service';
import { KpiCardComponent } from './kpi-card/kpi-card.component';
import { MetasAhorroPanelComponent } from './metas-ahorro-panel/metas-ahorro-panel.component';
import { GraficaFlujoComponent, PuntoFlujo } from './grafica-flujo/grafica-flujo.component';
import { TransaccionesRecientesComponent } from './transacciones-recientes/transacciones-recientes.component';
import { MiResumenSkeletonComponent } from './mi-resumen-skeleton/mi-resumen-skeleton.component';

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
    KpiCardComponent,
    MetasAhorroPanelComponent,
    GraficaFlujoComponent,
    TransaccionesRecientesComponent,
    MiResumenSkeletonComponent,
  ],
  templateUrl: './mi-resumen.component.html',
  styleUrl: './mi-resumen.component.scss',
})
export class MiResumenComponent implements OnInit {
  private svc = inject(DashboardPersonalService);

  loading = signal(true);
  metas: MetaAhorro[] = [];
  transaccionesRecientes: Transaccion[] = [];
  kpiCards: KpiCardData[] = [];
  datosFlujo: PuntoFlujo[] = [];

  ngOnInit(): void {
    this.buildData();
    setTimeout(() => this.loading.set(false), 900);
  }

  private buildData(): void {
    this.metas                  = this.svc.getMetas();
    this.transaccionesRecientes = this.svc.getTransaccionesRecientes(6);

    const ingreso    = this.svc.calcularIngresoMes();
    const gasto      = this.svc.calcularGastoMes();
    const ahorro     = this.svc.calcularAhorroMes();
    const tasa       = this.svc.calcularTasaAhorro();
    const patrimonio = this.svc.calcularPatrimonioNeto();

    this.kpiCards = [
      {
        label:        'Patrimonio Neto',
        value:        this.fmt(patrimonio),
        iconName:     'wallet',
        changeText:   'vs mes anterior',
        positive:     true,
        accentColor:  '#FFD8A9',
        dimColor:     'rgba(255,216,169,0.15)',
        showTooltip:  true,
        tooltipTitle: 'Patrimonio Neto',
        tooltipText:  'Es todo lo que tienes (cuentas, ahorros, inversiones) menos todo lo que debes (deudas, préstamos). Si el número es positivo, vas bien.',
      },
      {
        label:        'Ingresos del mes',
        value:        this.fmt(ingreso),
        iconName:     'trending-up',
        changeText:   '+12% vs enero',
        positive:     true,
        accentColor:  '#10B981',
        dimColor:     'rgba(16,185,129,0.15)',
        showTooltip:  false,
        tooltipTitle: '',
        tooltipText:  '',
      },
      {
        label:        'Gastos del mes',
        value:        this.fmt(gasto),
        iconName:     'trending-down',
        changeText:   '83% del presupuesto',
        positive:     false,
        accentColor:  '#F43F5E',
        dimColor:     'rgba(244,63,94,0.15)',
        showTooltip:  false,
        tooltipTitle: '',
        tooltipText:  '',
      },
      {
        label:        'Ahorro del mes',
        value:        this.fmt(ahorro),
        iconName:     'piggy-bank',
        changeText:   `Tasa: ${tasa}% de ingresos`,
        positive:     ahorro >= 0,
        accentColor:  ahorro >= 0 ? '#10B981' : '#F43F5E',
        dimColor:     ahorro >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',
        showTooltip:  true,
        tooltipTitle: 'Tasa de ahorro',
        tooltipText:  'Qué porcentaje de tus ingresos estás guardando. Lo ideal es ahorrar al menos el 20% de lo que ganas cada mes.',
      },
    ];

    this.datosFlujo = this.buildDatosFlujo();
  }

  /** Genera datos de los últimos 6 meses para la gráfica D3 */
  private buildDatosFlujo(): PuntoFlujo[] {
    const mesesAbbr = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const todasTx   = this.svc.getTransaccionesRecientes(50);
    const ahora     = new Date();
    const resultado: PuntoFlujo[] = [];

    for (let i = 5; i >= 0; i--) {
      const fecha  = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      const mesIdx = fecha.getMonth();
      const anio   = fecha.getFullYear();

      const txMes = todasTx.filter(t => {
        const ft = new Date(t.fecha);
        return ft.getMonth() === mesIdx && ft.getFullYear() === anio;
      });

      const ingresos = txMes
        .filter(t => t.monto > 0)
        .reduce((s, t) => s + t.monto, 0);

      const gastos = txMes
        .filter(t => t.monto < 0)
        .reduce((s, t) => s + Math.abs(t.monto), 0);

      resultado.push({
        mes: mesesAbbr[mesIdx],
        fecha,
        ingresos,
        gastos,
        ahorro: Math.max(0, ingresos - gastos),
      });
    }

    return resultado;
  }

  private fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(n);
  }
}
