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
  styles: [`
    .estat-card {
      position: relative;
      background: var(--hb-e-surface);
      border: 1px solid var(--hb-e-card-border);
      border-radius: 20px;
      padding: 28px 28px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      overflow: hidden;
      cursor: default;
      box-shadow: inset 0 1px 0 rgba(var(--hb-e-primary-rgb), 0.15);
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;

      &--hovered {
        transform: translateY(-3px) scale(1.022);
        border-color: var(--hb-e-card-border-hover);
        background: rgba(var(--hb-e-primary-rgb), 0.08);
        box-shadow:
          0 0 48px rgba(var(--hb-e-primary-rgb), 0.10),
          0 12px 40px rgba(0,0,0,0.25),
          inset 0 1px 0 rgba(var(--hb-e-primary-rgb), 0.25);
      }
    }

    .estat-card__glow {
      position: absolute;
      top: 0; right: 0;
      width: 130px; height: 130px;
      background: radial-gradient(circle, var(--accent-dim, rgba(255,216,169,0.15)) 0%, transparent 70%);
      border-radius: 0 20px 0 0;
      pointer-events: none;
    }

    .estat-card__top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .estat-card__label {
      color: var(--hb-e-text-sec);
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0.02em;
      font-family: 'Inter', sans-serif;
    }

    .estat-card__icon-wrap {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: var(--accent-dim, var(--hb-e-primary-dim));
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent, var(--hb-e-primary));
      flex-shrink: 0;
    }

    .estat-card__value {
      color: var(--hb-e-text);
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1;
      font-family: 'Inter', sans-serif;
    }

    .estat-card__change {
      margin-top: 8px;
      font-size: 13px;
      font-family: 'Inter', sans-serif;
      display: flex;
      align-items: center;
      gap: 4px;

      &--positive { color: var(--hb-e-success); }
      &--negative { color: var(--hb-e-danger); }
    }
  `],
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
