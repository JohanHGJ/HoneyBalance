import { Component, computed, inject, signal, ViewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { ChartOptions } from 'chart.js';

import { ThemeService } from '../../../../core/services/theme.service';
import { EntornoStorageService } from '../../services/entorno-storage.service';
import { valorReal } from '../../services/ipc.service';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { PuntoProyeccion } from '../../models/ahorro-meta.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigAhorroMeta } from '../../models/plantilla-config.model';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';
import { generarId, fechaHoy } from '../../utils/format.util';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializeAhorroMeta } from '../../services/pdf-serializers';
import { calcularProyeccionAhorro } from '../../utils/interest.util';
import { fadeSlide, staggerFade } from '../../animations/entornos-animations';

@Component({
  selector: 'app-ahorro-meta',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    BaseChartDirective,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './ahorro-meta.component.html',
  styleUrl: './ahorro-meta.component.scss',
  animations: [fadeSlide, staggerFade],
  providers: [provideCharts(withDefaultRegisterables())],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AhorroMetaComponent {
  private storage = inject(EntornoStorageService);
  private prefs = inject(UserPreferencesService);
  private exportPdf = inject(ExportPdfService);
  private themeService = inject(ThemeService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('ahorro-meta') === 'predeterminada');
  readonly currencySymbol = computed(() => this.prefs.currencySymbol());

  // Plantilla personalizada
  mostrarGraficoPlantilla = signal(true);
  mostrarHitosPlantilla = signal(true);

  @ViewChild(BaseChartDirective) chartDirective?: BaseChartDirective;

  // Inputs del formulario
  nombreMeta = signal('');
  montoMeta = signal(0);
  ahorroAcumulado = signal(0);
  plazoMeses = signal(12);
  tasaRendimiento = signal(0);
  aporteExtra = signal(0);

  // Estado de UI
  mostrarResultados = signal(false);
  guardado = signal(false);
  editandoId = signal<string | null>(null);
  proyeccion = signal<PuntoProyeccion[]>([]);

  // KPIs (computed)
  faltante = computed(() => {
    const diff = this.montoMeta() - this.ahorroAcumulado();
    return diff > 0 ? diff : 0;
  });

  aporteMensualNecesario = computed(() => {
    const meses = this.plazoMeses();
    const faltante = this.faltante();
    if (meses <= 0 || faltante <= 0) return 0;

    const aporteExtra = this.aporteExtra();
    const tasaMensual = this.tasaRendimiento() / 100 / 12;

    if (tasaMensual <= 0) {
      return Math.max(Math.ceil(faltante / meses) - aporteExtra, 0);
    }

    const factorCrecimiento = Math.pow(1 + tasaMensual, meses);
    const valorFuturoInicial = this.ahorroAcumulado() * factorCrecimiento;
    const faltanteConRendimiento = this.montoMeta() - valorFuturoInicial;
    if (faltanteConRendimiento <= 0) return 0;

    const factorAnualidad = (factorCrecimiento - 1) / tasaMensual;
    if (factorAnualidad <= 0) {
      return Math.max(Math.ceil(faltante / meses) - aporteExtra, 0);
    }

    const aporteTotalRequerido = faltanteConRendimiento / factorAnualidad;
    return Math.max(Math.ceil(aporteTotalRequerido - aporteExtra), 0);
  });

  aporteTotalMensual = computed(() => this.aporteMensualNecesario() + this.aporteExtra());

  mesAlcanzaMeta = computed(() => {
    const proy = this.proyeccion();
    if (proy.length === 0) return 0;
    const meta = this.montoMeta();
    const punto = proy.find((p) => p.total >= meta);
    return punto ? punto.mes : 0;
  });

  porcentajeProgreso = computed(() => {
    if (this.montoMeta() <= 0) return 0;
    return Math.min((this.ahorroAcumulado() / this.montoMeta()) * 100, 100);
  });

  totalFinalProyectado = computed(() => {
    const proy = this.proyeccion();
    if (proy.length === 0) return 0;
    return proy[proy.length - 1].total;
  });

  interesGanado = computed(() => {
    const proy = this.proyeccion();
    if (proy.length === 0) return 0;
    return proy[proy.length - 1].interes;
  });

  alcanzaMeta = computed(() => this.totalFinalProyectado() >= this.montoMeta());

  /** Valor final proyectado deflactado por el IPC de referencia (DANE), a poder de compra actual. */
  totalFinalProyectadoReal = computed(() => {
    const proy = this.proyeccion();
    if (proy.length === 0) return 0;
    const ultimo = proy[proy.length - 1];
    return ultimo.totalReal ?? ultimo.total;
  });

  alertaTasaAlta = computed(() => this.tasaRendimiento() > 36); // >3% mensual = inusual para ahorro

  // Datos de la gráfica (ng2-charts)
  chartData = computed(() => {
    const proy = this.proyeccion();
    return {
      labels: proy.map((p) => (p.mes === 0 ? 'Inicio' : `Mes ${p.mes}`)),
      datasets: [
        {
          label: 'Total acumulado',
          data: proy.map((p) => p.total),
          borderColor: '#10B981',
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          fill: true,
          tension: 0.15,
          cubicInterpolationMode: 'monotone' as const,
          pointRadius: 1.5,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: '#10B981',
          borderWidth: 2,
        },
        {
          label: 'Aportado',
          data: proy.map((p) => p.aportado),
          borderColor: '#FFD8A9',
          backgroundColor: 'transparent',
          borderDash: [5, 5],
          tension: 0.15,
          cubicInterpolationMode: 'monotone' as const,
          pointRadius: 1,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: '#FFD8A9',
          borderWidth: 2,
          fill: false,
        },
        {
          label: 'Interés acumulado',
          data: proy.map((p) => p.interes),
          borderColor: '#38BDF8',
          backgroundColor: 'transparent',
          tension: 0.25,
          cubicInterpolationMode: 'monotone' as const,
          pointRadius: 1,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: '#38BDF8',
          borderWidth: 1.6,
          fill: false,
        },
      ],
    };
  });

  chartOptions = computed<ChartOptions<'line'>>(() => {
    const isDark = this.themeService.isDark();
    this.prefs.currency(); // track signal so chart re-computes on currency change
    const textColor = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)';
    const gridColor = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    const tooltipBg = isDark ? 'rgba(10,10,10,0.92)' : 'rgba(255,255,255,0.97)';
    const tooltipTitle = isDark ? '#f5f5f5' : '#0d0d0d';
    const tooltipBody = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.65)';
    const tooltipBorder = isDark ? 'rgba(255,216,169,0.15)' : 'rgba(0,0,0,0.1)';
    return ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        labels: {
          color: textColor,
          font: { size: 12 },
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 16,
        },
      },
      tooltip: {
        backgroundColor: tooltipBg,
        titleColor: tooltipTitle,
        bodyColor: tooltipBody,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed?.y ?? 0;
            return ` ${ctx.dataset.label}: ${this.prefs.formatCurrency(value)}`;
          },
        },
      },
      annotation: {
        annotations: {
          metaLine: {
            type: 'line' as const,
            yMin: this.montoMeta(),
            yMax: this.montoMeta(),
            borderColor: '#F43F5E',
            borderDash: [6, 6],
            borderWidth: 1.5,
            label: {
              display: true,
              content: 'Meta',
              position: 'end' as const,
              color: '#F43F5E',
              font: { size: 11, weight: 'bold' as const },
              backgroundColor: 'rgba(244, 63, 94, 0.15)',
              padding: 4,
            },
          },
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: textColor,
          font: { size: 11 },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 8,
        },
        grid: { color: gridColor },
      },
      y: {
        beginAtZero: false,
        grace: '5%',
        ticks: {
          color: textColor,
          font: { size: 11 },
          callback: (value) => this.prefs.formatCurrency(value as number),
        },
        grid: { color: gridColor },
      },
    },
  });
  });

  // Historial
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('ahorro-meta');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  constructor() {
    this.todosLosRegistros.set(this.storage.obtenerRegistros('ahorro-meta'));
    this.storage.obtenerRegistros$('ahorro-meta').pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('ahorro-meta') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigAhorroMeta>('ahorro-meta');
    if (!plantilla) return;

    const c = plantilla.config;
    this.tasaRendimiento.set(c.tasaRendimientoDefault);
    this.mostrarGraficoPlantilla.set(c.mostrarGrafico);
    this.mostrarHitosPlantilla.set(c.mostrarHitos);
  }

  // Calcular proyección
  calcular(): void {
    if (this.montoMeta() <= 0 || this.plazoMeses() <= 0) return;

    const aporteMensual = this.aporteTotalMensual();
    const proy = calcularProyeccionAhorro(
      this.ahorroAcumulado(),
      aporteMensual,
      this.tasaRendimiento(),
      this.plazoMeses(),
    );

    const proyConValorReal = proy.map((p) => ({ ...p, totalReal: valorReal(p.total, p.mes) }));
    this.proyeccion.set(proyConValorReal);
    this.mostrarResultados.set(true);
  }

  // Guardar análisis
  guardarAnalisis(): void {
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? generarId(),
      fecha: fechaHoy(),
      titulo: this.nombreMeta() || 'Meta de ahorro',
      subtitulo: `${this.prefs.formatCurrency(this.montoMeta())} en ${this.plazoMeses()} meses`,
      valorPrincipal: this.prefs.formatCurrency(this.aporteMensualNecesario()),
      etiqueta: this.alcanzaMeta() ? 'Alcanzable' : 'Ajustar plan',
      tipoPlantilla: this._tipoActivo,
      datos: {
        nombreMeta: this.nombreMeta(),
        montoMeta: this.montoMeta(),
        ahorroAcumulado: this.ahorroAcumulado(),
        plazoMeses: this.plazoMeses(),
        tasaRendimiento: this.tasaRendimiento(),
        aporteExtra: this.aporteExtra(),
        aporteMensual: this.aporteMensualNecesario(),
        totalFinalProyectado: this.totalFinalProyectado(),
        interesGanado: this.interesGanado(),
      },
    };

    if (this.editandoId()) {
      this.storage.actualizar('ahorro-meta', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.storage.guardar('ahorro-meta', registro);
    }

    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  // Handlers del historial
  onEditar(registro: RegistroGuardado): void {
    const d = registro.datos as {
      nombreMeta?: string;
      montoMeta?: number;
      ahorroAcumulado?: number;
      plazoMeses?: number;
      tasaRendimiento?: number;
      aporteExtra?: number;
    };
    this.nombreMeta.set(d['nombreMeta'] ?? '');
    this.montoMeta.set(d['montoMeta'] ?? 0);
    this.ahorroAcumulado.set(d['ahorroAcumulado'] ?? 0);
    this.plazoMeses.set(d['plazoMeses'] ?? 12);
    this.tasaRendimiento.set(d['tasaRendimiento'] ?? 0);
    this.aporteExtra.set(d['aporteExtra'] ?? 0);
    this.editandoId.set(registro.id);
    this.calcular();
  }

  onEliminar(id: string): void {
    this.storage.eliminar('ahorro-meta', id);
  }

  onLimpiar(): void {
    this.storage.limpiar('ahorro-meta');
  }

  resetFormulario(): void {
    this.nombreMeta.set('');
    this.montoMeta.set(0);
    this.ahorroAcumulado.set(0);
    this.plazoMeses.set(12);
    this.tasaRendimiento.set(0);
    this.aporteExtra.set(0);
    this.proyeccion.set([]);
    this.mostrarResultados.set(false);
    this.editandoId.set(null);
  }

  // Helpers de formato
  formatCurrency(value: number): string {
    return this.prefs.formatCurrency(value);
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const d = datos ?? {
      nombreMeta: this.nombreMeta(),
      montoMeta: this.montoMeta(),
      ahorroAcumulado: this.ahorroAcumulado(),
      plazoMeses: this.plazoMeses(),
      tasaRendimiento: this.tasaRendimiento(),
      aporteExtra: this.aporteExtra(),
      aporteMensual: this.aporteMensualNecesario(),
      totalFinalProyectado: this.totalFinalProyectado(),
      interesGanado: this.interesGanado(),
    };
    const sections = serializeAhorroMeta(d);
    const chartCanvas = this.chartDirective?.chart?.canvas;
    await this.exportPdf.exportModuleToPdf('ahorro-meta', sections, chartCanvas);
  }
}
