import { Component, input, output, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Meta } from '../../models/meta.model';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-delete-meta-modal',
  standalone: true,
  imports: [CommonModule],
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
  templateUrl: './delete-meta-modal.component.html',
  styleUrl: './delete-meta-modal.component.scss',
})
export class DeleteMetaModalComponent {
  private prefs = inject(UserPreferencesService);

  meta = input.required<Meta>();
  closed = output<void>();
  confirmed = output<void>();

  closing = false;

  getProgreso(): number {
    const progreso = (this.meta().montoActual / this.meta().montoObjetivo) * 100;
    return Math.min(progreso, 100);
  }

  formatCurrency(amount: number): string {
    return this.prefs.formatCurrency(amount);
  }

  closeModal(): void {
    this.closing = true;
    setTimeout(() => this.closed.emit(), 200);
  }
}
