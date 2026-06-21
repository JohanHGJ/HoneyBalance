import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { RegistroGuardado } from '../../models/registro-guardado.model';
import {
  SubcategoriaPresupuesto,
  DatosPresupuesto,
  TipoVinculacionLaboral,
  SUBCATEGORIAS_NECESIDADES,
  SUBCATEGORIAS_DESEOS,
  SUBCATEGORIAS_AHORRO,
} from '../../models/presupuesto.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
import { DisclaimerFinancieroComponent } from '../../components/disclaimer-financiero/disclaimer-financiero.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigPresupuesto } from '../../models/plantilla-config.model';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';
import { generarId, fechaHoy, formatearMoneda } from '../../utils/format.util';
import { ExportPdfService } from '../../services/export-pdf.service';
import { serializePresupuesto } from '../../services/pdf-serializers';
import { fadeSlide, barGrow, staggerFade } from '../../animations/entornos-animations';
import { PresupuestoRepositoryService } from '../../services/presupuesto-repository.service';

@Component({
  selector: 'app-presupuesto-personal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InfoBannerComponent,
    HistorialPanelComponent,
    CurrencyInputDirective,
    DisclaimerFinancieroComponent,
  ],
  templateUrl: './presupuesto-personal.component.html',
  styleUrl: './presupuesto-personal.component.scss',
  animations: [fadeSlide, barGrow, staggerFade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresupuestoPersonalComponent {
  private presupuestoRepo = inject(PresupuestoRepositoryService);
  private exportPdf = inject(ExportPdfService);
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  esPredeterminada = computed(() => this.plantillaSvc.getSeleccionActiva('presupuesto') === 'predeterminada');

  /** Si la plantilla personalizada define porcentajes propios, sobreescriben la distribucion base. */
  overridePorcentajes = signal<{ necesidades: number; deseos: number; ahorro: number } | null>(null);

  // --- Income inputs ---
  ingresoNeto = signal(0);
  ingresoPareja = signal(0);
  otrosIngresos = signal(0);
  tipoVinculacionLaboral = signal<TipoVinculacionLaboral>('empleado');

  ingresoTotal = computed(() => this.ingresoNeto() + this.ingresoPareja() + this.otrosIngresos());

  /**
   * Para 'independiente'/'informal' las contribuciones obligatorias (salud, pensión, ARL)
   * pueden superar el 25% del ingreso bruto, por lo que se sugiere una distribución con
   * mayor margen para necesidades en lugar del 50/30/20 estándar (informe normativo §1.1).
   */
  distribucionPorcentajes = computed(() => {
    const override = this.overridePorcentajes();
    if (override) return override;
    if (this.tipoVinculacionLaboral() === 'empleado') {
      return { necesidades: 50, deseos: 30, ahorro: 20 };
    }
    return { necesidades: 60, deseos: 20, ahorro: 20 };
  });

  // --- Subcategory items ---
  necesidadesItems = signal<SubcategoriaPresupuesto[]>(
    SUBCATEGORIAS_NECESIDADES.map((nombre) => ({ nombre, monto: 0 })),
  );

  deseosItems = signal<SubcategoriaPresupuesto[]>(
    SUBCATEGORIAS_DESEOS.map((nombre) => ({ nombre, monto: 0 })),
  );

  ahorroItems = signal<SubcategoriaPresupuesto[]>(
    SUBCATEGORIAS_AHORRO.map((nombre) => ({ nombre, monto: 0 })),
  );

  // --- Totals per section ---
  totalNecesidades = computed(() =>
    this.necesidadesItems().reduce((sum, item) => sum + item.monto, 0),
  );

  totalDeseos = computed(() => this.deseosItems().reduce((sum, item) => sum + item.monto, 0));

  totalAhorro = computed(() => this.ahorroItems().reduce((sum, item) => sum + item.monto, 0));

  // --- Limits (segun distribucion aplicable al tipo de vinculacion laboral) ---
  limiteNecesidades = computed(
    () => this.ingresoTotal() * (this.distribucionPorcentajes().necesidades / 100),
  );
  limiteDeseos = computed(() => this.ingresoTotal() * (this.distribucionPorcentajes().deseos / 100));
  limiteAhorro = computed(() => this.ingresoTotal() * (this.distribucionPorcentajes().ahorro / 100));

  // --- Available (limit - spent) ---
  disponibleNecesidades = computed(() => this.limiteNecesidades() - this.totalNecesidades());
  disponibleDeseos = computed(() => this.limiteDeseos() - this.totalDeseos());
  disponibleAhorro = computed(() => this.limiteAhorro() - this.totalAhorro());

  // --- Percentage usage (for progress bars) ---
  porcentajeNecesidades = computed(() => {
    const limite = this.limiteNecesidades();
    return limite > 0 ? Math.min((this.totalNecesidades() / limite) * 100, 100) : 0;
  });

  porcentajeDeseos = computed(() => {
    const limite = this.limiteDeseos();
    return limite > 0 ? Math.min((this.totalDeseos() / limite) * 100, 100) : 0;
  });

  porcentajeAhorro = computed(() => {
    const limite = this.limiteAhorro();
    return limite > 0 ? Math.min((this.totalAhorro() / limite) * 100, 100) : 0;
  });

  // --- Monthly surplus ---
  sobrante = computed(
    () => this.ingresoTotal() - this.totalNecesidades() - this.totalDeseos() - this.totalAhorro(),
  );

  // --- UI state ---
  mostrarResumen = signal(false);
  guardado = signal(false);
  editandoId = signal<string | null>(null);
  private get _tipoActivo(): 'predeterminada' | 'personalizada' {
    return this.plantillaSvc.getSeleccionActiva('presupuesto');
  }
  private todosLosRegistros = signal<RegistroGuardado[]>([]);

  registros = computed(() => this.todosLosRegistros());

  constructor() {
    this.todosLosRegistros.set(this.presupuestoRepo.obtenerRegistros());
    this.presupuestoRepo.obtenerRegistros$().pipe(takeUntilDestroyed()).subscribe((r) => this.todosLosRegistros.set(r));
    this.aplicarPlantillaPersonalizada();
  }

  private aplicarPlantillaPersonalizada(): void {
    if (this.plantillaSvc.getSeleccionActiva('presupuesto') !== 'personalizada') return;
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigPresupuesto>('presupuesto');
    if (!plantilla) return;

    const c = plantilla.config;
    this.tipoVinculacionLaboral.set(c.tipoVinculacionLaboral);
    this.overridePorcentajes.set({
      necesidades: c.porcentajeNecesidades,
      deseos: c.porcentajeDeseos,
      ahorro: c.porcentajeAhorro,
    });

    const filtrarVisibles = (
      base: SubcategoriaPresupuesto[],
      config: { id: string; etiqueta: string; visible: boolean }[],
    ): SubcategoriaPresupuesto[] => {
      if (config.length === 0) return base;
      return config
        .filter((s) => s.visible)
        .map((s) => ({ nombre: s.etiqueta, monto: base.find((b) => b.nombre === s.id)?.monto ?? 0 }));
    };

    this.necesidadesItems.set(filtrarVisibles(this.necesidadesItems(), c.subcategoriasNecesidades));
    this.deseosItems.set(filtrarVisibles(this.deseosItems(), c.subcategoriasDeseos));
    this.ahorroItems.set(filtrarVisibles(this.ahorroItems(), c.subcategoriasAhorro));
  }

  // --- Update a subcategory item ---
  updateItem(lista: 'necesidades' | 'deseos' | 'ahorro', index: number, monto: number): void {
    const valor = isNaN(monto) ? 0 : monto;

    switch (lista) {
      case 'necesidades':
        this.necesidadesItems.update((items) =>
          items.map((item, i) => (i === index ? { ...item, monto: valor } : item)),
        );
        break;
      case 'deseos':
        this.deseosItems.update((items) =>
          items.map((item, i) => (i === index ? { ...item, monto: valor } : item)),
        );
        break;
      case 'ahorro':
        this.ahorroItems.update((items) =>
          items.map((item, i) => (i === index ? { ...item, monto: valor } : item)),
        );
        break;
    }
  }

  // --- Toggle summary view ---
  verResumen(): void {
    if (this.ingresoTotal() <= 0) return;
    this.mostrarResumen.set(true);
  }

  // --- Save budget ---
  guardarPresupuesto(): void {
    const datos = this.guardarPresupuestoDatos();

    const dist = this.distribucionPorcentajes();
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? generarId(),
      fecha: fechaHoy(),
      titulo: `Presupuesto ${dist.necesidades}/${dist.deseos}/${dist.ahorro}`,
      subtitulo: formatearMoneda(this.ingresoTotal()) + ' de ingreso',
      valorPrincipal: formatearMoneda(this.sobrante()),
      etiqueta: this.sobrante() >= 0 ? 'Equilibrado' : 'Excedido',
      tipoPlantilla: this._tipoActivo,
      datos: datos as unknown as Record<string, unknown>,
    };

    if (this.editandoId()) {
      this.presupuestoRepo.actualizar(this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.presupuestoRepo.guardar(registro);
    }

    this.guardado.set(true);
    setTimeout(() => this.guardado.set(false), 3000);
  }

  // --- History handlers ---
  onEditar(registro: RegistroGuardado): void {
    const datos = registro.datos as unknown as DatosPresupuesto;
    this.ingresoNeto.set(datos.ingresoNeto);
    this.ingresoPareja.set(datos.ingresoPareja);
    this.otrosIngresos.set(datos.otrosIngresos);
    this.tipoVinculacionLaboral.set(datos.tipoVinculacionLaboral ?? 'empleado');
    this.necesidadesItems.set(datos.necesidades.subcategorias.map((s) => ({ ...s })));
    this.deseosItems.set(datos.deseos.subcategorias.map((s) => ({ ...s })));
    this.ahorroItems.set(datos.ahorro.subcategorias.map((s) => ({ ...s })));
    this.editandoId.set(registro.id);
    this.mostrarResumen.set(true);
  }

  onEliminar(id: string): void {
    this.presupuestoRepo.eliminar(id);
  }

  onLimpiar(): void {
    this.presupuestoRepo.limpiar();
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const d = datos ?? (this.guardarPresupuestoDatos() as unknown as Record<string, unknown>);
    const sections = serializePresupuesto(d);
    await this.exportPdf.exportSnapshotToPdf('presupuesto', sections);
  }

  private guardarPresupuestoDatos(): DatosPresupuesto {
    return {
      ingresoNeto: this.ingresoNeto(),
      ingresoPareja: this.ingresoPareja(),
      otrosIngresos: this.otrosIngresos(),
      ingresoTotal: this.ingresoTotal(),
      necesidades: {
        nombre: 'Necesidades',
        porcentaje: this.distribucionPorcentajes().necesidades,
        color: '#8B5CF6',
        subcategorias: [...this.necesidadesItems()],
        total: this.totalNecesidades(),
        limite: this.limiteNecesidades(),
        disponible: this.disponibleNecesidades(),
      },
      deseos: {
        nombre: 'Ocio',
        porcentaje: this.distribucionPorcentajes().deseos,
        color: '#FFD8A9',
        subcategorias: [...this.deseosItems()],
        total: this.totalDeseos(),
        limite: this.limiteDeseos(),
        disponible: this.disponibleDeseos(),
      },
      ahorro: {
        nombre: 'Ahorro',
        porcentaje: this.distribucionPorcentajes().ahorro,
        color: '#10B981',
        subcategorias: [...this.ahorroItems()],
        total: this.totalAhorro(),
        limite: this.limiteAhorro(),
        disponible: this.disponibleAhorro(),
      },
      sobrante: this.sobrante(),
      tipoVinculacionLaboral: this.tipoVinculacionLaboral(),
    };
  }

  resetFormulario(): void {
    this.ingresoNeto.set(0);
    this.ingresoPareja.set(0);
    this.otrosIngresos.set(0);
    this.tipoVinculacionLaboral.set('empleado');
    this.necesidadesItems.set(SUBCATEGORIAS_NECESIDADES.map((nombre) => ({ nombre, monto: 0 })));
    this.deseosItems.set(SUBCATEGORIAS_DESEOS.map((nombre) => ({ nombre, monto: 0 })));
    this.ahorroItems.set(SUBCATEGORIAS_AHORRO.map((nombre) => ({ nombre, monto: 0 })));
    this.mostrarResumen.set(false);
    this.editandoId.set(null);
  }

  // --- Expose Math for templates ---
  readonly Math = Math;

  // --- Format helpers ---
  formatCurrency(value: number): string {
    return formatearMoneda(value);
  }
}
