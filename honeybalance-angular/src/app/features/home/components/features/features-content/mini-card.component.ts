import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-mini-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-[rgba(17,17,17,0.8)] backdrop-blur
                border border-[rgba(246,198,103,0.3)]
                rounded-xl py-3 px-4
                shadow-[0_0_60px_rgba(246,198,103,0.15)]"
    >
      <ng-content></ng-content>
    </div>
  `,
})
export class MiniCardComponent {}
