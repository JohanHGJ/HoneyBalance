import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MetaAhorro } from '../../../services/dashboard-personal.service';
import { getGoalIcon } from '../../../utils/goal-icons';

@Component({
  selector: 'app-metas-ahorro-panel',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './metas-ahorro-panel.component.html',
  styleUrl: './metas-ahorro-panel.component.scss',
})
export class MetasAhorroPanelComponent {
  @Input() metas: MetaAhorro[] = [];

  getGoalIcon = getGoalIcon;

  pct(meta: MetaAhorro): number {
    return Math.round((meta.actual / meta.meta) * 100);
  }

  formatCurrency(n: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(n);
  }

  barDelay(meta: MetaAhorro): string {
    return `${meta.id * 0.08}s`;
  }

  iconBg(color: string): string {
    return color + '26';
  }

  iconBorder(color: string): string {
    return color + '40';
  }
}
