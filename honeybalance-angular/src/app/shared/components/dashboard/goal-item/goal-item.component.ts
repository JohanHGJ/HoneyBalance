import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Goal {
  id: number;
  nombre: string;
  montoObjetivo: number;
  montoActual: number;
  color?: string;
}

@Component({
  selector: 'app-goal-item',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="goal-item">
      <div class="goal-header">
        <h4 class="goal-name">{{ goal().nombre }}</h4>
        <span class="goal-percentage">{{ getPercentage() }}%</span>
      </div>

      <div class="goal-progress">
        <div
          class="goal-progress-bar"
          [style.width.%]="getPercentage()"
          [style.background]="getGradient()"
        ></div>
      </div>

      <div class="goal-amounts">
        <span class="goal-current">{{ formatCurrency(goal().montoActual) }}</span>
        <span class="goal-target">de {{ formatCurrency(goal().montoObjetivo) }}</span>
      </div>
    </div>
  `,
  styleUrl: './goal-item.component.scss',
})
export class GoalItemComponent {
  goal = input.required<Goal>();

  getPercentage(): number {
    const percentage = (this.goal().montoActual / this.goal().montoObjetivo) * 100;
    return Math.min(Math.round(percentage), 100);
  }

  getGradient(): string {
    const color = this.goal().color || '#FFD8A9';
    return `linear-gradient(to right, ${color}, ${color}CC)`;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}
