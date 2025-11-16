import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp, scaleIn } from '../../../../shared/animations';
import { TestimonialsContentComponent } from './testimonials-content/testimonials-content.component';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [CommonModule, TestimonialsContentComponent],
  animations: [fadeInUp, scaleIn],
  template: `
  <section class="relative py-16 md:py-20 section-bg overflow-hidden" style="--section-bg-from:#0E0E0E; --section-bg-to:#1E1E1E">

      <!-- Esta es la sección que migramos -->
      <app-testimonials-content></app-testimonials-content>
    </section>
  `,
})
export class TestimonialsComponent {}
