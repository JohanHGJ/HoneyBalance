import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeaturesContentComponent } from './features-content/features-content.component';

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, FeaturesContentComponent],
  template: `
    <section id="features" class="relative py-16 md:py-20 bg-[#1C1C1C] overflow-hidden">
      <!-- Aquí iría tu OptimizedBackground si lo necesitas -->
      <!-- <app-optimized-background></app-optimized-background> -->

      <!-- Sección migrada -->
      <app-features-content></app-features-content>
    </section>
  `,
})
export class FeaturesComponent {
}
