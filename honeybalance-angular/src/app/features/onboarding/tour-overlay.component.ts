import {
  Component,
  ChangeDetectionStrategy,
  inject,
  effect,
  OnDestroy,
} from '@angular/core';
import { driver } from 'driver.js';
import type { DriveStep, Config } from 'driver.js';
import { TourService, TourStep } from './tour.service';

@Component({
  selector: 'app-tour-overlay',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Intro modal — shown before driver.js launches -->
    @if (tourService.showIntro()) {
      <div class="hb-overlay-backdrop" role="presentation">
        <div
          class="hb-tour-card hb-tour-intro"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-intro-title"
        >
          <div class="hb-intro-dots">
            @for (s of tourService.steps; track s.id) {
              <span class="hb-intro-dot"></span>
            }
          </div>
          <h2 id="tour-intro-title" class="hb-card-title">Bienvenido a HoneyBalance</h2>
          <p class="hb-card-desc">
            Te guiaremos por las funciones principales en {{ tourService.steps.length }} pasos rápidos.
          </p>
          <div class="hb-card-actions">
            <button class="hb-btn hb-btn--ghost" (click)="tourService.skipTour()">Saltar</button>
            <button class="hb-btn hb-btn--primary" (click)="tourService.comenzar()">Comenzar →</button>
          </div>
        </div>
      </div>
    }

    <!-- Done modal — shown after driver.js completes all steps -->
    @if (tourService.showDone()) {
      <div class="hb-overlay-backdrop" role="presentation">
        <div
          class="hb-tour-card hb-tour-done"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-done-title"
        >
          <div class="hb-done-icon" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
              <circle cx="22" cy="22" r="22" fill="var(--hb-primary)" opacity="0.1"/>
              <circle cx="22" cy="22" r="21" stroke="var(--hb-primary)" stroke-width="1" opacity="0.3"/>
              <path d="M13 22l7 7 11-13" stroke="var(--hb-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <h2 id="tour-done-title" class="hb-card-title">¡Listo para empezar!</h2>
          <p class="hb-card-desc">Ya conoces lo esencial. Tu dinero, bajo control.</p>
          <button class="hb-btn hb-btn--primary" (click)="tourService.end(true)">
            Comenzar a usar
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      pointer-events: none;
      position: fixed;
      inset: 0;
      z-index: 1100;
    }

    .hb-overlay-backdrop {
      pointer-events: all;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: hb-fade-in 180ms ease both;
    }

    @keyframes hb-fade-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    @keyframes hb-slide-up {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    @media (prefers-reduced-motion: reduce) {
      @keyframes hb-fade-in  { from { opacity: 0; } }
      @keyframes hb-slide-up { from { opacity: 0; } }
    }

    /* ── Shared card shell ─────────────────────────────────────── */
    .hb-tour-card {
      pointer-events: all;
      background: var(--hb-modal-bg, #0A0A0A);
      border: 1px solid rgba(255, 216, 169, 0.14);
      box-shadow:
        0 0 0 1px rgba(255, 216, 169, 0.06),
        0 20px 48px rgba(0, 0, 0, 0.65),
        0 0 28px rgba(255, 216, 169, 0.04);
      border-radius: 14px;
      padding: 28px 24px 22px;
      width: 320px;
      text-align: center;
      animation: hb-slide-up 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    /* ── Intro dots ────────────────────────────────────────────── */
    .hb-intro-dots {
      display: flex;
      gap: 6px;
      justify-content: center;
      margin-bottom: 18px;
    }

    .hb-intro-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
    }

    /* ── Typography ────────────────────────────────────────────── */
    .hb-card-title {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 17px;
      font-weight: 700;
      color: var(--hb-text, #F0F0F0);
      margin: 0 0 8px;
      letter-spacing: -0.02em;
      text-wrap: balance;
    }

    .hb-card-desc {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 13px;
      color: var(--hb-text-muted, #6E6E85);
      line-height: 1.6;
      margin: 0 0 22px;
    }

    /* ── Actions ───────────────────────────────────────────────── */
    .hb-card-actions {
      display: flex;
      gap: 8px;
      justify-content: center;
    }

    /* ── Done icon ─────────────────────────────────────────────── */
    .hb-done-icon {
      display: flex;
      justify-content: center;
      margin-bottom: 16px;
    }

    /* ── Buttons ───────────────────────────────────────────────── */
    .hb-btn {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 7px;
      border: none;
      cursor: pointer;
      padding: 8px 16px;
      transition: opacity 150ms ease, transform 80ms ease;
      line-height: 1;

      &:active { transform: scale(0.97); }
    }

    .hb-btn--primary {
      background: var(--hb-primary, #FFD8A9);
      color: #0A0A0A;

      &:hover { opacity: 0.88; }
    }

    .hb-btn--ghost {
      background: transparent;
      color: var(--hb-text-muted, #6E6E85);
      border: 1px solid rgba(255, 255, 255, 0.08);

      &:hover { color: var(--hb-text, #F0F0F0); }
    }
  `],
})
export class TourOverlayComponent implements OnDestroy {
  readonly tourService = inject(TourService);

  private driverObj: ReturnType<typeof driver> | null = null;
  private isCompleted = false;
  private completionCleanup: (() => void) | null = null;
  private lastHandledTrigger = 0;

  constructor() {
    effect(() => {
      const count = this.tourService.driveTriggerCount();
      if (count > this.lastHandledTrigger) {
        this.lastHandledTrigger = count;
        this.launchDriver();
      }
    });
  }

  private launchDriver(): void {
    // Destroy any lingering instance before starting fresh
    this.driverObj?.destroy();
    this.isCompleted = false;

    const steps = this.tourService.steps;
    const driveSteps: DriveStep[] = steps.map((step, index) => ({
      element: step.targetSelector,
      popover: {
        title: step.title,
        description: this.buildDescription(step),
        side: step.position,
        align: 'start',
        // Steps that auto-advance on a DOM event hide the Next button
        showButtons: step.completionEvent
          ? ['previous', 'close']
          : index === 0
            ? ['next', 'close']
            : ['next', 'previous', 'close'],
        nextBtnText: index === steps.length - 1 ? 'Finalizar →' : 'Siguiente →',
        prevBtnText: '← Atrás',
        doneBtnText: 'Finalizar →',
      },
    }));

    const config: Config = {
      animate: true,
      overlayOpacity: 0.76,
      overlayColor: '#000000',
      allowClose: false,
      smoothScroll: true,
      popoverClass: 'hb-popover',
      showProgress: false,
      steps: driveSteps,

      onHighlighted: (_el: any, step: any) => {
        const idx = driveSteps.findIndex(s => s.element === step.element);
        this.tourService.setStepIndex(idx >= 0 ? idx : 0);
        this.setupCompletionEvent(steps[idx]?.completionEvent);
      },

      onNextClick: () => {
        if (!this.driverObj?.hasNextStep()) {
          this.isCompleted = true;
          this.driverObj?.destroy();
        } else {
          this.driverObj?.moveNext();
        }
      },

      onPrevClick: () => {
        this.driverObj?.movePrevious();
      },

      onCloseClick: () => {
        // User dismissed via X — treat as skip (saves localStorage via skipTour)
        this.isCompleted = false;
        this.driverObj?.destroy();
      },

      onDestroyed: () => {
        this.completionCleanup?.();
        this.completionCleanup = null;
        this.tourService.setStepIndex(-1);
        if (this.isCompleted) {
          this.tourService.showDoneScreen();
        } else {
          this.tourService.skipTour();
        }
      },
    };

    this.driverObj = driver(config);
    this.driverObj.drive();
  }

  private buildDescription(step: TourStep): string {
    return (
      `<span class="hb-step-label hb-step-label--why">¿Por qué?</span>` +
      `<span class="hb-step-text">${step.why}</span>` +
      `<span class="hb-step-label hb-step-label--how">¿Cómo se usa?</span>` +
      `<span class="hb-step-text">${step.how}</span>`
    );
  }

  private setupCompletionEvent(eventName?: string): void {
    this.completionCleanup?.();
    this.completionCleanup = null;
    if (!eventName) return;
    const handler = () => this.driverObj?.moveNext();
    document.addEventListener(eventName, handler, { once: true });
    this.completionCleanup = () => document.removeEventListener(eventName, handler);
  }

  ngOnDestroy(): void {
    this.completionCleanup?.();
    this.driverObj?.destroy();
  }
}
