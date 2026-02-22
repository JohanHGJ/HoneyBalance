import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomTemplateUse } from '../../../../../core/models/template.models';

type TimePeriod = 'mañana' | 'tarde' | 'noche' | 'madrugada';

interface PeriodInfo {
  key: TimePeriod;
  label: string;
  count: number;
  borderClass: string;
  bgClass: string;
  textClass: string;
  barClass: string;
}

@Component({
  selector: 'app-patrones-temporales',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './patrones-temporales.component.html',
  styleUrl: './patrones-temporales.component.scss',
})
export class PatronesTemporalesComponent {
  uses = input<CustomTemplateUse[]>([]);

  private getTimePeriod(date: Date): TimePeriod {
    const h = date.getHours();
    if (h >= 6 && h < 12) return 'mañana';
    if (h >= 12 && h < 18) return 'tarde';
    if (h >= 18 && h < 24) return 'noche';
    return 'madrugada';
  }

  periods = computed<PeriodInfo[]>(() => {
    const uses = this.uses();
    const counts: Record<TimePeriod, number> = { mañana: 0, tarde: 0, noche: 0, madrugada: 0 };
    uses.forEach((u) => counts[this.getTimePeriod(new Date(u.createdAt))]++);

    const defs: Omit<PeriodInfo, 'count'>[] = [
      {
        key: 'mañana',
        label: 'Mañana',
        borderClass: 'border-yellow-500/30',
        bgClass: 'bg-yellow-950/20',
        textClass: 'text-yellow-400',
        barClass: 'bg-yellow-400',
      },
      {
        key: 'tarde',
        label: 'Tarde',
        borderClass: 'border-orange-500/30',
        bgClass: 'bg-orange-950/20',
        textClass: 'text-orange-400',
        barClass: 'bg-orange-400',
      },
      {
        key: 'noche',
        label: 'Noche',
        borderClass: 'border-blue-500/30',
        bgClass: 'bg-blue-950/20',
        textClass: 'text-blue-400',
        barClass: 'bg-blue-400',
      },
      {
        key: 'madrugada',
        label: 'Madrugada',
        borderClass: 'border-indigo-500/30',
        bgClass: 'bg-indigo-950/20',
        textClass: 'text-indigo-400',
        barClass: 'bg-indigo-400',
      },
    ];

    return defs.map((d) => ({ ...d, count: counts[d.key] }));
  });

  totalCount = computed(() => this.uses().length);

  getPeriodWidth(count: number): number {
    const total = this.totalCount();
    return total > 0 ? (count / total) * 100 : 0;
  }

  mostActivePeriod = computed<PeriodInfo | null>(() => {
    const p = this.periods();
    if (!p.length) return null;
    return p.reduce((best, curr) => (curr.count > best.count ? curr : best), p[0]);
  });

  mostActiveDay = computed<{ name: string; count: number } | null>(() => {
    const uses = this.uses();
    if (!uses.length) return null;
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dayCounts = new Array(7).fill(0);
    uses.forEach((u) => dayCounts[new Date(u.createdAt).getDay()]++);
    const maxIdx = dayCounts.indexOf(Math.max(...dayCounts));
    return { name: dayNames[maxIdx], count: dayCounts[maxIdx] };
  });
}
