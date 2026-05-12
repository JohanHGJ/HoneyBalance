import { Component, input, output, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { COLORS, BG_RGBA, BORDER_RGBA } from '../../../../core/constants/design-tokens';

type ColorScheme = 'blue' | 'green' | 'purple';

interface SchemeColors {
  bg: string;
  border: string;
  progress: string;
  text: string;
}

const COLOR_SCHEMES: Record<ColorScheme, SchemeColors> = {
  blue: {
    bg: BG_RGBA.blueGoal,
    border: BORDER_RGBA.blueLight,
    progress: COLORS.blue,
    text: COLORS.blueLight,
  },
  green: {
    bg: BG_RGBA.greenLight,
    border: BORDER_RGBA.greenLight,
    progress: COLORS.green,
    text: COLORS.greenLight,
  },
  purple: {
    bg: BG_RGBA.purpleGoal,
    border: BORDER_RGBA.purpleLight,
    progress: COLORS.purple,
    text: COLORS.purpleLight,
  },
};

@Component({
  selector: 'ui-goal-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './goal-card.component.html',
  styleUrl: './goal-card.component.scss',
})
export class UiGoalCardComponent implements OnInit {
  name = input.required<string>();
  current = input.required<number>();
  target = input.required<number>();
  progress = input.required<number>();
  colorScheme = input<ColorScheme>('blue');
  animationDelay = input<number>(0);

  clicked = output<void>();

  COLORS = COLORS;
  animatedProgress = signal(0);
  bgColor = signal<string>(COLORS.bgTertiary);
  borderColor = signal<string>(BORDER_RGBA.graySubtle);

  colors = computed<SchemeColors>(() => {
    return COLOR_SCHEMES[this.colorScheme()];
  });

  ngOnInit(): void {
    setTimeout(() => {
      this.animatedProgress.set(this.progress());
    }, 50);
  }

  onHover(isHovered: boolean): void {
    const scheme = this.colors();
    if (isHovered) {
      this.bgColor.set(COLORS.bgHover);
      this.borderColor.set(scheme.border);
    } else {
      this.bgColor.set(COLORS.bgTertiary);
      this.borderColor.set(BORDER_RGBA.graySubtle);
    }
  }

  formattedCurrent(): string {
    return this.formatCurrency(this.current());
  }

  formattedTarget(): string {
    return this.formatCurrency(this.target());
  }

  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);
  }
}
