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
  styleUrl: './entorno-selector-modal.component.scss',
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
