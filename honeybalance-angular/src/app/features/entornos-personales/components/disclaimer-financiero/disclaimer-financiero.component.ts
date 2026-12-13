import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { InfoBannerComponent } from '../info-banner/info-banner.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-disclaimer-financiero',
  standalone: true,
  imports: [InfoBannerComponent],
  templateUrl: './disclaimer-financiero.component.html',
  styleUrl: './disclaimer-financiero.component.scss',
})
export class DisclaimerFinancieroComponent {
  /** Texto adicional específico del módulo (opcional, se añade al mensaje base). */
  notaAdicional = input<string>('');
}
