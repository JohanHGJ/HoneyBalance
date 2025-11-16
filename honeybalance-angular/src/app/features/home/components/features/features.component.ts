import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeaturesContentComponent } from './features-content/features-content.component';

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, FeaturesContentComponent],
  template: `
    <section id="features" class="relative py-16 md:py-20 section-bg overflow-hidden">
      <!-- Sección migrada -->
      <app-features-content></app-features-content>
    </section>
  `,
})
export class FeaturesComponent {
}
