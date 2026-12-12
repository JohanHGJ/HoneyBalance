import { Component, computed, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigFondoEmergencia } from '../../models/plantilla-config.model';
import {
  SituacionLaboral,
  EstabilidadIngresos,
  TipoContrato,
  calcularMesesRecomendados,
  DISTRIBUCION_SUGERIDA,
} from '../../models/fondo-emergencia.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-fondo-emergencia',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent],
  templateUrl: './wizard-fondo-emergencia.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardFondoEmergenciaComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  pasos: PasoStepper[] = [{ etiqueta: 'Tu perfil' }, { etiqueta: 'Preferencias del fondo' }];
  pasoActual = signal(0);

  situacionLaboral = signal<SituacionLaboral | null>(null);
  estabilidad = signal<EstabilidadIngresos | null>(null);
  tipoContrato = signal<TipoContrato | null>(null);
  dependientes = signal<0 | 1 | 2 | 3>(0);

  usarDistribucionEstandar = signal(true);
  distribucionPersonalizada = signal(DISTRIBUCION_SUGERIDA.map((d) => ({ ...d })));
  vistaInicial = signal<1 | 2 | 3>(1);

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigFondoEmergencia>('fondo-emergencia');
    if (existente) {
      const c = existente.config;
      this.situacionLaboral.set(c.situacionLaboral);
      this.estabilidad.set(c.estabilidad);
      this.tipoContrato.set(c.tipoContrato);
      this.dependientes.set(c.dependientes);
      this.distribucionPersonalizada.set(c.distribucion);
      this.vistaInicial.set(c.vistaInicial);
      this.usarDistribucionEstandar.set(
        JSON.stringify(c.distribucion) === JSON.stringify(DISTRIBUCION_SUGERIDA),
      );
    }
  }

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

  totalDistribucionPersonalizada = computed(() =>
    this.distribucionPersonalizada().reduce((sum, d) => sum + d.porcentaje, 0),
  );

  irAPaso(paso: number): void {
    this.pasoActual.set(paso);
  }

  siguiente(): void {
    if (this.pasoActual() < this.pasos.length - 1) this.pasoActual.update((p) => p + 1);
  }

  anterior(): void {
    if (this.pasoActual() > 0) this.pasoActual.update((p) => p - 1);
  }

  updatePorcentajePersonalizado(index: number, valor: number): void {
    this.distribucionPersonalizada.update((dist) =>
      dist.map((d, i) => (i === index ? { ...d, porcentaje: isNaN(valor) ? 0 : valor } : d)),
    );
  }

  puedeGuardar = computed(
    () => this.perfilCompleto() && (this.usarDistribucionEstandar() || this.totalDistribucionPersonalizada() === 100),
  );

  guardar(): void {
    if (!this.puedeGuardar()) return;

    const config: PlantillaConfigFondoEmergencia = {
      situacionLaboral: this.situacionLaboral()!,
      estabilidad: this.estabilidad()!,
      tipoContrato: this.situacionLaboral() === 'empleado' ? this.tipoContrato() : null,
      dependientes: this.dependientes(),
      distribucion: this.usarDistribucionEstandar()
        ? DISTRIBUCION_SUGERIDA
        : this.distribucionPersonalizada(),
      vistaInicial: this.vistaInicial(),
    };

    this.plantillaSvc.guardar('fondo-emergencia', config);
    this.guardado.emit();
  }
}
