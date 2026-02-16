import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { COLORS, BG_RGBA, BORDER_RGBA } from '../../../../core/constants/design-tokens';

@Component({
  selector: 'ui-transaction-item',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './transaction-item.component.html',
  styleUrl: './transaction-item.component.scss',
})
export class UiTransactionItemComponent {
  name = input.required<string>();
  category = input.required<string>();
  date = input.required<string>();
  amount = input.required<number>();
  type = input.required<'ingreso' | 'gasto'>();

  clicked = output<void>();

  COLORS = COLORS;
  bgColor = signal<string>(COLORS.bgTertiary);
  borderColor = signal<string>(BORDER_RGBA.graySubtle);

  onHover(isHovered: boolean): void {
    this.bgColor.set(isHovered ? COLORS.bgHover : COLORS.bgTertiary);
    this.borderColor.set(isHovered ? BORDER_RGBA.grayMedium : BORDER_RGBA.graySubtle);
  }

  iconPath = computed(() => {
    return this.type() === 'ingreso'
      ? 'M7 17L17 7M17 7H7M17 7v10'
      : 'M7 7l10 10M17 17H7M17 17V7';
  });

  iconColor = computed(() => {
    return this.type() === 'ingreso' ? COLORS.success : COLORS.error;
  });

  iconBg = computed(() => {
    return this.type() === 'ingreso' ? BG_RGBA.greenLight : BG_RGBA.redLight;
  });

  iconBorder = computed(() => {
    return this.type() === 'ingreso'
      ? `1px solid ${BORDER_RGBA.greenLight}`
      : `1px solid ${BORDER_RGBA.redLight}`;
  });

  amountColor = computed(() => {
    return this.amount() > 0 ? COLORS.success : COLORS.error;
  });

  formattedAmount = computed(() => {
    const val = this.amount();
    const prefix = val > 0 ? '+' : '';
    return prefix + new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(val);
  });
}
