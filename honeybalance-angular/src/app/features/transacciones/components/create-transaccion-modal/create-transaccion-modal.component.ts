/**
 * @fileoverview Modal para crear/editar transacción
 * @description Formulario modal con validaciones para registrar o editar ingresos y gastos
 * Sigue el patrón visual de los modales de login/registro existentes
 */

import {
  Component,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewInit,
  inject,
  Input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { TransaccionesService } from '../../services/transacciones.service';
import {
  Transaccion,
  TipoTransaccion,
  CATEGORIAS_TRANSACCION,
  CategoriaInfo,
} from '../../models/transaccion.model';

@Component({
  selector: 'app-create-transaccion-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-transaccion-modal.component.html',
  styleUrl: './create-transaccion-modal.component.scss',
  animations: [
    // Animación de entrada/salida del modal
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
export class CreateTransaccionModalComponent implements OnInit, AfterViewInit, OnDestroy {
  /** Transacción a editar (null para crear nueva) */
  @Input() transaccion: Transaccion | null = null;
  /** Evento emitido cuando se cierra el modal */
  @Output() closed = new EventEmitter<void>();
  /** Evento emitido cuando se crea/actualiza una transacción exitosamente */
  @Output() created = new EventEmitter<Transaccion>();
  /** Referencia al contenedor del modal para manejo de focus */
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLElement>;

  private fb = inject(FormBuilder);
  private transaccionesService = inject(TransaccionesService);

  /** Formulario reactivo con validaciones */
  form!: FormGroup;

  /** Tipo de transacción seleccionado (afecta las categorías disponibles) */
  tipoSeleccionado: TipoTransaccion = 'gasto';

  /** Categorías disponibles según el tipo seleccionado */
  categorias: CategoriaInfo[] = CATEGORIAS_TRANSACCION.gasto;

  /** Fecha máxima permitida (hoy) */
  maxDate: string = '';

  /** Indica si estamos en modo edición */
  get isEditMode(): boolean {
    return this.transaccion !== null;
  }

  /** Elemento que tenía el foco antes de abrir el modal */
  private previousFocusElement: HTMLElement | null = null;

  ngOnInit(): void {
    this.initForm();
    this.setMaxDate();
    // Guardar referencia del elemento con foco actual
    this.previousFocusElement = document.activeElement as HTMLElement;

    // Si estamos editando, llenar el formulario con los datos existentes
    if (this.transaccion) {
      this.populateFormForEdit();
    }
  }

  ngAfterViewInit(): void {
    // Focus trap - enfocar el modal al abrirse
    setTimeout(() => {
      this.modalRef?.nativeElement?.focus();
    }, 0);
  }

  ngOnDestroy(): void {
    // Restaurar foco al elemento anterior
    this.previousFocusElement?.focus();
  }

  /**
   * Inicializa el formulario con validaciones
   */
  private initForm(): void {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      monto: [null, [Validators.required, Validators.min(0.01)]],
      tipo: ['gasto', [Validators.required]],
      fecha: ['', [Validators.required]],
      categoria: [''],
    });

    // Escuchar cambios en el tipo para actualizar categorías
    this.form.get('tipo')?.valueChanges.subscribe((tipo: TipoTransaccion) => {
      this.onTipoChange(tipo);
    });

    // Establecer fecha por defecto (hoy) solo si no estamos editando
    if (!this.transaccion) {
      const today = new Date().toISOString().split('T')[0];
      this.form.patchValue({ fecha: today });
    }
  }

  /**
   * Llena el formulario con los datos de la transacción a editar
   */
  private populateFormForEdit(): void {
    if (!this.transaccion) return;

    // Primero actualizar las categorías según el tipo
    this.tipoSeleccionado = this.transaccion.tipo;
    this.categorias =
      this.transaccion.tipo === 'ingreso'
        ? CATEGORIAS_TRANSACCION.ingreso
        : CATEGORIAS_TRANSACCION.gasto;

    // Llenar el formulario
    this.form.patchValue({
      nombre: this.transaccion.nombre,
      monto: this.transaccion.monto,
      tipo: this.transaccion.tipo,
      fecha: this.transaccion.fecha,
      categoria: this.transaccion.categoria || '',
    });
  }

  /**
   * Establece la fecha máxima como hoy
   */
  private setMaxDate(): void {
    const today = new Date();
    this.maxDate = today.toISOString().split('T')[0];
  }

  /**
   * Maneja el cambio de tipo de transacción
   * @param tipo - Nuevo tipo seleccionado
   */
  onTipoChange(tipo: TipoTransaccion): void {
    this.tipoSeleccionado = tipo;
    // Actualizar categorías según el tipo
    this.categorias =
      tipo === 'ingreso' ? CATEGORIAS_TRANSACCION.ingreso : CATEGORIAS_TRANSACCION.gasto;
    // Resetear categoría seleccionada solo si no coincide con las nuevas categorías
    const currentCategoria = this.form.get('categoria')?.value;
    const categoriaExists = this.categorias.some((c) => c.id === currentCategoria);
    if (!categoriaExists) {
      this.form.patchValue({ categoria: '' });
    }
  }

  /**
   * Verifica si un campo tiene errores y ha sido tocado
   * @param fieldName - Nombre del campo a verificar
   */
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Maneja click en el overlay para cerrar
   */
  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.onCancel();
    }
  }

  /**
   * Cancela y cierra el modal
   */
  onCancel(): void {
    this.closed.emit();
  }

  /**
   * Envía el formulario y crea/actualiza la transacción
   */
  onSubmit(): void {
    // Validar formulario
    if (this.form.invalid) {
      // Marcar todos los campos como tocados para mostrar errores
      Object.keys(this.form.controls).forEach((key) => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.form.value;

    if (this.isEditMode && this.transaccion) {
      // Modo edición: actualizar transacción existente
      const transaccionActualizada = this.transaccionesService.updateTransaccion(
        this.transaccion.id,
        {
          nombre: formValue.nombre.trim(),
          monto: formValue.monto,
          tipo: formValue.tipo,
          fecha: formValue.fecha,
          categoria: formValue.categoria || undefined,
        }
      );

      if (transaccionActualizada) {
        this.created.emit(transaccionActualizada);
      }
    } else {
      // Modo creación: crear nueva transacción
      const nuevaTransaccion = this.transaccionesService.createTransaccion({
        nombre: formValue.nombre.trim(),
        monto: formValue.monto,
        tipo: formValue.tipo,
        fecha: formValue.fecha,
        categoria: formValue.categoria || undefined,
      });

      this.created.emit(nuevaTransaccion);
    }

    this.closed.emit();
  }
}
