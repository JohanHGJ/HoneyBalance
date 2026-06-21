import { Component, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EntornoStorageService } from '../../services/entorno-storage.service';
import { TrmService } from '../../services/trm.service';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { Suscripcion, FrecuenciaSuscripcion, MonedaSuscripcion } from '../../models/suscripcion.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigSuscripciones } from '../../models/plantilla-config.model';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializeSuscripciones } from '../../services/pdf-serializers';
import { SUSCRIPCIONES_PRESETS, PresetSuscripcion } from '../../constants/suscripciones.presets';
import { generarId, fechaHoy, formatearMoneda } from '../../utils/format.util';
import { fadeSlide, staggerFade, collapse } from '../../animations/entornos-animations';

@Component({
  selector: 'app-suscripciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './suscripciones.component.html',
  styleUrl: './suscripciones.component.scss',
  animations: [fadeSlide, staggerFade, collapse],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuscripcionesComponent {
  private storage = inject(EntornoStorageService);
  private exportPdf = inject(ExportPdfService);
  private trm = inject(TrmService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('suscripciones') === 'predeterminada');

  /** Categorías a las que se filtran los presets, segun la plantilla personalizada. */
  categoriasVisiblesPlantilla = signal<string[]>([]);
  umbralAlertaPorcentaje = signal(15);

  // Subscriptions list
  suscripciones = signal<Suscripcion[]>([]);

  // Income
  ingresoMensual = signal(0);

  // Add form state
  mostrarFormAgregar = signal(false);
  tabActiva = signal<'populares' | 'personalizada'>('populares');
  busquedaPreset = signal('');

  // Custom form fields
  customNombre = signal('');
  customMonto = signal(0);
  customFrecuencia = signal<FrecuenciaSuscripcion>('mensual');
  customCategoria = signal('Otro');
  customMoneda = signal<MonedaSuscripcion>('COP');

  readonly trmActual = this.trm.trmActual();

  // Presets
  presets = SUSCRIPCIONES_PRESETS;

  presetsFiltrados = computed(() => {
    const term = this.busquedaPreset().toLowerCase();
    const categorias = this.categoriasVisiblesPlantilla();
    let lista = this.presets;
    if (categorias.length > 0) {
      lista = lista.filter((p) => categorias.includes(p.categoria));
    }
    if (!term) return lista;
    return lista.filter((p) => p.nombre.toLowerCase().includes(term));
  });

  // KPIs (todos los montos convertidos a COP usando la TRM vigente cuando aplica)
  totalMensual = computed(() => {
    return this.suscripciones().reduce((sum, s) => sum + this.costoMensualizado(s), 0);
  });

  totalAnual = computed(() => this.totalMensual() * 12);
  cantidadActivas = computed(() => this.suscripciones().length);
  porcentajeIngreso = computed(() => {
    if (this.ingresoMensual() <= 0) return 0;
    return (this.totalMensual() / this.ingresoMensual()) * 100;
  });

  esGastoAlto = computed(() => this.porcentajeIngreso() > this.umbralAlertaPorcentaje());

  // Historial
  guardado = signal(false);
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('suscripciones');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  constructor() {
    this.todosLosRegistros.set(this.storage.obtenerRegistros('suscripciones'));
    this.storage.obtenerRegistros$('suscripciones').pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('suscripciones') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigSuscripciones>('suscripciones');
    if (!plantilla) return;

    const c = plantilla.config;
    this.categoriasVisiblesPlantilla.set(c.categoriasVisibles);
    this.umbralAlertaPorcentaje.set(c.umbralAlertaPorcentaje);
    this.customMoneda.set(c.monedaDefault);

    if (c.suscripcionesFijas.length > 0 && this.suscripciones().length === 0) {
      this.suscripciones.set(c.suscripcionesFijas.map((s) => ({ ...s })));
    }
  }

  toggleFormAgregar(): void {
    this.mostrarFormAgregar.update((v) => !v);
  }

  agregarDesdePreset(preset: PresetSuscripcion): void {
    // Check if already added
    const existe = this.suscripciones().some((s) => s.nombre === preset.nombre);
    if (existe) return;

    this.suscripciones.update((list) => [
      ...list,
      {
        nombre: preset.nombre,
        monto: preset.monto,
        frecuencia: preset.frecuencia,
        categoria: preset.categoria,
      },
    ]);
  }

  agregarPersonalizada(): void {
    if (!this.customNombre() || this.customMonto() <= 0) return;

    this.suscripciones.update((list) => [
      ...list,
      {
        nombre: this.customNombre(),
        monto: this.customMonto(),
        frecuencia: this.customFrecuencia(),
        categoria: this.customCategoria(),
        moneda: this.customMoneda(),
      },
    ]);

    // Reset form
    this.customNombre.set('');
    this.customMonto.set(0);
    this.customFrecuencia.set('mensual');
    this.customCategoria.set('Otro');
    this.customMoneda.set('COP');
  }

  eliminarSuscripcion(index: number): void {
    this.suscripciones.update((list) => list.filter((_, i) => i !== index));
  }

  esAgregada(nombre: string): boolean {
    return this.suscripciones().some((s) => s.nombre === nombre);
  }

  costoMensualizado(s: Suscripcion): number {
    const montoCop = s.moneda === 'USD' ? this.trm.convertirUsdACop(s.monto) : s.monto;
    return s.frecuencia === 'anual' ? montoCop / 12 : montoCop;
  }

  guardarAnalisis(): void {
    const registro: RegistroGuardado = {
      id: generarId(),
      fecha: fechaHoy(),
      titulo: 'Control de Suscripciones',
      subtitulo: `${this.cantidadActivas()} suscripciones activas`,
      valorPrincipal: formatearMoneda(this.totalMensual()) + '/mes',
      etiqueta: this.esGastoAlto() ? 'Alto' : 'Normal',
      tipoPlantilla: this._tipoActivo,
      datos: {
        suscripciones: this.suscripciones(),
        totalMensual: this.totalMensual(),
        totalAnual: this.totalAnual(),
        cantidadActivas: this.cantidadActivas(),
        ingresoMensual: this.ingresoMensual(),
        porcentajeIngreso: this.porcentajeIngreso(),
      },
    };
    this.storage.guardar('suscripciones', registro);
    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  onEditar(registro: RegistroGuardado): void {
    const d = registro.datos;
    this.suscripciones.set((d['suscripciones'] as Suscripcion[]) || []);
    this.ingresoMensual.set((d['ingresoMensual'] as number) || 0);
  }

  onEliminar(id: string): void {
    this.storage.eliminar('suscripciones', id);
  }
  onLimpiar(): void {
    this.storage.limpiar('suscripciones');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const d = datos ?? {
      suscripciones: this.suscripciones(),
      totalMensual: this.totalMensual(),
      totalAnual: this.totalAnual(),
      cantidadActivas: this.cantidadActivas(),
      ingresoMensual: this.ingresoMensual(),
      porcentajeIngreso: this.porcentajeIngreso(),
    };
    const sections = serializeSuscripciones(d);
    await this.exportPdf.exportSnapshotToPdf('suscripciones', sections);
  }

  formatCurrency(value: number): string {
    return formatearMoneda(value);
  }

  categorias = [
    'Streaming',
    'Musica',
    'Productividad',
    'IA',
    'Diseno',
    'Educacion',
    'Gaming',
    'Almacenamiento',
    'Salud',
    'Otro',
  ];
}
