import { Component, ChangeDetectionStrategy } from '@angular/core';
import { EntornosContentComponent } from './entornos-content/entornos-content.component';

@Component({
  selector: 'app-entornos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EntornosContentComponent],
  template: `<app-entornos-content />`,
})
export class EntornosComponent {}
