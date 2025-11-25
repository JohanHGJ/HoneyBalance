import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TemplatesService } from '../../../../core/services/templates.service';
import {
  TEMPLATE_CATEGORIES,
  Template,
  TemplateCategory,
} from '../../../../core/models/template.models';
import { trigger, state, style, transition, animate } from '@angular/animations';

@Component({
  selector: 'app-edit-template-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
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
      [@fadeScale]="closing ? 'out' : 'in'"
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl max-h-[90vh] overflow-y-auto"
    >
      <!-- Close button -->
      <button
        type="button"
        (click)="close()"
        aria-label="Cerrar"
        class="absolute top-4 right-4 w-8 h-8 rounded-lg text-[#F9F9F9]/70 hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center text-xl"
      >
        ×
      </button>

      <!-- Decorative glow effects -->
      <div
        class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <div class="relative">
        <h2
          class="text-3xl font-bold mb-2 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
        >
          Editar Plantilla
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">
          Actualiza la información de tu plantilla
        </p>

        <form [formGroup]="templateForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <!-- Nombre -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nombre</label>
            <input
              type="text"
              formControlName="nombre"
              placeholder="Ej: Salario mensual, Arriendo, Supermercado..."
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
            />
            @if (nombre?.invalid && (nombre?.dirty || nombre?.touched)) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              El nombre es requerido
            </p>
            }
          </div>

          <!-- Categoría -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Categoría</label>
            <select
              formControlName="categoria"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
            >
              @for (cat of categories; track cat.value) {
              <option [value]="cat.value">{{ cat.label }}</option>
              }
            </select>
            @if (categoria?.invalid && (categoria?.dirty || categoria?.touched)) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Selecciona una categoría
            </p>
            }
          </div>

          <!-- Monto -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Monto (COP)</label>
            <div class="relative">
              <span
                class="absolute left-4 top-1/2 -translate-y-1/2 text-[#FFD8A9]/60 font-semibold"
              >
                $
              </span>
              <input
                type="number"
                formControlName="monto"
                placeholder="0"
                min="0"
                step="1000"
                class="w-full px-4 py-3 pl-8 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
              />
            </div>
            @if (monto?.invalid && (monto?.dirty || monto?.touched)) {
            <p class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1">
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Ingresa un monto válido
            </p>
            }
          </div>

          <!-- Descripción (opcional) -->
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">
              Descripción (opcional)
            </label>
            <textarea
              formControlName="descripcion"
              rows="3"
              placeholder="Agrega notas o detalles adicionales..."
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm resize-none"
            ></textarea>
          </div>

          <!-- Estado activo/inactivo -->
          <div>
            <label class="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                formControlName="activo"
                class="w-5 h-5 rounded border-[#FFD8A9]/30 text-[#FFD8A9] focus:ring-2 focus:ring-[#FFD8A9]/20 bg-[#0F0F0F]/50"
              />
              <span class="text-sm font-medium text-[#FFD8A9]/90">Plantilla activa</span>
            </label>
          </div>

          <!-- Botones -->
          <div class="flex gap-3 pt-4">
            <button
              type="button"
              (click)="close()"
              class="flex-1 px-6 py-3 rounded-xl border border-[#FFD8A9]/30 text-[#F9F9F9] hover:bg-[#FFD8A9]/10 transition-all font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="isSubmitting || templateForm.invalid"
              class="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ isSubmitting ? 'Guardando...' : 'Guardar Cambios' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      select option {
        background-color: #0f0f0f;
        color: #f9f9f9;
      }
    `,
  ],
})
export class EditTemplateModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<EditTemplateModalComponent>);
  private templatesService = inject(TemplatesService);

  closing = false;
  isSubmitting = false;
  categories = TEMPLATE_CATEGORIES;

  templateForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    categoria: ['', Validators.required],
    monto: [0, [Validators.required, Validators.min(1)]],
    descripcion: [''],
    activo: [true],
  });

  constructor(@Inject(MAT_DIALOG_DATA) public template: Template) {
    // Cargar datos de la plantilla a editar
    this.templateForm.patchValue({
      nombre: template.nombre,
      categoria: template.categoria,
      monto: template.monto,
      descripcion: template.descripcion || '',
      activo: template.activo,
    });
  }

  get nombre() {
    return this.templateForm.get('nombre');
  }
  get categoria() {
    return this.templateForm.get('categoria');
  }
  get monto() {
    return this.templateForm.get('monto');
  }

  onSubmit(): void {
    if (this.templateForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;
    const formValue = this.templateForm.value;

    this.templatesService
      .updateTemplate(this.template.templateId, {
        nombre: formValue.nombre!,
        categoria: formValue.categoria as TemplateCategory,
        monto: Number(formValue.monto!),
        descripcion: formValue.descripcion || undefined,
        activo: formValue.activo!,
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.dialogRef.close(true);
        },
        error: () => {
          this.isSubmitting = false;
        },
      });
  }

  close(): void {
    this.closing = true;
    setTimeout(() => {
      this.dialogRef.close(false);
    }, 300);
  }
}
