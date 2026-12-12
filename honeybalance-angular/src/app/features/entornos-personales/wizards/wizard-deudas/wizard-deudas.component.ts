import { Component, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigDeudas } from '../../models/plantilla-config.model';
import { TipoDeuda } from '../../models/deuda.model';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';

const TIPOS_DEUDA_WIZARD: { value: TipoDeuda; label: string }[] = [
  { value: 'consumo', label: 'Tarjeta de crédito / consumo' },
  { value: 'libranza', label: 'Préstamo personal / libranza' },
  { value: 'hipotecario', label: 'Hipoteca' },
  { value: 'microcredito', label: 'Microcrédito' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-deudas',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent, CurrencyInputDirective],
  templateUrl: './wizard-deudas.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardDeudasComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  readonly tiposDeudaOpciones = TIPOS_DEUDA_WIZARD;

  pasos: PasoStepper[] = [
    { etiqueta: 'Tipos de deuda' },
    { etiqueta: 'Estrategia' },
    { etiqueta: 'Pago extra' },
  ];
  pasoActual = signal(0);

  tiposDeuda = signal<TipoDeuda[]>([]);
  estrategiaPreferida = signal<PlantillaConfigDeudas['estrategiaPreferida']>('comparar');
  tienePagoExtra = signal(false);
  pagoExtraFijo = signal<number | null>(null);

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigDeudas>('deudas');
    if (existente) {
      const c = existente.config;
      this.tiposDeuda.set(c.tiposDeuda);
      this.estrategiaPreferida.set(c.estrategiaPreferida);
      this.tienePagoExtra.set(c.pagoExtraFijo !== null);
      this.pagoExtraFijo.set(c.pagoExtraFijo);
    }
  }

  toggleTipoDeuda(tipo: TipoDeuda): void {
    this.tiposDeuda.update((list) =>
      list.includes(tipo) ? list.filter((t) => t !== tipo) : [...list, tipo],
    );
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
    const config: PlantillaConfigDeudas = {
      tiposDeuda: this.tiposDeuda(),
      estrategiaPreferida: this.estrategiaPreferida(),
      pagoExtraFijo: this.tienePagoExtra() ? this.pagoExtraFijo() : null,
    };
    this.plantillaSvc.guardar('deudas', config);
    this.guardado.emit();
  }
}
