import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-aviso-sin-conexion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:online)': 'sinConexion.set(false)', '(window:offline)': 'sinConexion.set(true)' },
  template: `
    @if (sinConexion()) {
      <div class="aviso" role="status">
        <span class="aviso-punto" aria-hidden="true"></span>
        <span><strong>Sin conexión</strong><span class="aviso-detalle">. Se muestran los últimos datos guardados.</span></span>
      </div>
    }
  `,
  styles: `
    .aviso {
      position: fixed;
      left: 50%;
      bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      transform: translateX(-50%);
      z-index: 90;
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: calc(100vw - 24px);
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid var(--hb-border-strong, var(--hb-border));
      background: var(--hb-dropdown-bg, var(--hb-card-bg));
      color: var(--hb-text-secondary);
      font-size: 12.5px;
      line-height: 1.35;
      box-shadow: var(--hb-card-shadow, none);
      pointer-events: none;
    }

    .aviso strong {
      color: var(--hb-text);
      font-weight: 600;
    }

    .aviso-punto {
      flex-shrink: 0;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--hb-warning);
    }

    /* En teléfono el menú es una barra fija abajo y el panel tiene un selector flotante a la derecha:
       la franja queda encima de la barra, a la izquierda y solo con el título para no tapar la lista. */
    @media (max-width: 768px) {
      .aviso {
        left: 12px;
        bottom: calc(80px + env(safe-area-inset-bottom, 0px));
        transform: none;
        padding: 6px 12px;
        font-size: 12px;
      }

      .aviso-detalle {
        display: none;
      }
    }
  `,
})
export class AvisoSinConexionComponent {
  readonly sinConexion = signal(!navigator.onLine);
}
