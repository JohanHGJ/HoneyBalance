import {
  Component,
  ChangeDetectionStrategy,
  Input,
  Output,
  EventEmitter,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { RecordItem } from './templates.mock';

@Component({
  selector: 'app-record-detail-modal',
  standalone: true,
  imports: [CommonModule],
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
    @if (record) {
      <div
        @modalOverlay
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        (click)="close.emit()"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>

        <div
          @modalCard
          class="relative z-10 w-full max-w-lg bg-[#111] border border-white/10 rounded-xl overflow-hidden"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div class="p-6 border-b border-white/5">
            <div class="flex items-center gap-3 mb-2">
              <div
                class="w-10 h-10 rounded-lg flex items-center justify-center"
                [ngClass]="record.type === 'income' ? 'bg-[#22c55e]/10' : 'bg-red-500/10'"
              >
                @if (record.type === 'income') {
                  <svg
                    class="w-5 h-5 text-[#22c55e]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    />
                  </svg>
                }
                @if (record.type === 'expense') {
                  <svg
                    class="w-5 h-5 text-red-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6"
                    />
                  </svg>
                }
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-white font-semibold text-sm truncate">{{ record.name }}</h3>
                <p class="text-gray-500 text-xs">{{ record.subtitle }}</p>
              </div>
              <span
                class="text-sm font-semibold whitespace-nowrap"
                [ngClass]="record.type === 'income' ? 'text-[#22c55e]' : 'text-red-500'"
              >
                {{ record.amount }}
              </span>
            </div>
          </div>

          <!-- Details grid -->
          <div class="p-6">
            <div class="grid grid-cols-2 gap-4">
              @for (entry of detailEntries; track entry[0]) {
                <div>
                  <p class="text-gray-500 text-xs mb-0.5">{{ entry[0] }}</p>
                  <p class="text-white text-sm font-medium">{{ entry[1] }}</p>
                </div>
              }
            </div>
          </div>

          <!-- Footer -->
          <div class="px-6 pb-6">
            <button
              (click)="close.emit()"
              class="w-full px-4 py-2.5 bg-[#1a1a1a] border border-white/10 rounded-lg text-gray-400 text-sm hover:border-white/30 transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class RecordDetailModalComponent {
  @Input() record: RecordItem | null = null;
  @Output() close = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.record) this.close.emit();
  }

  get detailEntries(): [string, string][] {
    return this.record ? (Object.entries(this.record.details) as [string, string][]) : [];
  }
}
