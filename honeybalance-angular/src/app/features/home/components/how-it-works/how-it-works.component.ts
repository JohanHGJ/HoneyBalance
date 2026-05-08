import { Component } from '@angular/core';
import { TemplatesFeatureComponent } from './templates-feature.component';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [TemplatesFeatureComponent],
  template: `<app-templates-feature />`,
})
export class HowItWorksComponent {}
