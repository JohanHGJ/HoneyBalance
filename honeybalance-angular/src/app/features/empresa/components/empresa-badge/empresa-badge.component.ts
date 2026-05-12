import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'primary' | 'muted' | 'purple';

@Component({
  selector: 'app-empresa-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <span class="ebadge" [class]="'ebadge--' + variant">
      <ng-content />
    </span>
  `,
  styles: [`
    .ebadge {
      border-radius: 8px;
      padding: 3px 10px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-family: 'Inter', sans-serif;

      &--success { background: var(--hb-e-success-dim); color: var(--hb-e-success); }
      &--danger  { background: var(--hb-e-danger-dim);  color: var(--hb-e-danger); }
      &--warning { background: var(--hb-e-warning-dim); color: var(--hb-e-warning); }
      &--primary { background: var(--hb-e-primary-dim); color: var(--hb-e-primary); }
      &--purple  { background: var(--hb-e-purple-dim);  color: var(--hb-e-purple); }
      &--muted   { background: var(--hb-e-surface-active); color: var(--hb-e-text-sec); }
    }
  `],
})
export class EmpresaBadgeComponent {
  @Input() variant: BadgeVariant = 'primary';
}
