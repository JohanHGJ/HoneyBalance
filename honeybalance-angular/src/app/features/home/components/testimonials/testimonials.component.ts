import { Component, ChangeDetectionStrategy } from '@angular/core';
import { GoalsFeatureComponent } from './goals-feature.component';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GoalsFeatureComponent],
  template: `<app-goals-feature />`,
})
export class TestimonialsComponent {}
