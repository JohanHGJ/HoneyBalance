import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { RegistroGuardado } from '../../models/registro-guardado.model';

/**
 * Modal de confirmacion para eliminar un registro del historial.
 * Sigue el patron visual de DeleteMetaModalComponent (metas feature).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-confirm-delete-registro-modal',
  standalone: true,
  imports: [DatePipe],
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
  templateUrl: './confirm-delete-registro-modal.component.html',
  styleUrl: './confirm-delete-registro-modal.component.scss',
})
export class ConfirmDeleteRegistroModalComponent {
  registro = input.required<RegistroGuardado>();
  confirmed = output<void>();
  closed = output<void>();

  closing = false;

  onConfirm(): void {
    this.confirmed.emit();
    this.closeModal();
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 200);
  }
}
