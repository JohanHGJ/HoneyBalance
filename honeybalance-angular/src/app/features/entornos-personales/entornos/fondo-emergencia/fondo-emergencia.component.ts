import { Component, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EntornoStorageService } from '../../services/entorno-storage.service';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { generarId, fechaHoy, formatearMoneda } from '../../utils/format.util';
import { fadeSlide, staggerFade, barGrow, collapse } from '../../animations/entornos-animations';
import {
  SituacionLaboral,
  EstabilidadIngresos,
  TipoContrato,
  calcularMesesRecomendados,
  DISTRIBUCION_SUGERIDA,
  HitoFondo,
} from '../../models/fondo-emergencia.model';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializeFondo } from '../../services/pdf-serializers';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigFondoEmergencia } from '../../models/plantilla-config.model';

@Component({
  selector: 'app-fondo-emergencia',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    StepperComponent,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './fondo-emergencia.component.html',
  styleUrl: './fondo-emergencia.component.scss',
  animations: [fadeSlide, staggerFade, barGrow, collapse],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FondoEmergenciaComponent {
  private storage = inject(EntornoStorageService);
  private exportPdf = inject(ExportPdfService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('fondo-emergencia') === 'predeterminada');

  // Stepper
  pasos: PasoStepper[] = [
    { etiqueta: 'Tu perfil' },
    { etiqueta: 'Gastos esenciales' },
    { etiqueta: 'Ahorro actual' },
  ];
  pasoActual = signal(0);

  // Step 1 - Profile
  situacionLaboral = signal<SituacionLaboral | null>(null);
  estabilidad = signal<EstabilidadIngresos | null>(null);
  dependientes = signal<number>(0);
  /** Solo aplica cuando situacionLaboral === 'empleado'. */
  tipoContrato = signal<TipoContrato | null>(null);

  mesesRecomendados = computed(() => {
    if (!this.situacionLaboral() || !this.estabilidad()) return 6;
    return calcularMesesRecomendados({
      situacionLaboral: this.situacionLaboral()!,
      estabilidad: this.estabilidad()!,
      dependientes: this.dependientes(),
      tipoContrato: this.tipoContrato() ?? undefined,
    });
  });

  perfilCompleto = computed(() => this.situacionLaboral() !== null && this.estabilidad() !== null);

  // Step 2 - Essential expenses
  gastoMensual = signal(0);
  fondoIdeal = computed(() => this.gastoMensual() * this.mesesRecomendados());

  // Step 3 - Current savings
  ahorroActual = signal(0);
  aporteMensual = signal(0);
  tasaRendimiento = signal(0);

  // Progress
  progreso = computed(() => {
    const ideal = this.fondoIdeal();
    if (ideal <= 0) return 0;
    return Math.min((this.ahorroActual() / ideal) * 100, 100);
  });

  faltante = computed(() => Math.max(this.fondoIdeal() - this.ahorroActual(), 0));

  // Milestones
  hitos = computed((): HitoFondo[] => {
    const gasto = this.gastoMensual();
    const actual = this.ahorroActual();
    const mesesRec = this.mesesRecomendados();
    return [
      { meses: 1, monto: gasto * 1, alcanzado: actual >= gasto * 1, esIdeal: false },
      { meses: 3, monto: gasto * 3, alcanzado: actual >= gasto * 3, esIdeal: false },
      { meses: 6, monto: gasto * 6, alcanzado: actual >= gasto * 6, esIdeal: false },
      {
        meses: mesesRec,
        monto: gasto * mesesRec,
        alcanzado: actual >= gasto * mesesRec,
        esIdeal: true,
      },
    ];
  });

  // Projection
  mesesParaAlcanzar = computed(() => {
    const faltante = this.fondoIdeal() - this.ahorroActual();
    if (faltante <= 0) return 0;
    const aporte = this.aporteMensual();
    if (aporte <= 0) return 0;
    const r = this.tasaRendimiento() / 100;
    if (r <= 0) return Math.ceil(faltante / aporte);
    // FV annuity inverse: meses = log(1 + faltante*r/aporte) / log(1+r)
    return Math.ceil(Math.log(1 + (faltante * r) / aporte) / Math.log(1 + r));
  });

  // Distribution with amounts
  distribucionConMontos = computed(() => {
    const ideal = this.fondoIdeal();
    return DISTRIBUCION_SUGERIDA.map((d) => ({
      ...d,
      monto: Math.round((ideal * d.porcentaje) / 100),
    }));
  });

  // UI state
  mostrarResultadoFinal = signal(false);
  guardado = signal(false);
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('fondo-emergencia');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  reglasDeOro = [
    'Solo para emergencias reales (no viajes ni compras).',
    'Repon el fondo inmediatamente tras usarlo.',
    'Mantenlo separado de tu cuenta corriente.',
    'Revisalo cada ano: si tus gastos aumentan, tu fondo tambien debe crecer.',
  ];

  constructor() {
    this.todosLosRegistros.set(this.storage.obtenerRegistros('fondo-emergencia'));
    this.storage.obtenerRegistros$('fondo-emergencia').pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('fondo-emergencia') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigFondoEmergencia>('fondo-emergencia');
    if (!plantilla) return;

    const c = plantilla.config;
    this.situacionLaboral.set(c.situacionLaboral);
    this.estabilidad.set(c.estabilidad);
    this.tipoContrato.set(c.tipoContrato);
    this.dependientes.set(c.dependientes);
    this.pasoActual.set(c.vistaInicial - 1);
  }

  // Stepper navigation
  siguiente(): void {
    if (this.pasoActual() < 2) this.pasoActual.update((p) => p + 1);
  }

  anterior(): void {
    if (this.pasoActual() > 0) this.pasoActual.update((p) => p - 1);
  }

  irAPaso(paso: number): void {
    this.pasoActual.set(paso);
  }

  verResultadoCompleto(): void {
    this.mostrarResultadoFinal.set(true);
  }

  guardarAnalisis(): void {
    const registro: RegistroGuardado = {
      id: generarId(),
      fecha: fechaHoy(),
      titulo: 'Fondo de Emergencia',
      subtitulo: `${this.mesesRecomendados()} meses recomendados`,
      valorPrincipal: formatearMoneda(this.fondoIdeal()),
      etiqueta: this.progreso() >= 100 ? 'Completo' : `${Math.round(this.progreso())}% alcanzado`,
      tipoPlantilla: this._tipoActivo,
      datos: {
        gastoMensual: this.gastoMensual(),
        mesesRecomendados: this.mesesRecomendados(),
        fondoIdeal: this.fondoIdeal(),
        ahorroActual: this.ahorroActual(),
        aporteMensual: this.aporteMensual(),
        tasaRendimiento: this.tasaRendimiento(),
        progreso: this.progreso(),
        situacionLaboral: this.situacionLaboral(),
        estabilidad: this.estabilidad(),
        dependientes: this.dependientes(),
        tipoContrato: this.tipoContrato(),
      },
    };
    this.storage.guardar('fondo-emergencia', registro);
    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  onEditar(registro: RegistroGuardado): void {
    const d = registro.datos;
    this.gastoMensual.set((d['gastoMensual'] as number) || 0);
    this.ahorroActual.set((d['ahorroActual'] as number) || 0);
    this.aporteMensual.set((d['aporteMensual'] as number) || 0);
    this.tasaRendimiento.set((d['tasaRendimiento'] as number) || 0);
    this.situacionLaboral.set((d['situacionLaboral'] as SituacionLaboral) || null);
    this.estabilidad.set((d['estabilidad'] as EstabilidadIngresos) || null);
    this.dependientes.set((d['dependientes'] as number) || 0);
    this.tipoContrato.set((d['tipoContrato'] as TipoContrato) || null);
    this.mostrarResultadoFinal.set(false);
    this.pasoActual.set(0);
  }

  onEliminar(id: string): void {
    this.storage.eliminar('fondo-emergencia', id);
  }

  onLimpiar(): void {
    this.storage.limpiar('fondo-emergencia');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const d = datos ?? {
      gastoMensual: this.gastoMensual(),
      mesesRecomendados: this.mesesRecomendados(),
      fondoIdeal: this.fondoIdeal(),
      ahorroActual: this.ahorroActual(),
      aporteMensual: this.aporteMensual(),
      tasaRendimiento: this.tasaRendimiento(),
      progreso: this.progreso(),
      situacionLaboral: this.situacionLaboral(),
      estabilidad: this.estabilidad(),
      dependientes: this.dependientes(),
    };
    const sections = serializeFondo(d);
    await this.exportPdf.exportSnapshotToPdf('fondo-emergencia', sections);
  }

  formatCurrency(value: number): string {
    return formatearMoneda(value);
  }
}
