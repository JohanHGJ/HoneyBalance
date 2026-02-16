import { Component } from '@angular/core';
import { WhyUseContentComponent } from './why-use-content/why-use-content.component';

@Component({
  selector: 'app-why-use',
  standalone: true,
  imports: [WhyUseContentComponent],
  template: `<app-why-use-content />`,
})
export class WhyUseComponent {}
