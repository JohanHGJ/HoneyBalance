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
  imports: [CommonModule, FormsModule, NumbersOnlyDirective],
  templateUrl: './edit-meta-modal.component.html',
  styleUrl: './edit-meta-modal.component.scss',
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out')
      ]),
      transition('in => out', [
        animate('400ms ease-in-out', style({ opacity: 0, transform: 'scale(0.92)' }))
      ])
    ])
  ],
  styles: [
    `
      select option {
        background-color: #0f0f0f;
        color: #f9f9f9;
      }
    `,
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
    const iconToEmoji: Record<string, string> = {
      'piggy-bank': '🐷',
      home: '🏠',
      plane: '✈️',
      'graduation-cap': '🎓',
      car: '🚗',
      shield: '🛡️',
      laptop: '💻',
      target: '🎯',
    };
    const selected = this.categorias.find((c) => c.id === this.formData.categoria);
    return iconToEmoji[selected?.icono || ''] || '💰';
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
      icono: categoria?.icono || '💰',
      color: categoria?.color || '#FFD8A9',
    };

    this.updated.emit(updatedData);
    this.closeModal();
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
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
