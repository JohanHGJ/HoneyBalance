import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp } from '../../../../shared/animations';
import { HowItWorksContentComponent } from './how-it-works-content/how-it-works-content.component';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [CommonModule, HowItWorksContentComponent],
  animations: [fadeInUp],
  template: `
    <!-- Uso del hijo presentacional -->
    <section id="how-it-works" class="relative py-16 md:py-20 bg-[#1C1C1C] overflow-hidden">
      <app-how-it-works-content></app-how-it-works-content>
    </section>
  `,
})
export class HowItWorksComponent {}
