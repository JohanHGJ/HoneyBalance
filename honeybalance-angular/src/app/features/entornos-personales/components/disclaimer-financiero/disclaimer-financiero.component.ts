import { Component, input } from '@angular/core';

@Component({
  selector: 'app-disclaimer-financiero',
  standalone: true,
  templateUrl: './disclaimer-financiero.component.html',
  styleUrl: './disclaimer-financiero.component.scss',
})
export class DisclaimerFinancieroComponent {
  /** Texto adicional específico del módulo (opcional, se añade al mensaje base). */
  notaAdicional = input<string>('');
}
