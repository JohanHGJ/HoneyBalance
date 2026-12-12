import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-disclaimer-financiero',
  standalone: true,
  templateUrl: './disclaimer-financiero.component.html',
  styleUrl: './disclaimer-financiero.component.scss',
})
export class DisclaimerFinancieroComponent {
  /** Texto adicional específico del módulo (opcional, se añade al mensaje base). */
  notaAdicional = input<string>('');
}
