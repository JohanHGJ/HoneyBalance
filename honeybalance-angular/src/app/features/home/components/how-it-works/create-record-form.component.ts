import {
  Component,
  ChangeDetectionStrategy,
  Input,
  Output,
  EventEmitter,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-create-record-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('modalOverlay', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('200ms ease-out', style({ opacity: 1 })),
      ]),
      transition(':leave', [animate('200ms ease-in', style({ opacity: 0 }))]),
    ]),
    trigger('modalCard', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95) translateY(10px)' }),
        animate('250ms ease-out', style({ opacity: 1, transform: 'scale(1) translateY(0)' })),
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'scale(0.95) translateY(10px)' })),
      ]),
    ]),
  ],
  template: `
    @if (visible) {
      <div
        @modalOverlay
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        (click)="cancel.emit()"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>

        <div
          @modalCard
          class="relative z-10 w-full max-w-md bg-[#111] border border-white/10 rounded-xl p-6"
          (click)="$event.stopPropagation()"
        >
          <h3 class="text-white text-lg font-semibold mb-5">Crear Registro</h3>

          <div class="space-y-4">
            <!-- Name -->
            <div>
              <label class="block text-gray-400 text-xs mb-1.5">Nombre *</label>
              <input
                [(ngModel)]="name"
                class="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#f6c667] transition-colors"
                placeholder="Nombre del registro"
              />
            </div>

            <!-- Subtitle -->
            <div>
              <label class="block text-gray-400 text-xs mb-1.5">Descripción</label>
              <input
                [(ngModel)]="subtitle"
                class="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#f6c667] transition-colors"
                placeholder="Descripción breve"
              />
            </div>

            <!-- Type -->
            <div>
              <label class="block text-gray-400 text-xs mb-1.5">Tipo</label>
              <div class="flex gap-2">
                <button
                  (click)="type = 'income'"
                  class="flex-1 px-3 py-2 bg-[#1a1a1a] border rounded-lg text-sm transition-colors"
                  [ngClass]="
                    type === 'income'
                      ? 'border-[#22c55e] text-[#22c55e]'
                      : 'border-white/10 text-gray-500'
                  "
                >
                  Ingreso
                </button>
                <button
                  (click)="type = 'expense'"
                  class="flex-1 px-3 py-2 bg-[#1a1a1a] border rounded-lg text-sm transition-colors"
                  [ngClass]="
                    type === 'expense'
                      ? 'border-red-500 text-red-500'
                      : 'border-white/10 text-gray-500'
                  "
                >
                  Gasto
                </button>
              </div>
            </div>

            <!-- Amount -->
            <div>
              <label class="block text-gray-400 text-xs mb-1.5">Monto *</label>
              <input
                [(ngModel)]="amount"
                class="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#f6c667] transition-colors"
                placeholder="$0"
              />
            </div>
          </div>

          <div class="flex gap-3 mt-6">
            <button
              (click)="cancel.emit()"
              class="flex-1 px-4 py-2.5 border border-white/10 rounded-lg text-gray-400 text-sm hover:border-white/30 transition-colors"
            >
              Cancelar
            </button>
            <button
              (click)="onSubmit()"
              [disabled]="!canSubmit"
              class="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
              [ngClass]="
                canSubmit
                  ? 'bg-[#f6c667] text-black hover:bg-[#eba94e]'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              "
            >
              Crear
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CreateRecordFormComponent {
  @Input() visible = false;
  @Output() submitRecord = new EventEmitter<{
    name: string;
    type: 'income' | 'expense';
    amount: string;
    subtitle: string;
  }>();
  @Output() cancel = new EventEmitter<void>();

  name = '';
  subtitle = '';
  amount = '';
  type: 'income' | 'expense' = 'income';

  get canSubmit(): boolean {
    return this.name.trim().length > 0 && this.amount.trim().length > 0;
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.visible) this.cancel.emit();
  }

  onSubmit(): void {
    if (!this.canSubmit) return;
    this.submitRecord.emit({
      name: this.name.trim(),
      type: this.type,
      amount: this.amount.trim(),
      subtitle: this.subtitle.trim(),
    });
    this.name = '';
    this.subtitle = '';
    this.amount = '';
    this.type = 'income';
  }
}
