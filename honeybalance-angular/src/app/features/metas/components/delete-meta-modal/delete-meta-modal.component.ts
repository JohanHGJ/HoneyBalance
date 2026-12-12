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
  template: `
    <div class="del-overlay" (click)="closeModal()">
      <div
        [@modalAnim]="closing ? 'out' : 'in'"
        class="del-panel"
        (click)="$event.stopPropagation()"
      >
        <!-- Header -->
        <div class="del-header">
          <h2 class="del-title">Eliminar Meta</h2>
          <button type="button" (click)="closeModal(); $event.stopPropagation()" aria-label="Cerrar" class="del-close">×</button>
        </div>

        <!-- Body -->
        <div class="del-body">
          <!-- Trash icon -->
          <div class="del-icon-wrap">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="28" height="28">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16">
              </path>
            </svg>
          </div>

          <p class="del-subtitle">Esta acción no se puede deshacer</p>

          <!-- Meta Info -->
          <div class="del-info-card">
            <div class="del-info-row">
              <span class="del-info-key">Nombre:</span>
              <span class="del-info-val">{{ meta().nombre }}</span>
            </div>
            <div class="del-info-row">
              <span class="del-info-key">Monto Actual:</span>
              <span class="del-info-val del-info-val--gold">{{ formatCurrency(meta().montoActual) }}</span>
            </div>
            <div class="del-info-row">
              <span class="del-info-key">Monto Objetivo:</span>
              <span class="del-info-val">{{ formatCurrency(meta().montoObjetivo) }}</span>
            </div>
            <div class="del-info-row">
              <span class="del-info-key">Progreso:</span>
              <span class="del-info-val del-info-val--gold">{{ getProgreso() | number: '1.0-0' }}%</span>
            </div>
          </div>

          <!-- Botones -->
          <div class="del-actions">
            <button type="button" (click)="closeModal()" class="del-btn del-btn--cancel">
              Cancelar
            </button>
            <button type="button" (click)="confirmed.emit()" class="del-btn del-btn--danger">
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .del-overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .del-panel {
      background: var(--hb-modal-bg, #0a0a0a);
      border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.18));
      border-radius: 20px;
      width: 100%;
      max-width: 440px;
      box-shadow: 0 0 60px rgba(255,216,169,0.06), 0 32px 80px rgba(0,0,0,0.4);
      color: var(--hb-text, #f5f5f5);
    }
    :host-context(html[data-theme='light']) .del-panel {
      box-shadow: 0 8px 32px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06);
    }
    .del-header {
      padding: 24px 28px 20px;
      border-bottom: 1px solid var(--hb-border, rgba(255,255,255,0.06));
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .del-title {
      color: var(--hb-text, #f5f5f5);
      font-size: 18px;
      font-weight: 700;
      margin: 0;
    }
    .del-close {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: var(--hb-card-bg, rgba(255,255,255,0.05));
      border: none;
      cursor: pointer;
      color: var(--hb-text-secondary, #a1a1b5);
      font-size: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      transition: color 0.15s, background 0.15s;
    }
    .del-close:hover {
      color: var(--hb-text, #f5f5f5);
      background: var(--hb-border, rgba(255,255,255,0.1));
    }
    .del-body {
      padding: 28px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .del-icon-wrap {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: var(--hb-danger-dim, rgba(244,63,94,0.12));
      border: 1px solid var(--hb-danger-border, rgba(244,63,94,0.3));
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--hb-danger, #f43f5e);
    }
    .del-subtitle {
      color: var(--hb-text-secondary, #a1a1b5);
      font-size: 13px;
      margin: 0;
    }
    .del-info-card {
      width: 100%;
      background: var(--hb-input-bg, rgba(15,15,15,0.5));
      border: 1px solid var(--hb-border, rgba(255,216,169,0.1));
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .del-info-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .del-info-key {
      color: var(--hb-text-secondary, rgba(249,249,249,0.6));
      font-size: 13px;
    }
    .del-info-val {
      color: var(--hb-text, #f5f5f5);
      font-size: 13px;
      font-weight: 600;
      text-align: right;
    }
    .del-info-val--gold {
      color: var(--hb-primary, #ffd8a9);
    }
    .del-actions {
      display: flex;
      gap: 10px;
      width: 100%;
      margin-top: 4px;
    }
    .del-btn {
      flex: 1;
      padding: 11px 16px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      transition: all 0.15s;
    }
    .del-btn--cancel {
      background: transparent;
      border: 1px solid var(--hb-input-border, rgba(255,216,169,0.3));
      color: var(--hb-text, #f5f5f5);
    }
    .del-btn--cancel:hover {
      background: var(--hb-card-bg, rgba(255,255,255,0.04));
      border-color: rgba(255,216,169,0.5);
    }
    .del-btn--danger {
      background: var(--hb-danger-dim, rgba(244,63,94,0.12));
      border: 1px solid var(--hb-danger-border, rgba(244,63,94,0.3));
      color: var(--hb-danger, #f43f5e);
    }
    .del-btn--danger:hover {
      background: var(--hb-danger-dim-hover, rgba(244,63,94,0.22));
    }
  `],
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
