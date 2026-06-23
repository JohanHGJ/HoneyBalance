import { Component, ChangeDetectionStrategy, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackgroundParticlesComponent } from './background-particles.component';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';

type FilterType = 'all' | 'income' | 'expense';

interface Transaction {
  id: number;
  name: string;
  cat: string;
  date: string;
  amount: number;
  type: 'income' | 'expense';
}

@Component({
  selector: 'app-gastos-demo-content',
  standalone: true,
  imports: [CommonModule, BackgroundParticlesComponent, InViewportDirective],
  templateUrl: './gastos-demo-content.component.html',
  styleUrls: ['./gastos-demo-content.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GastosDemoContentComponent implements OnDestroy {
  filter = signal<FilterType>('all');
  showToast = signal(false);
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly transactions: Transaction[] = [
    { id: 1, name: 'Nómina Mayo',           cat: 'Nómina',          date: '01 May', amount: 4800000, type: 'income'  },
    { id: 2, name: 'Supermercado Éxito',    cat: 'Alimentación',    date: '03 May', amount: 185000,  type: 'expense' },
    { id: 3, name: 'Netflix',               cat: 'Entretenimiento', date: '05 May', amount: 47000,   type: 'expense' },
    { id: 4, name: 'Gasolina Terpel',       cat: 'Transporte',      date: '07 May', amount: 130000,  type: 'expense' },
    { id: 5, name: 'Proyecto Freelance',    cat: 'Nómina',          date: '10 May', amount: 1200000, type: 'income'  },
    { id: 6, name: 'Restaurante El Portal', cat: 'Alimentación',    date: '12 May', amount: 95000,   type: 'expense' },
    { id: 7, name: 'Gimnasio Smart Fit',    cat: 'Salud',           date: '15 May', amount: 85000,   type: 'expense' },
  ];

  readonly kpiStats = {
    totalGastos:   2350000,
    totalIngresos: 5800000,
    diferencia:    3450000,
    movimientos:   24,
  };

  readonly features = [
    { title: 'Búsqueda Instantánea',  desc: 'Encuentra cualquier movimiento por nombre, fecha o categoría al instante.' },
    { title: 'Filtros Inteligentes',  desc: 'Filtra por tipo (gasto / ingreso) y categoría para un control total.' },
    { title: 'KPIs en Tiempo Real',   desc: 'Visualiza totales de gastos, ingresos y diferencia de un solo vistazo.' },
  ];

  readonly filters: { value: FilterType; label: string }[] = [
    { value: 'all',     label: 'Todos'    },
    { value: 'income',  label: 'Ingresos' },
    { value: 'expense', label: 'Gastos'   },
  ];

  filtered = computed<Transaction[]>(() =>
    this.filter() === 'all'
      ? this.transactions
      : this.transactions.filter((t) => t.type === this.filter()),
  );

  setFilter(value: FilterType): void {
    this.filter.set(value);
  }

  handleInteraction(): void {
    this.showToast.set(true);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.showToast.set(false), 2500);
  }

  formatCurrency(amount: number): string {
    return '$' + Math.abs(amount).toLocaleString('en-US');
  }

  formatCompact(amount: number): string {
    const abs = Math.abs(amount);
    if (abs >= 1_000_000) return '$' + (abs / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (abs >= 1_000) return '$' + (abs / 1_000).toFixed(0) + 'K';
    return '$' + abs;
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }
}
