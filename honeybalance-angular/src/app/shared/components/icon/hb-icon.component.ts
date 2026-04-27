import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  input,
} from '@angular/core';

@Component({
  selector: 'hb-icon',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <iconify-icon
      [attr.icon]="resolvedIcon()"
      [attr.width]="size()"
      [attr.height]="size()"
      [style.color]="color()"
      [attr.aria-hidden]="decorative() ? 'true' : null"
      [attr.aria-label]="!decorative() ? ariaLabel() : null"
    ></iconify-icon>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        line-height: 0;
        vertical-align: middle;
        color: inherit;
      }

      iconify-icon {
        display: inline-block;
      }
    `,
  ],
})
export class HbIconComponent {
  name = input.required<string>();
  size = input<number>(16);
  color = input<string>('currentColor');

  /** True when icon is decorative and should be ignored by screen readers */
  decorative = input<boolean>(true);
  ariaLabel = input<string>('');

  readonly resolvedIcon = computed(() => {
    const raw = (this.name() || '').trim();
    if (!raw) return '';

    // If caller already provided a prefix, keep it (e.g. "lucide:bug").
    if (raw.includes(':')) return raw;

    // Default to the offline Lucide pack.
    return `lucide:${raw}`;
  });
}
