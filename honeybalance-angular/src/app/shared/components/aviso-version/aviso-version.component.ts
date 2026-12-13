import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

@Component({
  selector: 'app-aviso-version',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'buscar()' },
  template: `
    @if (lista()) {
      <button type="button" class="aviso" (click)="recargar()" title="Hay una versión nueva de HoneyBalance">
        <span class="aviso-punto" aria-hidden="true"></span>
        <span>Versión nueva</span>
        <strong>Actualizar</strong>
      </button>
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
      min-height: 36px;
      padding: 6px 14px;
      border-radius: 10px;
      border: 1px solid var(--hb-border-strong, var(--hb-border));
      background: var(--hb-dropdown-bg, var(--hb-card-bg));
      color: var(--hb-text-secondary);
      font: inherit;
      font-size: 12.5px;
      box-shadow: var(--hb-card-shadow, none);
      cursor: pointer;
    }

    .aviso strong {
      color: var(--hb-primary);
      font-weight: 600;
    }

    .aviso-punto {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--hb-primary);
    }

    .aviso:focus-visible {
      outline: 2px solid var(--hb-primary);
      outline-offset: 2px;
    }

    /* En teléfono queda encima de la barra inferior de navegación. */
    @media (max-width: 768px) {
      .aviso {
        left: 12px;
        bottom: calc(16px + var(--hb-barra-inferior, 64px) + env(safe-area-inset-bottom, 0px));
        transform: none;
        min-height: 40px;
      }
    }
  `,
})
export class AvisoVersionComponent {
  private sw = inject(SwUpdate, { optional: true });
  readonly lista = signal(false);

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
