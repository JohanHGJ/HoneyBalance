import { Component, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TextFieldModule } from '@angular/cdk/text-field';
import { MatSelectModule } from '@angular/material/select';
import { ToastService } from '../../../core/services/toast.service';
import { MensajesContactoService } from '../../../core/services/mensajes-contacto.service';
import { devLog } from '../../../core/utils/logger.util';
import { finalize } from 'rxjs/operators';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-report-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, TextFieldModule, MatSelectModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [animate('400ms ease-in-out')]),
    ]),
  ],
  templateUrl: './report-modal.component.html',
})
export class ReportModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ReportModalComponent>);
  private toastService = inject(ToastService);
  private mensajesService = inject(MensajesContactoService);
  private readonly cdr = inject(ChangeDetectorRef);

  reportForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    type: [null as string | null, Validators.required],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
  });

  loading = false;

  get name() {
    return this.reportForm.get('name');
  }
  get type() {
    return this.reportForm.get('type');
  }
  get description() {
    return this.reportForm.get('description');
  }

  onSubmit() {
    // Validar campos obligatorios
    if (this.reportForm.invalid) {
      if (this.name?.invalid) {
        this.toastService.error('Por favor ingresa tu nombre');
      } else if (this.type?.invalid) {
        this.toastService.error('Por favor selecciona el tipo de reporte');
      } else if (this.description?.invalid) {
        if (this.description.errors?.['minlength']) {
          this.toastService.error('La descripción debe tener al menos 10 caracteres');
        } else {
          this.toastService.error('Por favor describe el problema o sugerencia');
        }
      } else {
        this.toastService.error('Por favor completa todos los campos correctamente');
      }
      this.reportForm.markAllAsTouched();
      return;
    }

    this.loading = true;

    const formValue = this.reportForm.value;

    const payload = {
      nombre: formValue.name ?? '',
      email: 'reporte@honeybalance.app',
      mensaje: `[${(formValue.type ?? 'otro').toUpperCase()}] ${formValue.description ?? ''}`,
    };

    devLog('Enviando reporte a la API:', payload);

    this.mensajesService
      .crear(payload)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
          devLog('Finalizó el proceso de envío');
        }),
      )
      .subscribe({
        next: (response) => {
          devLog('Reporte enviado con éxito:', response);
          this.toastService.success('¡Gracias! Tu reporte ha sido enviado correctamente');
          this.reportForm.reset();
          this.dialogRef.close(true);
        },
        error: (err) => {
          console.error('Error al enviar reporte:', err);

          // Extraer mensaje específico del backend
          let errorMessage = 'Error al enviar el reporte';

          if (err.status === 401) {
            errorMessage = 'Debes iniciar sesión para enviar reportes';
          } else if (err.status === 400) {
            errorMessage = err.error?.mensaje || 'Datos del reporte inválidos';
          } else if (err.status === 500) {
            errorMessage = 'Error del servidor. Por favor, intenta más tarde';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }

          this.toastService.error(errorMessage);
          console.error('Detalles del error:', err);
        },
      });
  }

  close() {
    this.dialogRef.close();
  }
}
