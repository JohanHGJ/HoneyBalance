import { Component, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { COLORS, SHADOWS } from '../../../../core/constants/design-tokens';

@Component({
  selector: 'ui-kpi-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.scss',
})
export class UiKpiCardComponent {
  icon = input.required<string>();
  iconColor = input.required<string>();
  iconBg = input.required<string>();
  iconBorder = input.required<string>();
  label = input.required<string>();
  value = input.required<string>();

  COLORS = COLORS;
  boxShadow = signal<string>(SHADOWS.cardKPI);
  translateY = signal('0px');

  onHover(isHovered: boolean): void {
    this.boxShadow.set(isHovered ? SHADOWS.cardKPIHover : SHADOWS.cardKPI);
    this.translateY.set(isHovered ? '-2px' : '0px');
  }

  getIconPath(icon: string): string {
    const icons: Record<string, string> = {
      'bar-chart': 'M12 20V10M18 20V4M6 20v-4',
      'dollar-sign': 'M12 1v22m5-18H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H7',
      target: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
      'trending-up': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
      activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
      wallet: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    };
    return icons[icon] || icons['bar-chart'];
  }
}
