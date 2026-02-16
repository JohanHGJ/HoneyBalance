import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppCurrencyPipe, AppDatePipe } from '../../../pipes';

export interface Transaction {
  id: number;
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
  tipo: 'ingreso' | 'gasto';
}

@Component({
  selector: 'app-transaction-item',
  standalone: true,
  imports: [CommonModule, AppCurrencyPipe, AppDatePipe],
  template: `
    <div class="transaction-item" (click)="transactionClicked.emit()">
      <div
        class="transaction-icon"
        [class.ingreso]="transaction().tipo === 'ingreso'"
        [class.gasto]="transaction().tipo === 'gasto'"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          @if (transaction().tipo === 'ingreso') {
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
            ></path>
          } @else {
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
            ></path>
          }
        </svg>
      </div>

      <div class="transaction-details">
        <h4 class="transaction-description">{{ transaction().descripcion }}</h4>
        <div class="transaction-meta">
          <span class="transaction-category">{{ transaction().categoria }}</span>
          <span class="transaction-date">{{ transaction().fecha | appDate }}</span>
        </div>
      </div>

      <div
        class="transaction-amount"
        [class.ingreso]="transaction().tipo === 'ingreso'"
        [class.gasto]="transaction().tipo === 'gasto'"
      >
        {{ transaction().monto | appCurrency: 'withSign' : transaction().tipo }}
      </div>
    </div>
  `,
  styleUrl: './transaction-item.component.scss',
})
export class TransactionItemComponent {
  transaction = input.required<Transaction>();
  transactionClicked = output<void>();
}
