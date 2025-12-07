import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Meta } from '../../models/meta.model';

@Component({
  selector: 'app-manage-money-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-money-modal.component.html',
  styleUrl: './manage-money-modal.component.scss',
})
export class ManageMoneyModalComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input({ required: true }) meta!: Meta;
  @Output() closed = new EventEmitter<void>();
  @Output() moneyAdded = new EventEmitter<number>();
  @Output() moneyWithdrawn = new EventEmitter<number>();
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLElement>;

  modo: 'agregar' | 'retirar' = 'agregar';
  monto: number | null = null;

  quickAmounts = [100, 500, 1000, 1500];

  private previousFocusElement: HTMLElement | null = null;

  ngOnInit(): void {
    this.previousFocusElement = document.activeElement as HTMLElement;
    // Ajustar montos rápidos según el objetivo
    this.updateQuickAmounts();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.modalRef?.nativeElement?.focus();
    }, 0);
  }

  ngOnDestroy(): void {
    this.previousFocusElement?.focus();
  }

  private updateQuickAmounts(): void {
    const objetivo = this.meta.montoObjetivo;
    // Crear montos rápidos basados en el objetivo
    this.quickAmounts = [
      Math.round(objetivo * 0.05),
      Math.round(objetivo * 0.1),
      Math.round(objetivo * 0.25),
      Math.round(objetivo * 0.5),
    ].filter((v) => v > 0);
  }

  get montoRestante(): number {
    return Math.max(this.meta.montoObjetivo - this.meta.montoActual, 0);
  }

  get progreso(): number {
    if (this.meta.montoObjetivo === 0) return 0;
    return Math.min((this.meta.montoActual / this.meta.montoObjetivo) * 100, 100);
  }

  get maxMonto(): number {
    return this.modo === 'agregar' ? this.montoRestante : this.meta.montoActual;
  }

  setModo(modo: 'agregar' | 'retirar'): void {
    this.modo = modo;
    this.monto = null;
  }

  setMonto(value: number): void {
    this.monto = Math.min(value, this.maxMonto);
  }

  isValid(): boolean {
    return this.monto !== null && this.monto > 0 && this.monto <= this.maxMonto;
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.onCancel();
    }
  }

  onCancel(): void {
    this.closed.emit();
  }

  onSubmit(): void {
    if (!this.isValid()) return;

    if (this.modo === 'agregar') {
      this.moneyAdded.emit(this.monto!);
    } else {
      this.moneyWithdrawn.emit(this.monto!);
    }
    this.closed.emit();
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  formatQuickAmount(amount: number): string {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
    }
    return `$${amount}`;
  }
}
