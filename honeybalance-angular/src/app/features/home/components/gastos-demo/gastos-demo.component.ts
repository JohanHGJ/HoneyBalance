import { Component, ChangeDetectionStrategy } from '@angular/core';
import { GastosDemoContentComponent } from './gastos-demo-content/gastos-demo-content.component';

@Component({
  selector: 'app-gastos-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GastosDemoContentComponent],
  template: `<app-gastos-demo-content />`,
})
export class GastosDemoComponent {}
