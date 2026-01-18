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
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MetasService } from '../../services/metas.service';
import { Meta, MetaCategoriaInfo, CATEGORIAS_META } from '../../models/meta.model';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { NumbersOnlyDirective } from '../../../../shared/directives/numbers-only.directive';

@Component({
  selector: 'app-create-meta-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NumbersOnlyDirective],
  templateUrl: './create-meta-modal.component.html',
  styleUrl: './create-meta-modal.component.scss',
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
export class CreateMetaModalComponent implements OnInit, AfterViewInit, OnDestroy {
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<Meta>();
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLElement>;

  private fb = inject(FormBuilder);
  private metasService = inject(MetasService);

  closing = false;
  form!: FormGroup;
  categorias: MetaCategoriaInfo[] = CATEGORIAS_META;
  minDate: string = '';

  private previousFocusElement: HTMLElement | null = null;

  ngOnInit(): void {
    this.initForm();
    this.setMinDate();
    this.previousFocusElement = document.activeElement as HTMLElement;
  }

  ngAfterViewInit(): void {
    // Focus trap - focus the modal
    setTimeout(() => {
      this.modalRef?.nativeElement?.focus();
    }, 0);
  }

  ngOnDestroy(): void {
    // Restore focus to previous element
    this.previousFocusElement?.focus();
  }

  private initForm(): void {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(1)]],
      categoria: ['', [Validators.required]],
      montoObjetivo: [null, [Validators.required, Validators.min(1)]],
      montoInicial: [0, [Validators.min(0)]],
      fechaObjetivo: [''],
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

  onSubmit(): void {
    if (this.form.invalid) {
      // Mark all fields as touched to show errors
      Object.keys(this.form.controls).forEach((key) => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.form.value;

    const nuevaMeta = this.metasService.createMeta({
      nombre: formValue.nombre,
      categoria: formValue.categoria,
      montoObjetivo: formValue.montoObjetivo,
      montoInicial: formValue.montoInicial || 0,
      fechaObjetivo: formValue.fechaObjetivo || undefined,
    });

    this.created.emit(nuevaMeta);
    this.closeModal();
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
  }

  incrementMonto(fieldName: string, inputElement: HTMLInputElement): void {
    const currentValue = this.form.get(fieldName)?.value || 0;
    const step = parseFloat(inputElement.step) || 1000;
    this.form.get(fieldName)?.setValue(currentValue + step);
  }

  decrementMonto(fieldName: string, inputElement: HTMLInputElement): void {
    const currentValue = this.form.get(fieldName)?.value || 0;
    const step = parseFloat(inputElement.step) || 1000;
    const min = parseFloat(inputElement.min) || 0;
    const newValue = currentValue - step;
    this.form.get(fieldName)?.setValue(newValue < min ? min : newValue);
  }
}
