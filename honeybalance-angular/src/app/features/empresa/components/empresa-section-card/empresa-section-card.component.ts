import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empresa-section-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="esection-card">
      @if (title) {
        <div class="esection-card__header">
          <div>
            <div class="esection-card__title">{{ title }}</div>
            @if (subtitle) {
              <div class="esection-card__subtitle">{{ subtitle }}</div>
            }
          </div>
          <ng-content select="[slot=action]" />
        </div>
      }
      <ng-content />
    </div>
  `,
  styles: [`
    .esection-card {
      background: var(--hb-e-surface);
      border: 1px solid var(--hb-e-card-border);
      border-radius: 20px;
      overflow: hidden;
      box-shadow: inset 0 1px 0 rgba(var(--hb-e-primary-rgb), 0.12);
    }

    .esection-card__header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid var(--hb-e-border);
    }

    .esection-card__title {
      color: var(--hb-e-text);
      font-weight: 600;
      font-size: 15px;
      font-family: 'Inter', sans-serif;
    }

    .esection-card__subtitle {
      color: var(--hb-e-text-sec);
      font-size: 12px;
      margin-top: 2px;
      font-family: 'Inter', sans-serif;
    }

    @media (max-width: 768px) {
      .esection-card__header {
        flex-wrap: wrap;
        gap: 12px;
        padding: 16px;
      }
    }
  `],
})
export class EmpresaSectionCardComponent {
  @Input() title    = '';
  @Input() subtitle = '';
}
