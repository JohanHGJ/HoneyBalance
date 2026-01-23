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
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [
        animate('400ms ease-in-out', style({ opacity: 0, transform: 'scale(0.92)' })),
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

    this.metasService
      .createMeta({
        nombre: formValue.nombre,
        categoria: formValue.categoria,
        montoObjetivo: formValue.montoObjetivo,
        montoInicial: formValue.montoInicial || 0,
        fechaObjetivo: formValue.fechaObjetivo || undefined,
      })
      .subscribe((nuevaMeta) => {
        this.created.emit(nuevaMeta);
        this.closeModal();
      });
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 400);
  }

  selectCategoria(categoriaId: string): void {
    this.form.get('categoria')?.setValue(categoriaId);
    this.form.get('categoria')?.markAsTouched();
  }

  isCategoriaSelected(categoriaId: string): boolean {
    return this.form.get('categoria')?.value === categoriaId;
  }

  getCategoriaIcon(icono: string): string {
    // Mapea los nombres de iconos a SVG paths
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
    return iconMap[icono] || iconMap['target'];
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
