import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { RegistroGuardado } from '../../models/registro-guardado.model';
import {
  SubcategoriaPresupuesto,
  DatosPresupuesto,
  SUBCATEGORIAS_NECESIDADES,
  SUBCATEGORIAS_DESEOS,
  SUBCATEGORIAS_AHORRO,
} from '../../models/presupuesto.model';
import { HistorialPanelComponent } from '../../components/historial-panel/historial-panel.component';
import { InfoBannerComponent } from '../../components/info-banner/info-banner.component';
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
  ],
  templateUrl: './presupuesto-personal.component.html',
  styleUrl: './presupuesto-personal.component.scss',
  animations: [fadeSlide, barGrow, staggerFade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresupuestoPersonalComponent {
  private presupuestoRepo = inject(PresupuestoRepositoryService);
  private exportPdf = inject(ExportPdfService);

  // --- Income inputs ---
  ingresoNeto = signal(0);
  ingresoPareja = signal(0);
  otrosIngresos = signal(0);

  ingresoTotal = computed(() => this.ingresoNeto() + this.ingresoPareja() + this.otrosIngresos());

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

  // --- 50/30/20 Limits ---
  limiteNecesidades = computed(() => this.ingresoTotal() * 0.5);
  limiteDeseos = computed(() => this.ingresoTotal() * 0.3);
  limiteAhorro = computed(() => this.ingresoTotal() * 0.2);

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

  registros = signal<RegistroGuardado[]>([]);

  constructor() {
    this.registros.set(this.presupuestoRepo.obtenerRegistros());
    this.presupuestoRepo.obtenerRegistros$().pipe(takeUntilDestroyed()).subscribe((r) => this.registros.set(r));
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

    const registro: RegistroGuardado = {
      id: this.editandoId() ?? generarId(),
      fecha: fechaHoy(),
      titulo: 'Presupuesto 50/30/20',
      subtitulo: formatearMoneda(this.ingresoTotal()) + ' de ingreso',
      valorPrincipal: formatearMoneda(this.sobrante()),
      etiqueta: this.sobrante() >= 0 ? 'Equilibrado' : 'Excedido',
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
        porcentaje: 50,
        color: '#8B5CF6',
        subcategorias: [...this.necesidadesItems()],
        total: this.totalNecesidades(),
        limite: this.limiteNecesidades(),
        disponible: this.disponibleNecesidades(),
      },
      deseos: {
        nombre: 'Deseos',
        porcentaje: 30,
        color: '#FFD8A9',
        subcategorias: [...this.deseosItems()],
        total: this.totalDeseos(),
        limite: this.limiteDeseos(),
        disponible: this.disponibleDeseos(),
      },
      ahorro: {
        nombre: 'Ahorro',
        porcentaje: 20,
        color: '#10B981',
        subcategorias: [...this.ahorroItems()],
        total: this.totalAhorro(),
        limite: this.limiteAhorro(),
        disponible: this.disponibleAhorro(),
      },
      sobrante: this.sobrante(),
    };
  }

  resetFormulario(): void {
    this.ingresoNeto.set(0);
    this.ingresoPareja.set(0);
    this.otrosIngresos.set(0);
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
