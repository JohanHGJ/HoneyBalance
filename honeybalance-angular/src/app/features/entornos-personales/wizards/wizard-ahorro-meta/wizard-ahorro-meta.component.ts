import { Component, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigAhorroMeta } from '../../models/plantilla-config.model';
import { validarTasa } from '../../services/tasa-usura.service';

const TASA_Y_PLAZO_SUGERIDOS: Record<
  Exclude<PlantillaConfigAhorroMeta['tipoAhorro'], 'personalizado'>,
  number
> = {
  emergencia: 4,
  'corto-plazo': 4,
  'largo-plazo': 8,
  inversion: 12,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-ahorro-meta',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent],
  templateUrl: './wizard-ahorro-meta.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardAhorroMetaComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  pasos: PasoStepper[] = [
    { etiqueta: 'Número de metas' },
    { etiqueta: 'Tipo de ahorro' },
    { etiqueta: 'Frecuencia y secciones' },
  ];
  pasoActual = signal(0);

  numMetas = signal<1 | 2 | 3>(1);
  tipoAhorro = signal<PlantillaConfigAhorroMeta['tipoAhorro']>('corto-plazo');
  tasaRendimientoDefault = signal(4);
  frecuenciaAporte = signal<PlantillaConfigAhorroMeta['frecuenciaAporte']>('mensual');
  mostrarGrafico = signal(true);
  mostrarHitos = signal(true);

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigAhorroMeta>('ahorro-meta');
    if (existente) {
      const c = existente.config;
      this.numMetas.set(c.numMetas);
      this.tipoAhorro.set(c.tipoAhorro);
      this.tasaRendimientoDefault.set(c.tasaRendimientoDefault);
      this.frecuenciaAporte.set(c.frecuenciaAporte);
      this.mostrarGrafico.set(c.mostrarGrafico);
      this.mostrarHitos.set(c.mostrarHitos);
    }
  }

  elegirTipoAhorro(tipo: PlantillaConfigAhorroMeta['tipoAhorro']): void {
    this.tipoAhorro.set(tipo);
    if (tipo !== 'personalizado') {
      this.tasaRendimientoDefault.set(TASA_Y_PLAZO_SUGERIDOS[tipo]);
    }
  }

  alertaUsura(): string | null {
    const validacion = validarTasa(this.tasaRendimientoDefault());
    return validacion.valida ? null : validacion.mensaje ?? null;
  }

  irAPaso(paso: number): void {
    this.pasoActual.set(paso);
  }

  siguiente(): void {
    if (this.pasoActual() < this.pasos.length - 1) this.pasoActual.update((p) => p + 1);
  }

  anterior(): void {
    if (this.pasoActual() > 0) this.pasoActual.update((p) => p - 1);
  }

  guardar(): void {
    const config: PlantillaConfigAhorroMeta = {
      numMetas: this.numMetas(),
      tipoAhorro: this.tipoAhorro(),
      tasaRendimientoDefault: this.tasaRendimientoDefault(),
      frecuenciaAporte: this.frecuenciaAporte(),
      mostrarGrafico: this.mostrarGrafico(),
      mostrarHitos: this.mostrarHitos(),
    };
    this.plantillaSvc.guardar('ahorro-meta', config);
    this.guardado.emit();
  }
}
