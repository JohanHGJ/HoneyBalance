import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dash-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-[rgba(17,17,17,0.9)] backdrop-blur-xl
                border border-[rgba(246,198,103,0.3)]
                rounded-2xl p-5
                shadow-[0_0_60px_rgba(246,198,103,0.15)]"
      [ngClass]="extraClasses"
    >
      <div class="flex items-center gap-3 mb-3">
        <ng-content select="[cardIcon]"></ng-content>
        <span class="text-[0.7rem] font-semibold tracking-wider text-gray-500 uppercase">
          {{ title }}
        </span>
      </div>
      <span *ngIf="value" class="block text-[1.75rem] font-bold text-white leading-tight mt-0.5">
        {{ value }}
      </span>
      <ng-content></ng-content>
    </div>
  `,
})
export class CardComponent {
  @Input() title!: string;
  @Input() value?: string;
  @Input() extraClasses?: string | string[];
}
