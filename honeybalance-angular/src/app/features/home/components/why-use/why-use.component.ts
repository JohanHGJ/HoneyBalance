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
    <section class="min-h-[100vh] flex items-center py-20 bg-[#0F0F0F]">
      <app-why-use-content />
    </section>
  `,
})
export class WhyUseComponent {}
