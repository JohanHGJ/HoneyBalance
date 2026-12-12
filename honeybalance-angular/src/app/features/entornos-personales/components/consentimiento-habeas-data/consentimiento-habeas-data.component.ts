import { Component, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';

/**
 * Modal de consentimiento informado (Ley 1581/2012 - Habeas Data), bloqueante:
 * no se cierra al hacer click en el overlay ni tiene botón de cerrar — el usuario
 * debe aceptar explícitamente para poder guardar datos financieros.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-consentimiento-habeas-data',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('modalAnim', [
      state('in', style({ opacity: 1, transform: 'scale(1) translateY(0)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.94) translateY(8px)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92) translateY(20px)' }),
        animate('280ms cubic-bezier(0.34, 1.3, 0.64, 1)'),
      ]),
      transition('in => out', [animate('200ms ease-in')]),
    ]),
  ],
  templateUrl: './consentimiento-habeas-data.component.html',
  styleUrl: './consentimiento-habeas-data.component.scss',
})
export class ConsentimientoHabeasDataComponent {
  aceptado = output<void>();
  rechazado = output<void>();

  closing = false;

  onAceptar(): void {
    this.aceptado.emit();
  }

  onRechazar(): void {
    this.rechazado.emit();
  }
}
