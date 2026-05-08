import { Component, Input } from '@angular/core';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';

const ICON_MAP: Record<string, string> = {
  user: 'user-circle',
  register: 'clipboard-list',
  view: 'bar-chart-2',
};

@Component({
  selector: 'app-step-icon',
  standalone: true,
  imports: [HbIconComponent],
  template: `<hb-icon [name]="resolvedIcon" [size]="64"></hb-icon>`,
})
export class StepIconComponent {
  @Input() name!: string;

  get resolvedIcon(): string {
    return ICON_MAP[this.name] ?? this.name;
  }
}
