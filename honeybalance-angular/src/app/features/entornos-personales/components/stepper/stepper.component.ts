import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

export interface PasoStepper {
  etiqueta: string;
  descripcion?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-stepper',
  standalone: true,
  templateUrl: './stepper.component.html',
  styleUrl: './stepper.component.scss',
})
export class StepperComponent {
  pasos = input.required<PasoStepper[]>();
  pasoActual = input<number>(0);

  cambiarPaso = output<number>();

  onPasoClick(index: number): void {
    if (index <= this.pasoActual()) {
      this.cambiarPaso.emit(index);
    }
  }

  esCompletado(index: number): boolean {
    return index < this.pasoActual();
  }

  esActivo(index: number): boolean {
    return index === this.pasoActual();
  }
}
