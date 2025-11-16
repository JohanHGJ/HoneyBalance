import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp } from '../../../../shared/animations';
import { WhyUseContentComponent } from './why-use-content/why-use-content.component';

@Component({
  selector: 'app-why-use',
  standalone: true,
  imports: [CommonModule, WhyUseContentComponent],
  animations: [fadeInUp],
  template: `
    <section class="py-16 md:py-20 section-bg" style="--section-bg-to:#171717">
      <app-why-use-content />
    </section>
  `,
})
export class WhyUseComponent {}
