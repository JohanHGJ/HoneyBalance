import { Component, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';

/**
 * Modal de consentimiento informado (Ley 1581/2012 - Habeas Data), bloqueante:
 * no se cierra al hacer click en el overlay ni tiene botón de cerrar — el usuario
 * debe aceptar explícitamente para poder guardar datos financieros.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-consentimiento-habeas-data',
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
      transition('in => out', [animate('200ms ease-in')]),
    ]),
  ],
  template: `
    <div class="hd-overlay">
      <div [@modalAnim]="closing ? 'out' : 'in'" class="hd-panel" (click)="$event.stopPropagation()">
        <div class="hd-header">
          <h2 class="hd-title">Tratamiento de datos personales</h2>
        </div>

        <div class="hd-body">
          <div class="hd-icon-wrap">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="28" height="28">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"
              />
            </svg>
          </div>

          <p class="hd-subtitle">
            Para guardar tus registros financieros necesitamos tu consentimiento, de acuerdo con la
            Ley 1581 de 2012 (Habeas Data).
          </p>

          <div class="hd-info-card">
            <p class="hd-text">
              HoneyBalance recopila y procesa los datos financieros que ingresas en los entornos
              personales (ingresos, deudas, metas de ahorro, suscripciones, entre otros) únicamente
              para ofrecerte las funcionalidades de la aplicación.
            </p>
          </div>

          <div class="hd-actions">
            <button type="button" (click)="onRechazar()" class="hd-btn hd-btn--reject">
              No acepto
            </button>
            <button type="button" (click)="onAceptar()" class="hd-btn hd-btn--accept">
              Acepto el tratamiento de mis datos
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .hd-overlay {
      position: fixed;
      inset: 0;
      z-index: 1100;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .hd-panel {
      background: var(--hb-modal-bg, #0a0a0a);
      border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.18));
      border-radius: 20px;
      width: 100%;
      max-width: 460px;
      box-shadow: 0 0 60px rgba(255,216,169,0.06), 0 32px 80px rgba(0,0,0,0.4);
      color: var(--hb-text, #f5f5f5);
    }
    :host-context(html[data-theme='light']) .hd-panel {
      box-shadow: 0 8px 32px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06);
    }
    .hd-header {
      padding: 24px 28px 20px;
      border-bottom: 1px solid var(--hb-border, rgba(255,255,255,0.06));
    }
    .hd-title {
      color: var(--hb-text, #f5f5f5);
      font-size: 18px;
      font-weight: 700;
      margin: 0;
    }
    .hd-body {
      padding: 28px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .hd-icon-wrap {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: var(--hb-primary-subtle, rgba(255,216,169,0.12));
      border: 1px solid var(--hb-input-border, rgba(255,216,169,0.3));
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--hb-primary, #ffd8a9);
    }
    .hd-subtitle {
      color: var(--hb-text-secondary, #a1a1b5);
      font-size: 13px;
      margin: 0;
      text-align: center;
    }
    .hd-info-card {
      width: 100%;
      background: var(--hb-input-bg, rgba(15,15,15,0.5));
      border: 1px solid var(--hb-border, rgba(255,216,169,0.1));
      border-radius: 12px;
      padding: 16px;
    }
    .hd-text {
      color: var(--hb-text-secondary, rgba(249,249,249,0.7));
      font-size: 13px;
      line-height: 1.6;
      margin: 0;
    }
    .hd-actions {
      display: flex;
      gap: 10px;
      width: 100%;
      margin-top: 4px;
    }
    .hd-btn {
      flex: 1;
      padding: 11px 16px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      transition: all 0.15s;
    }
    .hd-btn--reject {
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: var(--hb-text-secondary, #a1a1b5);
      flex: 0 0 auto;
      padding: 11px 20px;
    }
    .hd-btn--reject:hover {
      border-color: rgba(255, 80, 80, 0.4);
      color: #ff6b6b;
      background: rgba(255, 80, 80, 0.06);
    }
    .hd-btn--accept {
      background: var(--hb-primary, #ffd8a9);
      border: 1px solid var(--hb-primary, #ffd8a9);
      color: #0a0a0a;
    }
    .hd-btn--accept:hover {
      opacity: 0.9;
    }
  `],
})
export class ConsentimientoHabeasDataComponent {
  aceptado = output<void>();
  rechazado = output<void>();

  closing = false;

  onAceptar(): void {
    this.aceptado.emit();
  }

  onRechazar(): void {
    this.rechazado.emit();
  }
}
