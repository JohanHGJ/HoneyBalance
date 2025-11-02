import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Placeholder para AnimatedBackground.
 * Otro integrante implementará las figuras animadas.
 * API sugerida:
 * - intensity: 'low' | 'medium' | 'high'
 * - colorA, colorB: strings con colores tailwind/hex
 * - blur: boolean
 */
@Component({
  selector: 'app-animated-background',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- TODO: Implementar elementos animados. Este stub no renderiza nada visible por defecto. -->
    <div class="absolute inset-0 pointer-events-none" aria-hidden="true"></div>
  `,
})
export class AnimatedBackgroundComponent {
  @Input() intensity: 'low' | 'medium' | 'high' = 'medium';
  @Input() colorA = '#FFD8A9';
  @Input() colorB = '#EBA94E';
  @Input() blur = true;
}
