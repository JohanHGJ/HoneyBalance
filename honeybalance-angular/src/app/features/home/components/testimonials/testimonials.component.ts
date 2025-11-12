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
  <section class="relative py-16 md:py-20 bg-[#1C1C1C] overflow-hidden">
      <!-- Aquí iría tu OptimizedBackground si lo necesitas -->
      <!-- <app-optimized-background></app-optimized-background> -->

      <!-- Esta es la sección que migramos -->
      <app-testimonials-content></app-testimonials-content>
    </section>
  `,
})
export class TestimonialsComponent {}
