import { Component } from '@angular/core';
import { GoalsFeatureComponent } from './goals-feature.component';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [GoalsFeatureComponent],
  template: `<app-goals-feature />`,
})
export class TestimonialsComponent {}
