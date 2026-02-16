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
    {
      id: 1,
      name: 'Spotify Premium',
      cat: 'Entretenimiento',
      date: '22/01/2026',
      amount: -29.0,
      type: 'expense' as const,
    },
    {
      id: 2,
      name: 'Diseño Freelance',
      cat: 'Ingresos',
      date: '21/01/2026',
      amount: 1250.0,
      type: 'income' as const,
    },
    {
      id: 3,
      name: 'Supermercado',
      cat: 'Hogar',
      date: '20/01/2026',
      amount: -145.2,
      type: 'expense' as const,
    },
    {
      id: 4,
      name: 'Cafetería',
      cat: 'Alimentación',
      date: '20/01/2026',
      amount: -12.5,
      type: 'expense' as const,
    },
  ];

  readonly features = [
    {
      title: 'Búsqueda Instantánea',
      desc: 'Encuentra cualquier gasto por nombre, categoría o fecha.',
    },
    {
      title: 'Categorización Automática',
      desc: 'El sistema aprende de tus hábitos para organizar por ti.',
    },
    { title: 'Acciones en Lote', desc: 'Edita o elimina múltiples registros a la vez.' },
  ];

  readonly filters: { value: FilterType; label: string }[] = [
    { value: 'all', label: 'Todo' },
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
    return Math.abs(amount).toLocaleString('es-CO', { style: 'currency', currency: 'COP' });
  }
}
