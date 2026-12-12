import { Component, computed, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { ModuloDef } from '../../models/modulo-def.model';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';

export type SeleccionEntornoResultado = 'predeterminada' | 'personalizada' | 'crear-editar';

/**
 * Modal que se muestra al hacer click en una tarjeta de entorno: ofrece entrar con la
 * plantilla predeterminada o con la plantilla personalizada del usuario (si existe),
 * o crear/editar esa plantilla a través del wizard del módulo.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-entorno-selector-modal',
  standalone: true,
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
    <div class="esm-overlay" (click)="cerrar()">
      <div [@modalAnim]="closing ? 'out' : 'in'" class="esm-panel" (click)="$event.stopPropagation()">
        <div class="esm-header">
          <h2 class="esm-title">{{ modulo().nombre }}</h2>
          <button type="button" (click)="cerrar()" aria-label="Cerrar" class="esm-close">×</button>
        </div>

        <div class="esm-body">
          <p class="esm-subtitle">¿Con qué configuración quieres entrar?</p>

          <button type="button" class="esm-option" (click)="elegir('predeterminada')">
            <span class="esm-option-title">Plantilla predeterminada</span>
            <span class="esm-option-desc">El comportamiento estándar del módulo, sin cambios.</span>
          </button>

          @if (tienePersonalizada()) {
            <button type="button" class="esm-option esm-option--personalizada" (click)="elegir('personalizada')">
              <span class="esm-option-title">Mi plantilla personalizada</span>
              <span class="esm-option-desc">Tu configuración guardada para este módulo.</span>
            </button>
            <button type="button" class="esm-link" (click)="elegir('crear-editar')">
              Editar mi plantilla personalizada
            </button>
          } @else {
            <button type="button" class="esm-option esm-option--crear" (click)="elegir('crear-editar')">
              <span class="esm-option-title">Crear mi plantilla</span>
              <span class="esm-option-desc">Configura este módulo una vez según tu situación.</span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .esm-overlay {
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
    .esm-panel {
      background: var(--hb-modal-bg, #0a0a0a);
      border: 1px solid var(--hb-input-border, rgba(255, 216, 169, 0.18));
      border-radius: 20px;
      width: 100%;
      max-width: 440px;
      box-shadow: 0 0 60px rgba(255,216,169,0.06), 0 32px 80px rgba(0,0,0,0.4);
      color: var(--hb-text, #f5f5f5);
    }
    :host-context(html[data-theme='light']) .esm-panel {
      box-shadow: 0 8px 32px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06);
    }
    .esm-header {
      padding: 24px 28px 20px;
      border-bottom: 1px solid var(--hb-border, rgba(255,255,255,0.06));
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .esm-title {
      color: var(--hb-text, #f5f5f5);
      font-size: 18px;
      font-weight: 700;
      margin: 0;
    }
    .esm-close {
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
    .esm-close:hover {
      color: var(--hb-text, #f5f5f5);
      background: var(--hb-border, rgba(255,255,255,0.1));
    }
    .esm-body {
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .esm-subtitle {
      color: var(--hb-text-secondary, #a1a1b5);
      font-size: 13px;
      margin: 0 0 4px;
    }
    .esm-option {
      display: flex;
      flex-direction: column;
      gap: 4px;
      text-align: left;
      width: 100%;
      padding: 16px;
      border-radius: 12px;
      background: var(--hb-input-bg, rgba(15,15,15,0.5));
      border: 1px solid var(--hb-border, rgba(255,216,169,0.1));
      color: var(--hb-text, #f5f5f5);
      cursor: pointer;
      font-family: inherit;
      transition: all 0.15s;
    }
    .esm-option:hover {
      border-color: var(--hb-primary, #ffd8a9);
    }
    .esm-option-title {
      font-size: 14px;
      font-weight: 600;
    }
    .esm-option-desc {
      font-size: 12px;
      color: var(--hb-text-secondary, rgba(249,249,249,0.6));
    }
    .esm-option--personalizada {
      border-color: var(--hb-primary, #ffd8a9);
    }
    .esm-link {
      align-self: center;
      background: none;
      border: none;
      color: var(--hb-text-secondary, #a1a1b5);
      font-size: 12px;
      text-decoration: underline;
      cursor: pointer;
      font-family: inherit;
    }
  `],
})
export class EntornoSelectorModalComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  modulo = input.required<ModuloDef>();
  resultado = output<SeleccionEntornoResultado>();
  cerrado = output<void>();

  closing = false;

  tienePersonalizada = computed(() => this.plantillaSvc.tienePersonalizada(this.modulo().clave));

  elegir(opcion: SeleccionEntornoResultado): void {
    if (opcion !== 'crear-editar') {
      this.plantillaSvc.setSeleccionActiva(this.modulo().clave, opcion);
    }
    this.resultado.emit(opcion);
    this.cerrar();
  }

  cerrar(): void {
    this.closing = true;
    setTimeout(() => this.cerrado.emit(), 200);
  }
}
