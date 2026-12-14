import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

@Component({
  selector: 'app-aviso-version',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'buscar()' },
  template: `
    @if (lista() && !oculto()) {
      <div class="aviso" role="status">
        <span class="aviso-icono" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" />
          </svg>
        </span>
        <span class="aviso-texto">
          <strong>Versión nueva</strong>
          <span>Actualiza para usar las últimas mejoras.</span>
        </span>
        <button type="button" class="aviso-actualizar" (click)="recargar()">Actualizar</button>
        <button type="button" class="aviso-cerrar" aria-label="Ahora no" (click)="oculto.set(true)">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    }
  `,
  styles: `
    .aviso {
      position: fixed;
      left: 50%;
      bottom: calc(20px + env(safe-area-inset-bottom, 0px));
      transform: translateX(-50%);
      z-index: 90;
      display: flex;
      align-items: center;
      gap: 12px;
      width: max-content;
      max-width: calc(100vw - 24px);
      padding: 10px 8px 10px 12px;
      border-radius: 14px;
      border: 1px solid var(--hb-border-strong, var(--hb-border));
      background: var(--hb-dropdown-bg, var(--hb-card-bg));
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
      animation: aviso-entra 0.22s ease-out;
    }

    @keyframes aviso-entra {
      from { opacity: 0; translate: 0 8px; }
    }

    .aviso-icono {
      flex: none;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--hb-primary-dim, rgba(255, 216, 169, 0.12));
      color: var(--hb-primary);
    }

    .aviso-texto {
      display: flex;
      flex-direction: column;
      min-width: 0;
      line-height: 1.3;
      font-size: 12.5px;
      color: var(--hb-text-secondary);
    }

    .aviso-texto strong {
      white-space: nowrap;
      font-size: 14px;
      font-weight: 600;
      color: var(--hb-text);
    }

    .aviso-actualizar {
      flex: none;
      min-height: 44px;
      padding: 0 16px;
      border: 0;
      border-radius: 10px;
      background: var(--hb-primary);
      color: var(--hb-text-on-primary, #1a1a1a);
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .aviso-actualizar:hover {
      background: var(--hb-primary-hover, var(--hb-primary));
    }

    .aviso-cerrar {
      flex: none;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      margin-left: -8px;
      border: 0;
      border-radius: 10px;
      background: none;
      color: var(--hb-text-muted);
      cursor: pointer;
    }

    .aviso-cerrar:hover {
      color: var(--hb-text);
    }

    .aviso button:focus-visible {
      outline: 2px solid var(--hb-primary);
      outline-offset: 2px;
    }

    /* En teléfono ocupa el ancho y queda encima de la barra inferior de navegación. */
    @media (max-width: 768px) {
      .aviso {
        left: 12px;
        right: 12px;
        width: auto;
        max-width: none;
        transform: none;
        bottom: calc(12px + var(--hb-barra-inferior, 64px) + env(safe-area-inset-bottom, 0px));
      }

      .aviso-texto {
        flex: 1;
      }
    }

    @media (max-width: 480px) {
      .aviso-texto span {
        display: none;
      }
    }

    @media (max-width: 400px) {
      .aviso-icono {
        display: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .aviso {
        animation: none;
      }
    }
  `,
})
export class AvisoVersionComponent {
  private sw = inject(SwUpdate, { optional: true });
  readonly lista = signal(false);
  readonly oculto = signal(false);

  constructor() {
    if (!this.sw?.isEnabled) return;
    this.sw.versionUpdates.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento.type === 'VERSION_READY') this.lista.set(true);
    });
  }

  // Una app instalada puede pasar días abierta en segundo plano: al volver se pregunta por una versión nueva.
  buscar(): void {
    if (this.sw?.isEnabled && document.visibilityState === 'visible') this.sw.checkForUpdate().catch(() => {});
  }

  recargar(): void {
    document.location.reload();
  }
}
