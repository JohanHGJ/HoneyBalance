import {
  Component,
  ElementRef,
  EventEmitter,
  OnInit,
  Output,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { fechaEnRango, MONTO_MAX } from '../../../../shared/validators/fecha.validator';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyInputDirective } from '../../../entornos-personales/directives/currency-input.directive';
import { MetasService } from '../../services/metas.service';
import { Meta, MetaCategoriaInfo, CATEGORIAS_META } from '../../models/meta.model';
import { trigger, state, style, animate, transition } from '@angular/animations';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-create-meta-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyInputDirective],
  templateUrl: './create-meta-modal.component.html',
  styleUrl: './create-meta-modal.component.scss',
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
export class CreateMetaModalComponent implements OnInit, AfterViewInit, OnDestroy {
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<Meta>();
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLElement>;

  private fb = inject(FormBuilder);
  private metasService = inject(MetasService);
  private readonly cdr = inject(ChangeDetectorRef);

  closing = false;
  form!: FormGroup;
  minDate: string = '';

  // Only show the 12 main categories (not legacy ones)
  categorias: MetaCategoriaInfo[] = CATEGORIAS_META.filter(
    (c) =>
      !['vivienda', 'vacaciones', 'vehiculo', 'emergencia', 'tecnologia', 'otro'].includes(c.id),
  );

  readonly colorOptions: string[] = [
    '#FFD8A9',
    '#4ADE80',
    '#8B5CF6',
    '#22D3EE',
    '#F59E0B',
    '#EF4444',
    '#EC4899',
    '#3B82F6',
  ];

  private previousFocusElement: HTMLElement | null = null;

  ngOnInit(): void {
    this.initForm();
    this.setMinDate();
    this.previousFocusElement = document.activeElement as HTMLElement;
    document.dispatchEvent(new CustomEvent('hb:savings-modal-opened'));
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.modalRef?.nativeElement?.focus();
    }, 0);
  }

  ngOnDestroy(): void {
    this.previousFocusElement?.focus();
  }

  private initForm(): void {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      montoObjetivo: [null, [Validators.required, Validators.min(1), Validators.max(MONTO_MAX)]],
      descripcion: [''],
      fechaObjetivo: ['', fechaEnRango],
      color: ['#FFD8A9', Validators.required],
      categoria: ['ahorro', Validators.required],
    });
  }

  private setMinDate(): void {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.onCancel();
    }
  }

  onCancel(): void {
    this.closeModal();
  }

  selectColor(color: string): void {
    this.form.get('color')?.setValue(color);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      Object.keys(this.form.controls).forEach((key) => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.form.value;

    this.metasService
      .createMeta({
        nombre: formValue.nombre,
        categoria: formValue.categoria,
        montoObjetivo: formValue.montoObjetivo,
        descripcion: formValue.descripcion || undefined,
        fechaObjetivo: formValue.fechaObjetivo || undefined,
        color: formValue.color,
      })
      .subscribe((nuevaMeta) => {
        this.created.emit(nuevaMeta);
        this.closeModal();
      });
  }

  closeModal(): void {
    this.closing = true;
    this.cdr.markForCheck();
    setTimeout(() => this.closed.emit(), 200);
  }
}
