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

@Component({
  selector: 'app-create-meta-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-meta-modal.component.html',
  styleUrl: './create-meta-modal.component.scss',
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95)' }),
        animate('150ms ease-out'),
      ]),
      transition(':leave', [
        animate('100ms ease-in', style({ opacity: 0, transform: 'scale(0.95)' })),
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
    this.closed.emit();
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
    this.closed.emit();
  }
}
