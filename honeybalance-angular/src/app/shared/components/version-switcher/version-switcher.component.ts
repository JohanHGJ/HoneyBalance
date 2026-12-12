import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  input,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter, startWith } from 'rxjs/operators';
import { Subscription } from 'rxjs';

type VistaMode = 'personal' | 'empresarial';

@Component({
  selector: 'app-version-switcher',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isVisible()) {
      <div class="vs-wrapper">
        <!-- Panel desplegable: aparece encima del botón de toggle -->
        @if (open()) {
          <div class="vs-dropdown">
            <!-- Header del dropdown -->
            <div class="vs-dropdown-header">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                class="vs-icon-primary"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path d="m8 3-5 5 5 5" />
                <path d="M3 8h13a4 4 0 0 1 0 8h-1" />
              </svg>
              <span>Cambiar versión</span>
            </div>

            <!-- Opciones -->
            <div class="vs-options">
              <!-- EMPRESARIAL -->
              <button
                class="vs-option"
                [class.vs-option--active]="activeMode() === 'empresarial'"
                (click)="onEmpresarialClick()"
              >
                <div
                  class="vs-option-icon"
                  [class.vs-option-icon--active]="activeMode() === 'empresarial'"
                  [class.vs-option-icon--emp]="activeMode() !== 'empresarial'"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                  >
                    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                    <path d="M10 6h4" />
                    <path d="M10 10h4" />
                    <path d="M10 14h4" />
                  </svg>
                </div>
                <div class="vs-option-text">
                  <span
                    class="vs-option-name"
                    [class.vs-option-name--active]="activeMode() === 'empresarial'"
                    [class.vs-option-name--emp]="activeMode() !== 'empresarial'"
                    >Empresarial</span
                  >
                </div>
                @if (activeMode() === 'empresarial') {
                  <span class="vs-badge vs-badge--active">V2</span>
                  <span class="vs-dot"></span>
                } @else {
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    class="vs-icon-muted"
                    stroke-width="2"
                    stroke-linecap="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                }
              </button>

              <!-- PERSONAL (activo) -->
              <button
                class="vs-option"
                [class.vs-option--active]="activeMode() === 'personal'"
                (click)="onPersonalClick()"
              >
                <div
                  class="vs-option-icon"
                  [class.vs-option-icon--active]="activeMode() === 'personal'"
                  [class.vs-option-icon--inactive]="activeMode() !== 'personal'"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                  >
                    <path
                      d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
                    />
                  </svg>
                </div>
                <div class="vs-option-text">
                  <span
                    class="vs-option-name"
                    [class.vs-option-name--active]="activeMode() === 'personal'"
                    [class.vs-option-name--inactive]="activeMode() !== 'personal'"
                    >Personal</span
                  >
                </div>
                @if (activeMode() === 'personal') {
                  <span class="vs-badge vs-badge--active">V1</span>
                  <span class="vs-dot"></span>
                } @else {
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    class="vs-icon-muted"
                    stroke-width="2"
                    stroke-linecap="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                }
              </button>
            </div>

            <!-- Footer -->
            <div class="vs-dropdown-footer">
              Ambas versiones usan tus datos de forma independiente
            </div>
          </div>
        }

        <!-- Botón toggle principal -->
        <button class="vs-toggle" [class.vs-toggle--open]="open()" (click)="toggleOpen()">
          <!-- Ícono de modo activo -->
          <div class="vs-toggle-icon">
            @if (activeMode() === 'personal') {
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                class="vs-icon-primary"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path
                  d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
                />
              </svg>
            } @else {
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                class="vs-icon-primary"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
              </svg>
            }
          </div>
          <!-- Texto -->
          <div class="vs-toggle-text">
            <span class="vs-toggle-name">{{
              activeMode() === 'personal' ? 'Personal' : 'Empresarial'
            }}</span>
          </div>
          <!-- Chevron -->
          <svg
            class="vs-chevron vs-icon-muted"
            [class.vs-chevron--open]="open()"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
    }
  `,
  styles: [
    `
      .vs-wrapper {
        position: fixed;
        bottom: 28px;
        right: 28px;
        z-index: 500;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 10px;
      }

      /* Dropdown */
      .vs-dropdown {
        background: var(--hb-modal-bg);
        border: 1px solid var(--hb-border-strong);
        border-radius: 18px;
        width: 280px;
        overflow: hidden;
        box-shadow:
          0 0 40px rgba(var(--hb-primary-rgb), 0.06),
          0 24px 48px rgba(0, 0, 0, 0.25);
        animation: dropdownIn 180ms ease-out both;
      }

      @keyframes dropdownIn {
        from {
          opacity: 0;
          transform: translateY(12px) scale(0.95);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .vs-dropdown-header {
        padding: 16px 18px 12px;
        border-bottom: 1px solid var(--hb-border);
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--hb-text-secondary);
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      .vs-options {
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .vs-option {
        width: 100%;
        text-align: left;
        cursor: pointer;
        border-radius: 12px;
        padding: 13px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        background: transparent;
        border: 1px solid transparent;
        transition: all 0.15s;
      }

      .vs-option--active {
        background: var(--hb-primary-glow);
        border-color: rgba(var(--hb-primary-rgb), 0.3);
      }

      .vs-option:not(.vs-option--active):hover {
        transform: translateX(4px);
        background: var(--hb-primary-subtle);
      }

      .vs-option-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .vs-option-icon--active {
        background: var(--hb-primary-dim);
        color: var(--hb-primary);
      }
      .vs-option-icon--inactive {
        background: var(--hb-primary-subtle);
        color: var(--hb-text-secondary);
      }
      .vs-option-icon--emp {
        background: var(--hb-warning-dim);
        color: var(--hb-warning);
      }

      .vs-option-text {
        flex: 1;
      }

      .vs-option-name {
        display: block;
        font-size: 14px;
        font-weight: 600;
      }
      .vs-option-name--active {
        color: var(--hb-primary);
      }
      .vs-option-name--inactive {
        color: var(--hb-text);
      }
      .vs-option-name--emp {
        color: var(--hb-text);
      }

      .vs-option-sub {
        display: block;
        font-size: 11px;
        color: #4a4a4a;
        margin-top: 2px;
      }

      .vs-badge {
        border-radius: 6px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 700;
        flex-shrink: 0;
      }
      .vs-badge--active {
        background: var(--hb-primary-dim);
        color: var(--hb-primary);
      }
      .vs-badge--inactive {
        background: var(--hb-border);
        color: var(--hb-text-muted);
      }

      .vs-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--hb-primary);
        flex-shrink: 0;
      }

      .vs-dropdown-footer {
        padding: 10px 18px 14px;
        border-top: 1px solid var(--hb-border);
        color: var(--hb-text-muted);
        font-size: 11px;
        text-align: center;
      }

      /* Toggle button */
      .vs-toggle {
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--hb-modal-bg);
        border-radius: 14px;
        padding: 11px 16px;
        cursor: pointer;
        border: 1px solid var(--hb-input-border);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
        transition:
          transform 0.15s,
          box-shadow 0.15s,
          border-color 0.15s;
      }
      .vs-toggle:hover {
        transform: scale(1.05);
      }
      .vs-toggle:active {
        transform: scale(0.96);
      }

      .vs-toggle--open {
        border-color: rgba(var(--hb-primary-rgb), 0.45);
        box-shadow:
          0 0 30px rgba(var(--hb-primary-rgb), 0.10),
          0 8px 24px rgba(0, 0, 0, 0.20);
      }

      .vs-toggle-icon {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: var(--hb-primary-glow);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .vs-toggle-text {
        text-align: left;
      }

      .vs-toggle-name {
        display: block;
        color: var(--hb-text);
        font-size: 12px;
        font-weight: 600;
        line-height: 1;
      }

      .vs-toggle-badge {
        display: block;
        color: var(--hb-text-muted);
        font-size: 10px;
        margin-top: 2px;
      }

      .vs-chevron {
        transition: transform 200ms ease;
      }
      .vs-chevron--open {
        transform: rotate(180deg);
      }

      /* Helpers de color de íconos: se adaptan al tema mediante variables CSS */
      .vs-icon-primary {
        color: var(--hb-primary);
      }
      .vs-icon-muted {
        color: var(--hb-text-secondary);
      }
    `,
  ],
})
export class VersionSwitcherComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  activeMode = input<VistaMode>('personal');
  open = signal(false);
  isVisible = signal(false);
  private routeSub!: Subscription;

  ngOnInit(): void {
    this.routeSub = this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        startWith(null),
      )
      .subscribe(() => {
        const url = this.router.url;
        const mode = this.activeMode();
        this.isVisible.set(
          mode === 'empresarial'
            ? url === '/empresa'
            : url === '/' || url.startsWith('/dashboard'),
        );
        if (!this.isVisible()) this.open.set(false);
        this.cdr.markForCheck();
      });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  toggleOpen(): void {
    this.open.set(!this.open());
  }

  onPersonalClick(): void {
    this.open.set(false);
    if (this.activeMode() !== 'personal') {
      this.router.navigate(['/dashboard']);
    }
  }

  onEmpresarialClick(): void {
    this.open.set(false);
    if (this.activeMode() !== 'empresarial') {
      this.router.navigate(['/empresa']);
    }
  }
}
