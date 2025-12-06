/*
import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TemplatesService } from '../../../../core/services/templates.service';
import { Template } from '../../../../core/models/template.models';
import { trigger, state, style, transition, animate } from '@angular/animations';

@Component({
  selector: 'app-delete-template-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule],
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
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#EF4444]/30 shadow-2xl"
    >
      <!-- Close (X) button - mismo estilo que Login/Register -->
      <button
        type="button"
        (click)="close()"
        aria-label="Cerrar"
        class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#EF4444] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
      >
        x
      </button>

      <!-- Decorative glow effects -->
      <div
        class="absolute -top-20 -right-20 w-40 h-40 bg-[#EF4444]/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#DC2626]/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <div class="relative">
        <!-- Icon Warning -->
        <div class="flex justify-center mb-4">
          <div
            class="w-16 h-16 rounded-full bg-[#EF4444]/20 flex items-center justify-center"
          >
            <svg
              class="w-8 h-8 text-[#EF4444]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              ></path>
            </svg>
          </div>
        </div>

        <h2
          class="text-2xl font-bold mb-2 text-center bg-gradient-to-r from-[#EF4444] to-[#DC2626] bg-clip-text text-transparent"
        >
          ¿Eliminar Plantilla?
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm text-center">
          Esta acción no se puede deshacer
        </p>

        <!-- Template Info -->
        <div
          class="bg-[#0F0F0F]/50 border border-[#FFD8A9]/20 rounded-xl p-4 mb-6"
        >
          <div class="space-y-2">
            <div class="flex justify-between items-start">
              <span class="text-[#F9F9F9]/60 text-sm">Nombre:</span>
              <span class="text-[#F9F9F9] font-semibold text-right">{{ template.nombre }}</span>
            </div>
            <div class="flex justify-between items-start">
              <span class="text-[#F9F9F9]/60 text-sm">Categoría:</span>
              <span class="text-[#FFD8A9] text-sm">{{ template.categoria }}</span>
            </div>
            <div class="flex justify-between items-start">
              <span class="text-[#F9F9F9]/60 text-sm">Monto:</span>
              <span class="text-[#F9F9F9] font-semibold">{{ formatCurrency(template.monto) }}</span>
            </div>
          </div>
        </div>

        <!-- Botones -->
        <div class="flex gap-3">
          <button
            type="button"
            (click)="close()"
            class="flex-1 px-6 py-3 rounded-xl border border-[#FFD8A9]/30 text-[#F9F9F9] hover:bg-[#FFD8A9]/10 transition-all font-medium"
          >
            Cancelar
          </button>
          <button
            type="button"
            (click)="onDelete()"
            [disabled]="isDeleting"
            class="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white font-semibold hover:shadow-lg hover:shadow-[#EF4444]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isDeleting ? 'Eliminando...' : 'Eliminar' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DeleteTemplateModalComponent {
  private dialogRef = inject(MatDialogRef<DeleteTemplateModalComponent>);
  private templatesService = inject(TemplatesService);

  closing = false;
  isDeleting = false;

  constructor(@Inject(MAT_DIALOG_DATA) public template: Template) {}

  onDelete(): void {
    if (this.isDeleting) return;

    this.isDeleting = true;

    this.templatesService.deleteTemplate(this.template.templateId).subscribe({
      next: () => {
        this.isDeleting = false;
        this.dialogRef.close(true);
      },
      error: () => {
        this.isDeleting = false;
      },
    });
  }

  close(): void {
    this.closing = true;
    setTimeout(() => {
      this.dialogRef.close(false);
    }, 300);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}
*/
