import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { BackgroundParticlesComponent } from '../../features/features-content/background-particles.component';

type FilterType = 'all' | 'income' | 'expense';

interface Transaction {
  id: number;
  name: string;
  cat: string;
  date: string;
  amount: number;
  type: 'income' | 'expense';
}

const listAnimation = trigger('listAnimation', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateX(-20px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
  ]),
  transition(':leave', [
    animate('200ms ease-in', style({ opacity: 0, transform: 'translateX(20px)' })),
  ]),
]);

@Component({
  selector: 'app-why-use-content',
  standalone: true,
  imports: [CommonModule, BackgroundParticlesComponent],
  animations: [listAnimation],
  templateUrl: './why-use-content.component.html',
  styleUrls: ['./why-use-content.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhyUseContentComponent {
  filter: FilterType = 'all';

  readonly transactions: Transaction[] = [
    { id: 1, name: 'dfgh', cat: 'Alimentación', date: '2026-04-24', amount: 2345, type: 'expense' },
    { id: 2, name: 'Jorman', cat: 'Alimentación', date: '2026-03-14', amount: 4657678, type: 'income' },
    { id: 3, name: 'sdfgh', cat: 'Ropa', date: '2026-03-14', amount: 5467, type: 'expense' },
    { id: 4, name: 'Super Walmart', cat: 'Alimentación', date: '2026-02-22', amount: 820, type: 'expense' },
    { id: 5, name: 'Nómina Empresa XYZ', cat: 'Nómina', date: '2026-02-21', amount: 18500, type: 'income' },
  ];

  readonly kpiStats = {
    totalGastos: 41752,
    totalIngresos: 4705078,
    diferencia: 4663326,
    movimientos: 33,
  };

  readonly features = [
    { title: 'Búsqueda Instantánea', desc: 'Encuentra cualquier movimiento por nombre, fecha o categoría al instante.' },
    { title: 'Filtros por Categoría', desc: 'Clasifica en Alimentación, Nómina, Ropa y más para un control total.' },
    { title: 'KPIs en Tiempo Real', desc: 'Visualiza totales de gastos, ingresos y diferencia de un solo vistazo.' },
  ];

  readonly filters: { value: FilterType; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'income', label: 'Ingresos' },
    { value: 'expense', label: 'Gastos' },
  ];

  get filtered(): Transaction[] {
    return this.filter === 'all'
      ? this.transactions
      : this.transactions.filter((t) => t.type === this.filter);
  }

  setFilter(value: FilterType): void {
    this.filter = value;
  }

  formatCurrency(amount: number): string {
    return '$' + Math.abs(amount).toLocaleString('en-US');
  }
}
