import { Component, computed, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigPresupuesto } from '../../models/plantilla-config.model';
import {
  TipoVinculacionLaboral,
  SUBCATEGORIAS_NECESIDADES,
  SUBCATEGORIAS_DESEOS,
  SUBCATEGORIAS_AHORRO,
} from '../../models/presupuesto.model';

const DISTRIBUCION_POR_PERFIL: Record<
  Exclude<PlantillaConfigPresupuesto['perfil'], 'personalizado'>,
  { necesidades: number; deseos: number; ahorro: number; vinculacion: TipoVinculacionLaboral }
> = {
  asalariado: { necesidades: 50, deseos: 30, ahorro: 20, vinculacion: 'empleado' },
  freelancer: { necesidades: 60, deseos: 20, ahorro: 20, vinculacion: 'independiente' },
  estudiante: { necesidades: 40, deseos: 40, ahorro: 20, vinculacion: 'empleado' },
  jubilado: { necesidades: 55, deseos: 25, ahorro: 20, vinculacion: 'empleado' },
};

interface SubcategoriaWizard {
  id: string;
  etiqueta: string;
  visible: boolean;
}

function toSubcategoriasWizard(nombres: string[]): SubcategoriaWizard[] {
  return nombres.map((nombre) => ({ id: nombre, etiqueta: nombre, visible: true }));
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-presupuesto',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent],
  templateUrl: './wizard-presupuesto.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardPresupuestoComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  pasoActual = signal(0);

  perfil = signal<PlantillaConfigPresupuesto['perfil']>('asalariado');
  tipoVinculacionLaboral = signal<TipoVinculacionLaboral>('empleado');
  porcentajeNecesidades = signal(50);
  porcentajeDeseos = signal(30);
  porcentajeAhorro = signal(20);

  fuentesIngreso = signal<PlantillaConfigPresupuesto['fuentesIngreso']>([
    { campo: 'neto', etiqueta: 'Salario' },
  ]);

  subcategoriasNecesidades = signal<SubcategoriaWizard[]>(toSubcategoriasWizard(SUBCATEGORIAS_NECESIDADES));
  subcategoriasDeseos = signal<SubcategoriaWizard[]>(toSubcategoriasWizard(SUBCATEGORIAS_DESEOS));
  subcategoriasAhorro = signal<SubcategoriaWizard[]>(toSubcategoriasWizard(SUBCATEGORIAS_AHORRO));

  pasos = computed<PasoStepper[]>(() => {
    if (this.perfil() === 'personalizado') {
      return [
        { etiqueta: 'Perfil' },
        { etiqueta: 'Ingresos' },
        { etiqueta: 'Distribución' },
        { etiqueta: 'Necesidades' },
        { etiqueta: 'Ocio' },
        { etiqueta: 'Ahorro' },
      ];
    }
    return [
      { etiqueta: 'Perfil' },
      { etiqueta: 'Ingresos' },
      { etiqueta: 'Necesidades' },
      { etiqueta: 'Ocio' },
      { etiqueta: 'Ahorro' },
    ];
  });

  stepContent = computed(() => {
    const paso = this.pasoActual();
    if (this.perfil() === 'personalizado') {
      return (['perfil', 'ingresos', 'distribucion', 'necesidades', 'ocio', 'ahorro'] as const)[paso] ?? 'perfil';
    }
    return (['perfil', 'ingresos', 'necesidades', 'ocio', 'ahorro'] as const)[paso] ?? 'perfil';
  });

  ultimoPaso = computed(() => (this.perfil() === 'personalizado' ? 5 : 4));

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigPresupuesto>('presupuesto');
    if (existente) {
      const c = existente.config;
      this.perfil.set(c.perfil);
      this.tipoVinculacionLaboral.set(c.tipoVinculacionLaboral);
      this.porcentajeNecesidades.set(c.porcentajeNecesidades);
      this.porcentajeDeseos.set(c.porcentajeDeseos);
      this.porcentajeAhorro.set(c.porcentajeAhorro);
      this.fuentesIngreso.set(c.fuentesIngreso);
      this.subcategoriasNecesidades.set(c.subcategoriasNecesidades);
      this.subcategoriasDeseos.set(c.subcategoriasDeseos);
      this.subcategoriasAhorro.set(c.subcategoriasAhorro);
    }
  }

  elegirPerfil(perfil: PlantillaConfigPresupuesto['perfil']): void {
    this.perfil.set(perfil);
    if (perfil !== 'personalizado') {
      const d = DISTRIBUCION_POR_PERFIL[perfil];
      this.porcentajeNecesidades.set(d.necesidades);
      this.porcentajeDeseos.set(d.deseos);
      this.porcentajeAhorro.set(d.ahorro);
      this.tipoVinculacionLaboral.set(d.vinculacion);
    }
    // Reset to step 0 when changing profile type
    this.pasoActual.set(0);
  }

  agregarFuente(): void {
    this.fuentesIngreso.update((list) => [...list, { campo: 'otros', etiqueta: '' }]);
  }

  actualizarFuente(index: number, etiqueta: string): void {
    this.fuentesIngreso.update((list) =>
      list.map((f, i) => (i === index ? { ...f, etiqueta } : f)),
    );
  }

  eliminarFuente(index: number): void {
    this.fuentesIngreso.update((list) => list.filter((_, i) => i !== index));
  }

  toggleSubcategoria(lista: 'necesidades' | 'deseos' | 'ahorro', id: string): void {
    const signalRef =
      lista === 'necesidades'
        ? this.subcategoriasNecesidades
        : lista === 'deseos'
          ? this.subcategoriasDeseos
          : this.subcategoriasAhorro;
    signalRef.update((items) =>
      items.map((item) => (item.id === id ? { ...item, visible: !item.visible } : item)),
    );
  }

  totalDistribucionPersonalizada = computed(
    () => this.porcentajeNecesidades() + this.porcentajeDeseos() + this.porcentajeAhorro(),
  );

  irAPaso(paso: number): void {
    this.pasoActual.set(paso);
  }

  siguiente(): void {
    if (this.pasoActual() < this.ultimoPaso()) {
      this.pasoActual.update((p) => p + 1);
    }
  }

  anterior(): void {
    if (this.pasoActual() > 0) this.pasoActual.update((p) => p - 1);
  }

  puedeGuardar = computed(
    () => this.perfil() !== 'personalizado' || this.totalDistribucionPersonalizada() === 100,
  );

  guardar(): void {
    if (!this.puedeGuardar()) return;

    const config: PlantillaConfigPresupuesto = {
      perfil: this.perfil(),
      tipoVinculacionLaboral: this.tipoVinculacionLaboral(),
      porcentajeNecesidades: this.porcentajeNecesidades(),
      porcentajeDeseos: this.porcentajeDeseos(),
      porcentajeAhorro: this.porcentajeAhorro(),
      fuentesIngreso: this.fuentesIngreso(),
      subcategoriasNecesidades: this.subcategoriasNecesidades(),
      subcategoriasDeseos: this.subcategoriasDeseos(),
      subcategoriasAhorro: this.subcategoriasAhorro(),
    };
    this.plantillaSvc.guardar('presupuesto', config);
    this.guardado.emit();
  }
}

