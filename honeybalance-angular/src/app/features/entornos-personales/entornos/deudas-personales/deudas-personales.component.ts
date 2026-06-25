import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { EntornoStorageService } from '../../services/entorno-storage.service';
import { validarTasa } from '../../services/tasa-usura.service';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { ResultadoSimulacion, TipoDeuda } from '../../models/deuda.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigDeudas } from '../../models/plantilla-config.model';
import { simularEliminacionDeuda } from '../../utils/debt-simulator.util';
import { generarId, fechaHoy, formatearMoneda } from '../../utils/format.util';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializeDeudas } from '../../services/pdf-serializers';
import { fadeSlide, staggerFade } from '../../animations/entornos-animations';

interface DeudaFormItem {
  nombre: string;
  saldo: number;
  tasaMensual: number;
  pagoMinimo: number;
  tipoDeuda: TipoDeuda;
}

export const TIPOS_DEUDA: { value: TipoDeuda; label: string }[] = [
  { value: 'consumo', label: 'Consumo' },
  { value: 'hipotecario', label: 'Hipotecario' },
  { value: 'libranza', label: 'Libranza' },
  { value: 'microcredito', label: 'Microcrédito' },
];

@Component({
  selector: 'app-deudas-personales',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './deudas-personales.component.html',
  styleUrl: './deudas-personales.component.scss',
  animations: [fadeSlide, staggerFade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeudasPersonalesComponent {
  private storage = inject(EntornoStorageService);
  private exportPdf = inject(ExportPdfService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('deudas') === 'predeterminada');

  readonly tiposDeuda = TIPOS_DEUDA;

  /** Si la plantilla personalizada fija una estrategia única, oculta la otra tarjeta. */
  estrategiaUnica = signal<'avalancha' | 'bola-de-nieve' | null>(null);

  // --- Dynamic debt list ---
  deudas = signal<DeudaFormItem[]>([
    { nombre: '', saldo: 0, tasaMensual: 0, pagoMinimo: 0, tipoDeuda: 'consumo' },
  ]);

  // --- Alertas de tasa de usura (Superfinanciera) ---
  alertasUsura = computed(() =>
    this.deudas()
      .map((d, i) => ({
        index: i,
        nombre: d.nombre || `Deuda ${i + 1}`,
        validacion: validarTasa((Math.pow(1 + d.tasaMensual / 100, 12) - 1) * 100, d.tipoDeuda),
      }))
      .filter((a) => !a.validacion.valida),
  );

  pagoExtra = signal(0);

  totalMinimos = computed(() => this.deudas().reduce((sum, d) => sum + d.pagoMinimo, 0));

  totalDisponible = computed(() => this.totalMinimos() + this.pagoExtra());

  totalDeuda = computed(() => this.deudas().reduce((sum, d) => sum + d.saldo, 0));

  // --- Results ---
  mostrarResultados = signal(false);
  resultadoAvalancha = signal<ResultadoSimulacion | null>(null);
  resultadoBolaNieve = signal<ResultadoSimulacion | null>(null);

  // --- UI state ---
  guardado = signal(false);
  editandoId = signal<string | null>(null);
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('deudas');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  // --- Computed: can compare ---
  puedeComparar = computed(() => this.deudas().some((d) => d.saldo > 0 && d.pagoMinimo > 0));

  constructor() {
    this.todosLosRegistros.set(this.storage.obtenerRegistros('deudas'));
    this.storage.obtenerRegistros$('deudas').pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('deudas') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigDeudas>('deudas');
    if (!plantilla) return;

    const c = plantilla.config;
    if (c.estrategiaPreferida !== 'comparar') {
      this.estrategiaUnica.set(c.estrategiaPreferida);
    }
    if (c.pagoExtraFijo !== null) {
      this.pagoExtra.set(c.pagoExtraFijo);
    }
    if (c.tiposDeuda.length > 0) {
      this.deudas.set(
        c.tiposDeuda.map((tipo, i) => ({
          nombre: `Deuda ${i + 1} (${tipo})`,
          saldo: 0,
          tasaMensual: 0,
          pagoMinimo: 0,
          tipoDeuda: tipo,
        })),
      );
    }
  }

  // --- Debt list management ---
  agregarDeuda(): void {
    this.deudas.update((d) => [
      ...d,
      { nombre: '', saldo: 0, tasaMensual: 0, pagoMinimo: 0, tipoDeuda: 'consumo' },
    ]);
  }

  eliminarDeuda(index: number): void {
    this.deudas.update((d) => d.filter((_, i) => i !== index));
  }

  updateDeuda(index: number, field: keyof DeudaFormItem, value: string | number): void {
    this.deudas.update((d) =>
      d.map((deuda, i) => {
        if (i !== index) return deuda;
        if (field === 'nombre' || field === 'tipoDeuda') {
          return { ...deuda, [field]: value as never };
        }
        const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
        return { ...deuda, [field]: numValue };
      }),
    );
  }

  // --- Simulation ---
  compararEstrategias(): void {
    const deudasConvertidas = this.deudas()
      .filter((d) => d.saldo > 0)
      .map((d) => ({
        nombre: d.nombre || 'Deuda sin nombre',
        saldo: d.saldo,
        tasaAnual: d.tasaMensual * 12,
        pagoMinimo: d.pagoMinimo,
      }));

    if (deudasConvertidas.length === 0) return;

    const avalancha = simularEliminacionDeuda(
      deudasConvertidas,
      this.totalDisponible(),
      'avalancha',
    );
    const bolaNieve = simularEliminacionDeuda(
      deudasConvertidas,
      this.totalDisponible(),
      'bola-de-nieve',
    );

    this.resultadoAvalancha.set(avalancha);
    this.resultadoBolaNieve.set(bolaNieve);
    this.mostrarResultados.set(true);
  }

  // --- Helpers ---
  fechaLibertad(meses: number): string {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() + meses);
    return fecha.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  }

  formatCurrency(value: number): string {
    return formatearMoneda(value);
  }

  mejorEstrategia(): string {
    const av = this.resultadoAvalancha();
    const bn = this.resultadoBolaNieve();
    if (!av || !bn) return '';
    if (av.totalIntereses < bn.totalIntereses) return 'avalancha';
    if (bn.totalIntereses < av.totalIntereses) return 'bola-de-nieve';
    return 'empate';
  }

  ahorroEntrante(): number {
    const av = this.resultadoAvalancha();
    const bn = this.resultadoBolaNieve();
    if (!av || !bn) return 0;
    return Math.abs(av.totalIntereses - bn.totalIntereses);
  }

  recomendacion = computed((): {
    tipo: 'unica' | 'misma-tasa' | 'mismo-orden' | 'divergen';
    ganador: 'avalancha' | 'bola-de-nieve' | null;
    ahorroIntereses: number;
    mesesVentajaBN: number;
  } | null => {
    const av = this.resultadoAvalancha();
    const bn = this.resultadoBolaNieve();
    if (!av || !bn) return null;

    const deudas = this.deudas().filter((d) => d.saldo > 0);

    if (deudas.length <= 1) {
      return { tipo: 'unica', ganador: null, ahorroIntereses: 0, mesesVentajaBN: 0 };
    }

    const ahorroIntereses = Math.abs(av.totalIntereses - bn.totalIntereses);
    // mesesVentajaBN > 0: snowball liquida la primera deuda N meses antes que avalanche
    const mesesVentajaBN = av.primeraDeudaLiquidadaEnMes - bn.primeraDeudaLiquidadaEnMes;

    if (av.totalIntereses === bn.totalIntereses) {
      const mismasTasas = deudas.every((d) => d.tasaMensual === deudas[0].tasaMensual);
      return { tipo: mismasTasas ? 'misma-tasa' : 'mismo-orden', ganador: null, ahorroIntereses: 0, mesesVentajaBN };
    }

    return {
      tipo: 'divergen',
      ganador: av.totalIntereses < bn.totalIntereses ? 'avalancha' : 'bola-de-nieve',
      ahorroIntereses,
      mesesVentajaBN,
    };
  });

  // --- Save ---
  guardarResultado(): void {
    const av = this.resultadoAvalancha();
    const bn = this.resultadoBolaNieve();
    if (!av || !bn) return;

    const registro: RegistroGuardado = {
      id: this.editandoId() ?? generarId(),
      fecha: fechaHoy(),
      titulo: 'Eliminación de Deudas',
      subtitulo: `${this.deudas().filter((d) => d.saldo > 0).length} deudas analizadas`,
      valorPrincipal: formatearMoneda(this.totalDeuda()),
      etiqueta:
        this.mejorEstrategia() === 'avalancha'
          ? 'Avalancha recomendada'
          : 'Bola de nieve recomendada',
      tipoPlantilla: this._tipoActivo,
      datos: {
        deudas: this.deudas().filter((d) => d.saldo > 0),
        pagoExtra: this.pagoExtra(),
        totalDisponible: this.totalDisponible(),
        avalancha: {
          meses: av.mesesTotal,
          totalIntereses: av.totalIntereses,
          totalPagado: av.totalPagado,
        },
        bolaNieve: {
          meses: bn.mesesTotal,
          totalIntereses: bn.totalIntereses,
          totalPagado: bn.totalPagado,
        },
      } as unknown as Record<string, unknown>,
    };

    if (this.editandoId()) {
      this.storage.actualizar('deudas', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.storage.guardar('deudas', registro);
    }

    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  // --- History handlers ---
  onEditar(registro: RegistroGuardado): void {
    const datos = registro.datos as Record<string, any>;
    if (datos['deudas']) {
      this.deudas.set(
        (datos['deudas'] as DeudaFormItem[]).map((d) => ({ ...d, tipoDeuda: d.tipoDeuda ?? 'consumo' })),
      );
    }
    if (datos['pagoExtra'] !== undefined) {
      this.pagoExtra.set(datos['pagoExtra']);
    }
    this.editandoId.set(registro.id);
    this.compararEstrategias();
  }

  onEliminar(id: string): void {
    this.storage.eliminar('deudas', id);
  }

  onLimpiar(): void {
    this.storage.limpiar('deudas');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const av = this.resultadoAvalancha();
    const bn = this.resultadoBolaNieve();
    const d = datos ?? {
      deudas: this.deudas().filter((d) => d.saldo > 0),
      pagoExtra: this.pagoExtra(),
      totalDisponible: this.totalDisponible(),
      avalancha: av ? { meses: av.mesesTotal, totalIntereses: av.totalIntereses, totalPagado: av.totalPagado } : undefined,
      bolaNieve: bn ? { meses: bn.mesesTotal, totalIntereses: bn.totalIntereses, totalPagado: bn.totalPagado } : undefined,
    };
    const sections = serializeDeudas(d);
    await this.exportPdf.exportSnapshotToPdf('deudas', sections);
  }

  resetFormulario(): void {
    this.deudas.set([{ nombre: '', saldo: 0, tasaMensual: 0, pagoMinimo: 0, tipoDeuda: 'consumo' }]);
    this.pagoExtra.set(0);
    this.mostrarResultados.set(false);
    this.resultadoAvalancha.set(null);
    this.resultadoBolaNieve.set(null);
    this.editandoId.set(null);
  }
}
