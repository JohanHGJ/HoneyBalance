import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { COLORS, SHADOWS } from '../../../../core/constants/design-tokens';

@Component({
  selector: 'ui-stat-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.scss',
})
export class UiStatCardComponent {
  icon = input.required<string>();
  iconColor = input.required<string>();
  title = input.required<string>();
  value = input.required<string>();
  changeText = input.required<string>();
  changeColor = input<string>(COLORS.success);
  changeIcon = input<string>('arrow-up-right');

  clicked = output<void>();

  COLORS = COLORS;
  boxShadow = signal<string>(SHADOWS.card);

  onHover(isHovered: boolean): void {
    this.boxShadow.set(isHovered ? SHADOWS.cardHover : SHADOWS.card);
  }

  getIconPath(icon: string): string {
    const icons: Record<string, string> = {
      'trending-up': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
      'trending-down': 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6',
      'arrow-up-right': 'M7 17L17 7M17 7H7M17 7v10',
      'arrow-down-right': 'M7 7l10 10M17 17H7M17 17V7',
      wallet: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
      'piggy-bank': 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      'dollar-sign': 'M12 1v22m5-18H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H7',
      'bar-chart': 'M12 20V10M18 20V4M6 20v-4',
    };
    return icons[icon] || icons['wallet'];
  }

  getChangeIconPath(): string {
    return this.getIconPath(this.changeIcon());
  }
}
