import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MetasAhorroContentComponent } from './metas-ahorro-content/metas-ahorro-content.component';

@Component({
  selector: 'app-metas-ahorro',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MetasAhorroContentComponent],
  template: `<app-metas-ahorro-content />`,
})
export class MetasAhorroComponent {}
