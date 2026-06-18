import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  signal,
  effect,
  OnDestroy,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { TourService } from './tour.service';

@Component({
  selector: 'app-tour-overlay',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tourService.isActive()) {

      <!-- Overlay with spotlight cutout -->
      <svg class="hb-tour-svg" aria-hidden="true">
        <defs>
          <mask id="hb-spotlight-mask">
            <rect width="100%" height="100%" fill="white"/>
            @if (tourService.currentStep()) {
              <rect
                [attr.x]="spot().x"
                [attr.y]="spot().y"
                [attr.width]="spot().w"
                [attr.height]="spot().h"
                rx="10" ry="10"
                fill="black"
              />
            }
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.76)" mask="url(#hb-spotlight-mask)"/>
      </svg>

      <!-- Intro modal -->
      @if (tourService.showIntro()) {
        <div class="hb-tour-intro" role="dialog" aria-modal="true">
          <div class="hb-intro-dots">
            @for (s of tourService.steps; track s.id) {
              <span class="hb-intro-dot"></span>
            }
          </div>
          <h2 class="hb-intro-title">Bienvenido a HoneyBalance</h2>
          <p class="hb-intro-desc">
            Te guiaremos por las funciones principales en {{ tourService.steps.length }} pasos rápidos.
          </p>
          <div class="hb-intro-actions">
            <button class="hb-tour-btn hb-tour-btn--ghost" (click)="tourService.skipTour()">Saltar</button>
            <button class="hb-tour-btn hb-tour-btn--primary" (click)="tourService.comenzar()">Comenzar →</button>
          </div>
        </div>
      }

      <!-- Step tooltip -->
      @if (tourService.currentStep(); as step) {
        <div
          class="hb-tour-tooltip"
          role="dialog"
          aria-modal="true"
          [style.left.px]="tip().left"
          [style.top.px]="tip().top"
        >
          <!-- Progress dots -->
          <div class="hb-step-dots">
            @for (s of tourService.steps; track s.id; let i = $index) {
              <span class="hb-step-dot" [class.hb-step-dot--active]="i === tourService.currentStepIndex()"></span>
            }
          </div>

          <h3 class="hb-step-title">{{ step.title }}</h3>

          <div class="hb-step-section">
            <span class="hb-step-label hb-step-label--why">¿Por qué?</span>
            <p class="hb-step-body">{{ step.why }}</p>
          </div>

          <div class="hb-step-section">
            <span class="hb-step-label hb-step-label--how">¿Cómo se usa?</span>
            <p class="hb-step-body">{{ step.how }}</p>
          </div>

          <div class="hb-step-actions">
            <button class="hb-tour-btn hb-tour-btn--ghost" (click)="tourService.skipTour()">Saltar</button>
            <div class="hb-step-nav">
              @if (tourService.currentStepIndex() > 0) {
                <button class="hb-tour-btn hb-tour-btn--ghost" (click)="tourService.prev()">← Atrás</button>
              }
              <button class="hb-tour-btn hb-tour-btn--primary" (click)="tourService.next()">
                {{ tourService.currentStepIndex() === tourService.steps.length - 1 ? 'Finalizar →' : 'Siguiente →' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Done modal -->
      @if (tourService.showDone()) {
        <div class="hb-tour-done" role="dialog" aria-modal="true">
          <div class="hb-done-icon">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="13" stroke="var(--hb-primary)" stroke-width="1.5"/>
              <path d="M8 14l4 4 8-8" stroke="var(--hb-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <h2 class="hb-done-title">¡Listo para empezar!</h2>
          <p class="hb-done-desc">Ya conoces lo esencial. Explora y registra tu primera transacción.</p>
          <button class="hb-tour-btn hb-tour-btn--primary" (click)="tourService.end(true)">
            Comenzar a usar
          </button>
        </div>
      }

    }
  `,
  styles: [`
    :host { pointer-events: none; }

    .hb-tour-svg {
      position: fixed;
      top: 0; left: 0;
      width: 100vw; height: 100vh;
      z-index: 1000;
      pointer-events: none;
    }

    .hb-tour-tooltip {
      position: fixed;
      z-index: 1001;
      width: 268px;
      background: var(--hb-modal-bg, #0e0e0e);
      border: 1px solid rgba(255,216,169,0.18);
      border-radius: 12px;
      padding: 18px 16px 14px;
      pointer-events: all;
      box-sizing: border-box;
    }

    .hb-tour-intro,
    .hb-tour-done {
      position: fixed;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      z-index: 1001;
      background: var(--hb-modal-bg, #0e0e0e);
      border: 1px solid rgba(255,216,169,0.18);
      border-radius: 14px;
      padding: 28px 24px 22px;
      width: 310px;
      text-align: center;
      pointer-events: all;
      box-sizing: border-box;
    }

    .hb-intro-dots, .hb-step-dots {
      display: flex;
      gap: 6px;
      justify-content: center;
      margin-bottom: 14px;
    }

    .hb-intro-dot {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: var(--hb-border);
    }

    .hb-step-dot {
      width: 5px; height: 5px;
      border-radius: 50%;
      background: var(--hb-border);
      transition: background 200ms ease, transform 200ms ease;
    }

    .hb-step-dot--active {
      background: var(--hb-primary);
      transform: scale(1.4);
    }

    .hb-intro-title, .hb-done-title {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 17px;
      font-weight: 700;
      color: var(--hb-text);
      margin: 0 0 8px;
      letter-spacing: -0.01em;
    }

    .hb-intro-desc, .hb-done-desc {
      font-size: 13px;
      color: var(--hb-text-muted);
      line-height: 1.55;
      margin: 0 0 20px;
    }

    .hb-intro-actions {
      display: flex;
      gap: 8px;
      justify-content: center;
    }

    .hb-step-title {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 14px;
      font-weight: 700;
      color: var(--hb-text);
      margin: 0 0 12px;
      letter-spacing: -0.01em;
    }

    .hb-step-section {
      margin-bottom: 10px;
    }

    .hb-step-label {
      display: block;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 3px;
    }

    .hb-step-label--why { color: var(--hb-primary); }
    .hb-step-label--how { color: #38BDF8; }

    .hb-step-body {
      font-size: 12px;
      color: var(--hb-text-muted);
      line-height: 1.5;
      margin: 0;
    }

    .hb-step-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      gap: 6px;
    }

    .hb-step-nav {
      display: flex;
      gap: 6px;
    }

    .hb-tour-btn {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 12px;
      font-weight: 600;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      padding: 7px 14px;
      transition: opacity 150ms ease, background 150ms ease;
    }

    .hb-tour-btn--primary {
      background: var(--hb-primary);
      color: var(--hb-text-on-primary, #000);
    }

    .hb-tour-btn--ghost {
      background: transparent;
      color: var(--hb-text-muted);
      border: 1px solid var(--hb-border);
    }

    .hb-tour-btn:hover { opacity: 0.85; }

    .hb-done-icon {
      display: flex;
      justify-content: center;
      margin-bottom: 14px;
    }
  `],
})
export class TourOverlayComponent implements OnDestroy {
  readonly tourService = inject(TourService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly resizeTick = signal(0);
  private completionCleanup: (() => void) | null = null;

  constructor() {
    fromEvent(window, 'resize')
      .pipe(debounceTime(80), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resizeTick.update(n => n + 1));

    effect(() => {
      this.completionCleanup?.();
      this.completionCleanup = null;
      const step = this.tourService.currentStep();
      if (step?.completionEvent) {
        const ev = step.completionEvent;
        const handler = () => this.tourService.next();
        document.addEventListener(ev, handler, { once: true });
        this.completionCleanup = () => document.removeEventListener(ev, handler);
      }
    });
  }

  readonly spot = computed(() => {
    this.resizeTick();
    const step = this.tourService.currentStep();
    if (!step) return { x: 0, y: 0, w: 0, h: 0 };
    const el = document.querySelector(step.targetSelector);
    if (!el) return { x: 0, y: 0, w: 0, h: 0 };
    const r = el.getBoundingClientRect();
    const PAD = 10;
    return { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 };
  });

  readonly tip = computed(() => {
    const sp = this.spot();
    const step = this.tourService.currentStep();
    const TW = 268, TH = 260, GAP = 16;
    let left = 0, top = 0;
    switch (step?.position) {
      case 'bottom': left = sp.x + sp.w / 2 - TW / 2; top = sp.y + sp.h + GAP; break;
      case 'top':    left = sp.x + sp.w / 2 - TW / 2; top = sp.y - TH - GAP;   break;
      case 'left':   left = sp.x - TW - GAP;           top = sp.y + sp.h / 2 - TH / 2; break;
      case 'right':  left = sp.x + sp.w + GAP;         top = sp.y + sp.h / 2 - TH / 2; break;
    }
    left = Math.max(12, Math.min(left, window.innerWidth - TW - 12));
    top  = Math.max(12, Math.min(top,  window.innerHeight - TH - 12));
    return { left, top };
  });

  ngOnDestroy(): void {
    this.completionCleanup?.();
  }
}
