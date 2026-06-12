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
import { MatSelectModule } from '@angular/material/select';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Meta, MetaCategoria, CATEGORIAS_META } from '../../models/meta.model';
import { NumbersOnlyDirective } from '../../../../shared/directives/numbers-only.directive';

interface EditFormData {
  nombre: string;
  categoria: MetaCategoria;
  montoActual: number;
  montoObjetivo: number;
  fechaObjetivo: string;
}

@Component({
  selector: 'app-edit-meta-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, NumbersOnlyDirective, MatSelectModule],
  templateUrl: './edit-meta-modal.component.html',
  styleUrl: './edit-meta-modal.component.scss',
  animations: [
    trigger('modalAnim', [
      state('in', style({ opacity: 1, transform: 'scale(1) translateY(0)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.94) translateY(8px)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92) translateY(20px)' }),
        animate('280ms cubic-bezier(0.34, 1.3, 0.64, 1)'),
      ]),
      transition('in => out', [
        animate('200ms ease-in'),
      ]),
    ]),
  ],
})
export class EditMetaModalComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input({ required: true }) meta!: Meta;
  @Output() closed = new EventEmitter<void>();
  @Output() updated = new EventEmitter<Partial<Meta>>();
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLElement>;

  closing = false;
  categorias = CATEGORIAS_META;
  formData: EditFormData = {
    nombre: '',
    categoria: 'ahorro',
    montoActual: 0,
    montoObjetivo: 0,
    fechaObjetivo: '',
  };
  minDate: string = '';

  private previousFocusElement: HTMLElement | null = null;
  private originalData: EditFormData | null = null;

  ngOnInit(): void {
    this.previousFocusElement = document.activeElement as HTMLElement;
    this.initializeForm();
    this.setMinDate();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.modalRef?.nativeElement?.focus();
    }, 0);
  }

  ngOnDestroy(): void {
    this.previousFocusElement?.focus();
  }

  private initializeForm(): void {
    this.formData = {
      nombre: this.meta.nombre,
      categoria: this.meta.categoria,
      montoActual: this.meta.montoActual,
      montoObjetivo: this.meta.montoObjetivo,
      fechaObjetivo: this.meta.fechaObjetivo || '',
    };
    // Guardar copia original para detectar cambios
    this.originalData = { ...this.formData };
  }

  private setMinDate(): void {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  }

  getSelectedCategoryIcon(): string {
    const iconMap: Record<string, string> = {
      'piggy-bank':
        'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
      home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      plane: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
      'graduation-cap':
        'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222',
      car: 'M8 17h8M8 17v-4m8 4v-4m-8 0h8m-8 0l-2-4h12l-2 4M4 17h2m12 0h2',
      shield:
        'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
      laptop:
        'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
      target: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    };
    const selected = this.categorias.find((c) => c.id === this.formData.categoria);
    return iconMap[selected?.icono || ''] || iconMap['target'];
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('es-CO').format(value);
  }

  hasChanges(): boolean {
    if (!this.originalData) return false;
    return (
      this.formData.nombre !== this.originalData.nombre ||
      this.formData.categoria !== this.originalData.categoria ||
      this.formData.montoObjetivo !== this.originalData.montoObjetivo ||
      this.formData.fechaObjetivo !== this.originalData.fechaObjetivo
    );
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.onCancel();
    }
  }

  onCancel(): void {
    this.closeModal();
  }

  onSubmit(): void {
    if (!this.hasChanges()) return;

    const categoria = this.categorias.find((c) => c.id === this.formData.categoria);

    const updatedData: Partial<Meta> = {
      nombre: this.formData.nombre.trim(),
      categoria: this.formData.categoria,
      montoObjetivo: this.formData.montoObjetivo,
      fechaObjetivo: this.formData.fechaObjetivo,
      icono: categoria?.icono || 'target',
      color: categoria?.color || '#FFD8A9',
    };

    this.updated.emit(updatedData);
    this.closeModal();
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 200);
  }

  incrementMontoObjetivo(inputElement: HTMLInputElement): void {
    const step = parseFloat(inputElement.step) || 1000;
    this.formData.montoObjetivo = (this.formData.montoObjetivo || 0) + step;
  }

  decrementMontoObjetivo(inputElement: HTMLInputElement): void {
    const step = parseFloat(inputElement.step) || 1000;
    const min = this.formData.montoActual || 0;
    const newValue = (this.formData.montoObjetivo || 0) - step;
    this.formData.montoObjetivo = newValue < min ? min : newValue;
  }
}
