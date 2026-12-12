import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { EntornoStorageService } from '../../services/entorno-storage.service';
import { valorReal } from '../../services/ipc.service';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigGastosHormiga } from '../../models/plantilla-config.model';
import { GASTOS_HORMIGA_PRESETS } from '../../constants/gastos-hormiga.presets';
import { generarId, fechaHoy } from '../../utils/format.util';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializeGastos } from '../../services/pdf-serializers';
import { fadeSlide, staggerFade, barGrow } from '../../animations/entornos-animations';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';

interface PresetActivo {
  nombre: string;
  icono: string;
  montoUnitario: number;
  frecuenciaSemanal: number;
  activo: boolean;
  montoActual: number;
  frecuenciaActual: number;
}

interface GastoCustom {
  nombre: string;
  monto: number;
  frecuencia: number;
  activo: boolean;
}

interface GastoActivo {
  nombre: string;
  costoMensual: number;
}

@Component({
  selector: 'app-gastos-hormiga',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './gastos-hormiga.component.html',
  styleUrl: './gastos-hormiga.component.scss',
  animations: [fadeSlide, staggerFade, barGrow],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GastosHormigaComponent {
  private storage = inject(EntornoStorageService);
  private prefs = inject(UserPreferencesService);
  readonly currencySymbol = computed(() => this.prefs.currencySymbol());
  private exportPdf = inject(ExportPdfService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('gastos-hormiga') === 'predeterminada');

  /** Límite mensual sugerido por la plantilla personalizada (null = sin seguimiento). */
  limiteMensual = signal<number | null>(null);
  porcentajeLimite = computed(() => {
    const limite = this.limiteMensual();
    if (!limite || limite <= 0) return 0;
    return Math.min((this.totalMensual() / limite) * 100, 100);
  });

  // Gastos preset con estado activo
  presets = signal<PresetActivo[]>(
    GASTOS_HORMIGA_PRESETS.map((p) => ({
      ...p,
      activo: false,
      montoActual: p.montoUnitario,
      frecuenciaActual: p.frecuenciaSemanal,
    })),
  );

  // Gastos personalizados
  gastosCustom = signal<GastoCustom[]>([]);

  // Inputs adicionales
  ingresoMensual = signal(0);
  tasaInversion = signal(0);

  // Estado de UI
  mostrarResultados = signal(false);
  guardado = signal(false);
  editandoId = signal<string | null>(null);
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('gastos-hormiga');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  // Todos los gastos activos (computed)
  gastosActivos = computed<GastoActivo[]>(() => {
    const fromPresets = this.presets()
      .filter((p) => p.activo)
      .map((p) => ({
        nombre: p.nombre,
        costoMensual: p.montoActual * p.frecuenciaActual * 4.33,
      }));

    const fromCustom = this.gastosCustom()
      .filter((g) => g.activo && g.nombre.trim().length > 0)
      .map((g) => ({
        nombre: g.nombre,
        costoMensual: g.monto * g.frecuencia * 4.33,
      }));

    return [...fromPresets, ...fromCustom];
  });

  totalMensual = computed(() => this.gastosActivos().reduce((sum, g) => sum + g.costoMensual, 0));

  totalAnual = computed(() => this.totalMensual() * 12);

  porcentajeIngreso = computed(() => {
    if (this.ingresoMensual() <= 0) return 0;
    return (this.totalMensual() / this.ingresoMensual()) * 100;
  });

  // Top 3 más costosos
  top3 = computed(() =>
    [...this.gastosActivos()].sort((a, b) => b.costoMensual - a.costoMensual).slice(0, 3),
  );

  top3MaxCosto = computed(() => {
    const items = this.top3();
    return items.length > 0 ? items[0].costoMensual : 1;
  });

  // Proyecciones de costo de oportunidad
  costoOportunidad = computed(() => {
    const mensual = this.totalMensual();
    const tasa = this.tasaInversion() / 100;
    const tasaMensual = tasa / 12;

    const calcular = (anos: number): number => {
      const meses = anos * 12;
      if (tasaMensual <= 0) return mensual * meses;
      return mensual * ((Math.pow(1 + tasaMensual, meses) - 1) / tasaMensual);
    };

    return {
      anos5: calcular(5),
      anos10: calcular(10),
      anos20: calcular(20),
    };
  });

  /** Mismo costo de oportunidad, deflactado por el IPC de referencia (DANE). */
  costoOportunidadReal = computed(() => {
    const co = this.costoOportunidad();
    return {
      anos5: valorReal(co.anos5, 5 * 12),
      anos10: valorReal(co.anos10, 10 * 12),
      anos20: valorReal(co.anos20, 20 * 12),
    };
  });

  // Puede analizar
  puedeAnalizar = computed(() => this.gastosActivos().length > 0);

  // Cantidad de presets activos
  presetsActivos = computed(() => this.presets().filter((p) => p.activo).length);

  constructor() {
    this.todosLosRegistros.set(this.storage.obtenerRegistros('gastos-hormiga'));
    this.storage.obtenerRegistros$('gastos-hormiga').pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('gastos-hormiga') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigGastosHormiga>('gastos-hormiga');
    if (!plantilla) return;

    const c = plantilla.config;
    this.limiteMensual.set(c.limiteMensual);
    this.tasaInversion.set(c.tasaInversionDefault);

    if (c.presetsActivos.length > 0) {
      this.presets.update((presets) =>
        presets.map((p) => ({ ...p, activo: c.presetsActivos.includes(p.nombre) })),
      );
    }

    if (c.gastosCustomFijos.length > 0) {
      this.gastosCustom.set(
        c.gastosCustomFijos.map((g) => ({ ...g, activo: true })),
      );
    }
  }

  // Gestión de presets
  togglePreset(index: number): void {
    this.presets.update((p) =>
      p.map((preset, i) => (i === index ? { ...preset, activo: !preset.activo } : preset)),
    );
  }

  updatePresetMonto(index: number, monto: number): void {
    const valor = isNaN(monto) ? 0 : monto;
    this.presets.update((p) =>
      p.map((preset, i) => (i === index ? { ...preset, montoActual: valor } : preset)),
    );
  }

  updatePresetFrecuencia(index: number, freq: number): void {
    const valor = isNaN(freq) ? 0 : freq;
    this.presets.update((p) =>
      p.map((preset, i) => (i === index ? { ...preset, frecuenciaActual: valor } : preset)),
    );
  }

  // Gestión de gastos personalizados
  agregarGastoCustom(): void {
    this.gastosCustom.update((g) => [...g, { nombre: '', monto: 0, frecuencia: 1, activo: true }]);
  }

  updateGastoCustom(
    index: number,
    field: keyof GastoCustom,
    value: string | number | boolean,
  ): void {
    this.gastosCustom.update((g) =>
      g.map((gasto, i) => {
        if (i !== index) return gasto;
        if (field === 'nombre') {
          return { ...gasto, [field]: value as string };
        }
        if (field === 'activo') {
          return { ...gasto, [field]: value as boolean };
        }
        const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
        return { ...gasto, [field]: numValue as number };
      }),
    );
  }

  eliminarGastoCustom(index: number): void {
    this.gastosCustom.update((g) => g.filter((_, i) => i !== index));
  }

  // Analizar
  analizarImpacto(): void {
    this.mostrarResultados.set(true);
  }

  // Mapeo de íconos
  getIconSvg(icono: string): string {
    const icons: Record<string, string> = {
      coffee:
        '<circle cx="12" cy="18" r="3"/><path d="M6 15h12"/><path d="M18 8a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2"/><path d="M6 8h12v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V8z"/>',
      utensils:
        '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
      truck:
        '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
      candy:
        '<circle cx="12" cy="12" r="7"/><path d="M5.5 5.5L3 3"/><path d="M18.5 18.5L21 21"/><path d="M12 5a7 7 0 0 1 7 7"/>',
      tv: '<rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>',
      car: '<path d="M5 17h14v-5l-2-5H7L5 12z"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/>',
      cigarette:
        '<rect x="1" y="10" width="22" height="4" rx="1"/><line x1="17" y1="10" x2="17" y2="14"/><path d="M18 6c0-2 2-2 2-4"/><path d="M22 6c0-2 2-2 2-4"/>',
      ticket:
        '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><line x1="13" y1="5" x2="13" y2="9"/><line x1="13" y1="15" x2="13" y2="19"/>',
      'shopping-bag':
        '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
      dice: '<rect x="2" y="2" width="20" height="20" rx="2"/><circle cx="8" cy="8" r="1.5"/><circle cx="16" cy="8" r="1.5"/><circle cx="8" cy="16" r="1.5"/><circle cx="16" cy="16" r="1.5"/><circle cx="12" cy="12" r="1.5"/>',
      smartphone:
        '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
      parking:
        '<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
    };
    return icons[icono] || '<circle cx="12" cy="12" r="10"/>';
  }

  // Helpers de formato
  formatCurrency(value: number): string {
    return this.prefs.formatCurrency(value);
  }

  formatPorcentaje(value: number): string {
    return value.toFixed(1) + '%';
  }

  barWidth(costoMensual: number): number {
    const max = this.top3MaxCosto();
    return max > 0 ? (costoMensual / max) * 100 : 0;
  }

  // Guardar
  guardarResultado(): void {
    if (!this.puedeAnalizar()) return;

    const registro: RegistroGuardado = {
      id: this.editandoId() ?? generarId(),
      fecha: fechaHoy(),
      titulo: 'Gastos Hormiga',
      subtitulo: `${this.gastosActivos().length} gastos identificados`,
      valorPrincipal: this.prefs.formatCurrency(this.totalMensual()),
      etiqueta:
        this.porcentajeIngreso() > 15
          ? 'Impacto alto'
          : this.porcentajeIngreso() > 5
            ? 'Impacto medio'
            : 'Impacto bajo',
      tipoPlantilla: this._tipoActivo,
      datos: {
        presetsActivos: this.presets()
          .filter((p) => p.activo)
          .map((p) => ({
            nombre: p.nombre,
            montoActual: p.montoActual,
            frecuenciaActual: p.frecuenciaActual,
          })),
        gastosCustom: this.gastosCustom().filter((g) => g.activo),
        ingresoMensual: this.ingresoMensual(),
        tasaInversion: this.tasaInversion(),
        totalMensual: Math.round(this.totalMensual()),
        totalAnual: Math.round(this.totalAnual()),
        porcentajeIngreso: Math.round(this.porcentajeIngreso() * 10) / 10,
        costoOportunidad: {
          anos5: Math.round(this.costoOportunidad().anos5),
          anos10: Math.round(this.costoOportunidad().anos10),
          anos20: Math.round(this.costoOportunidad().anos20),
        },
      } as unknown as Record<string, unknown>,
    };

    if (this.editandoId()) {
      this.storage.actualizar('gastos-hormiga', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.storage.guardar('gastos-hormiga', registro);
    }

    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  // Handlers del historial
  onEditar(registro: RegistroGuardado): void {
    const datos = registro.datos as {
      presetsActivos?: unknown;
      gastosCustom?: unknown;
      ingresoMensual?: number;
      tasaInversion?: number;
    };

    // Restore presets
    if (datos['presetsActivos']) {
      const presetsGuardados = datos['presetsActivos'] as {
        nombre: string;
        montoActual: number;
        frecuenciaActual: number;
      }[];

      this.presets.update((presets) =>
        presets.map((p) => {
          const guardado = presetsGuardados.find((pg) => pg.nombre === p.nombre);
          if (guardado) {
            return {
              ...p,
              activo: true,
              montoActual: guardado.montoActual,
              frecuenciaActual: guardado.frecuenciaActual,
            };
          }
          return { ...p, activo: false };
        }),
      );
    }

    // Restore custom expenses
    if (datos['gastosCustom']) {
      this.gastosCustom.set((datos['gastosCustom'] as GastoCustom[]).map((g) => ({ ...g })));
    }

    if (datos['ingresoMensual'] !== undefined) {
      this.ingresoMensual.set(datos['ingresoMensual']);
    }
    if (datos['tasaInversion'] !== undefined) {
      this.tasaInversion.set(datos['tasaInversion']);
    }

    this.editandoId.set(registro.id);
    this.mostrarResultados.set(true);
  }

  onEliminar(id: string): void {
    this.storage.eliminar('gastos-hormiga', id);
  }

  onLimpiar(): void {
    this.storage.limpiar('gastos-hormiga');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const d = datos ?? ({
      presetsActivos: this.presets()
        .filter((p) => p.activo)
        .map((p) => ({ nombre: p.nombre, montoActual: p.montoActual, frecuenciaActual: p.frecuenciaActual })),
      gastosCustom: this.gastosCustom().filter((g) => g.activo),
      ingresoMensual: this.ingresoMensual(),
      tasaInversion: this.tasaInversion(),
      totalMensual: Math.round(this.totalMensual()),
      totalAnual: Math.round(this.totalAnual()),
      porcentajeIngreso: Math.round(this.porcentajeIngreso() * 10) / 10,
      costoOportunidad: {
        anos5: Math.round(this.costoOportunidad().anos5),
        anos10: Math.round(this.costoOportunidad().anos10),
        anos20: Math.round(this.costoOportunidad().anos20),
      },
    } as unknown as Record<string, unknown>);
    const sections = serializeGastos(d);
    await this.exportPdf.exportSnapshotToPdf('gastos-hormiga', sections);
  }

  resetFormulario(): void {
    this.presets.set(
      GASTOS_HORMIGA_PRESETS.map((p) => ({
        ...p,
        activo: false,
        montoActual: p.montoUnitario,
        frecuenciaActual: p.frecuenciaSemanal,
      })),
    );
    this.gastosCustom.set([]);
    this.ingresoMensual.set(0);
    this.tasaInversion.set(0);
    this.mostrarResultados.set(false);
    this.editandoId.set(null);
  }
}
