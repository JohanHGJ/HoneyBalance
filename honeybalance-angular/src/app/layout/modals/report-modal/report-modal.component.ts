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
  template: `
    <div
      [@fadeScale]="'in'"
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl"
    >
      <button
        type="button"
        (click)="close()"
        aria-label="Cerrar"
        class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
      >
        x
      </button>

      <div
        class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <div class="relative">
        <h2
          class="text-3xl font-bold mb-2 leading-normal pb-1 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
        >
          Reportes y bugs
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">Ayúdanos a mejorar HoneyBalance</p>

        <form [formGroup]="reportForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nombre</label>
            <input
              type="text"
              formControlName="name"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
              placeholder="Tu nombre"
            />
            <p
              *ngIf="name?.invalid && (name?.dirty || name?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              El nombre es obligatorio
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Tipo de reporte</label>
            <mat-select
              formControlName="type"
              placeholder="Selecciona una opción"
              [panelClass]="'hb-select-panel'"
              class="hb-select-trigger w-full"
              disableRipple
            >
              <mat-option value="bug">Bug</mat-option>
              <mat-option value="sugerencia">Sugerencia</mat-option>
              <mat-option value="otro">Otro</mat-option>
            </mat-select>
            <p
              *ngIf="type?.invalid && (type?.dirty || type?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              El tipo es obligatorio
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Descripción</label>
            <textarea
              cdkAutosizeMinRows="4"
              cdkAutosizeMaxRows="12"
              formControlName="description"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm resize-none"
              placeholder="Describe el problema o la sugerencia (mín. 10 caracteres)"
            ></textarea>
            <div class="flex justify-between">
              <p
                *ngIf="description?.invalid && (description?.dirty || description?.touched)"
                class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
              >
                <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
                La descripción es obligatoria (10-1000 caracteres)
              </p>
              <span class="text-[#F9F9F9]/40 text-xs mt-1.5 ml-auto" aria-live="polite">
                {{ description?.value?.length || 0 }}/1000
              </span>
            </div>
          </div>

          <button
            type="submit"
            [disabled]="reportForm.invalid || loading"
            class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2 mt-6"
          >
            <span *ngIf="!loading">Enviar reporte</span>
            <span *ngIf="loading" class="inline-flex items-center gap-2">
              <span
                class="inline-block w-4 h-4 border-2 border-[#0F0F0F]/30 border-top-[#0F0F0F] rounded-full animate-spin"
              ></span>
              Enviando...
            </span>
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ReportModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ReportModalComponent>);
  private toastService = inject(ToastService);
  private mensajesService = inject(MensajesContactoService);
  private readonly cdr = inject(ChangeDetectorRef);

  reportForm = this.fb.group({
    name: ['', Validators.required],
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
