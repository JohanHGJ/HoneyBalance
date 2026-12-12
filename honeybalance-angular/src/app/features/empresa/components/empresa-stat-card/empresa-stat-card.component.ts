import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empresa-stat-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="estat-card" [class.estat-card--hovered]="hovered"
         (mouseenter)="hovered = true" (mouseleave)="hovered = false"
         [style.--accent]="accent"
         [style.--accent-dim]="accentDim">
      <!-- Corner glow -->
      <div class="estat-card__glow"></div>

      <div class="estat-card__top">
        <span class="estat-card__label">{{ label }}</span>
        <div class="estat-card__icon-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="18" height="18">
            <path [attr.d]="iconPath" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>

      <div>
        <div class="estat-card__value">{{ value }}</div>
        @if (change) {
          <div class="estat-card__change" [class.estat-card__change--positive]="positive" [class.estat-card__change--negative]="!positive">
            {{ positive ? '↑' : '↓' }} {{ change }}
          </div>
        }
      </div>
    </div>
  `,
  styleUrl: './empresa-stat-card.component.scss',
})
export class EmpresaStatCardComponent {
  @Input() label  = '';
  @Input() value  = '';
  @Input() change = '';
  @Input() positive = true;
  @Input() iconPath = 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z';
  @Input() accent    = 'var(--hb-e-primary)';
  @Input() accentDim = 'var(--hb-e-primary-dim)';

  hovered = false;
}
