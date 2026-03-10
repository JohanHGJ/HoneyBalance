import {
  Component, inject, computed, ChangeDetectionStrategy, signal,
  OnInit, OnDestroy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { TourService } from './tour.service';
import { TOUR_STEPS, TourStep } from './tour-step.model';

@Component({
  selector: 'app-tour-overlay',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <!-- Overlay — no cierra al hacer clic fuera -->
      <div class="tour-overlay" role="dialog" aria-modal="true" aria-label="Tour de bienvenida">

        <div class="tour-panel">

          <!-- HEADER -->
          <div class="tour-header">
            <div>
              <p class="header-label">Bienvenido a</p>
              <h2 class="header-title">HoneyBalance Personal</h2>
            </div>
            <button class="close-btn" (click)="tour.closeTour()" aria-label="Cerrar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
              </svg>
            </button>
          </div>

          <!-- BODY -->
          <div class="tour-body">
            <div class="step-content" [style.--step-color]="currentStep().color">

              <!-- Ícono del paso -->
              <div class="step-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="1.75" stroke-linecap="round"
                     stroke-linejoin="round"
                     [innerHTML]="currentStep().icon">
                </svg>
              </div>

              <!-- Texto -->
              <div>
                <h3 class="step-title">{{ currentStep().titulo }}</h3>
                <p class="step-desc">{{ currentStep().descripcion }}</p>
              </div>

              <!-- Dots -->
              <div class="dots">
                @for (step of steps; track $index) {
                  <button
                    class="dot"
                    [class.dot--active]="$index === tour.currentStep()"
                    (click)="tour.goToStep($index)"
                    [attr.aria-label]="'Ir al paso ' + ($index + 1)"
                  ></button>
                }
              </div>

            </div>
          </div>

          <!-- FOOTER -->
          <div class="tour-footer">
            <button
              class="btn-prev"
              [style.visibility]="tour.currentStep() === 0 ? 'hidden' : 'visible'"
              (click)="tour.prev()"
            >
              Anterior
            </button>

            @if (isLast()) {
              <button class="btn-next btn-next--finish" (click)="tour.closeTour()">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
                Comenzar
              </button>
            } @else {
              <button class="btn-next" (click)="tour.next()">
                Siguiente
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                </svg>
              </button>
            }
          </div>

        </div>
      </div>
    }
  `,
  styles: [`
    /* Overlay */
    .tour-overlay {
      position: fixed;
      inset: 0;
      z-index: 2000;
      background: rgba(0, 0, 0, 0.88);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      animation: overlayIn 200ms ease both;
    }

    @keyframes overlayIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    /* Panel */
    .tour-panel {
      background: #060606;
      border: 1px solid rgba(255, 216, 169, 0.28);
      border-radius: 24px;
      width: 100%;
      max-width: 460px;
      overflow: hidden;
      box-shadow:
        0 0 80px rgba(255, 216, 169, 0.10),
        0 32px 80px rgba(0, 0, 0, 0.95),
        inset 0 1px 0 rgba(255, 216, 169, 0.22);
      animation: panelIn 280ms cubic-bezier(0.34, 1.3, 0.64, 1) both;
    }

    @keyframes panelIn {
      from { opacity: 0; transform: scale(0.88) translateY(30px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Header */
    .tour-header {
      padding: 22px 28px 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-label {
      color: #FFD8A9;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin: 0 0 4px 0;
    }

    .header-title {
      color: #F5F5F5;
      font-size: 18px;
      font-weight: 800;
      margin: 0;
    }

    .close-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: none;
      cursor: pointer;
      color: #4A4A4A;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: color 0.15s, background 0.15s;
    }
    .close-btn:hover { color: #F5F5F5; background: rgba(255, 255, 255, 0.10); }

    /* Body */
    .tour-body {
      padding: 32px 36px;
    }

    .step-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 20px;
    }

    .step-icon {
      width: 76px;
      height: 76px;
      border-radius: 22px;
      background: color-mix(in srgb, var(--step-color) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--step-color) 25%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--step-color);
      flex-shrink: 0;
    }

    .step-title {
      color: #F5F5F5;
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 10px 0;
    }

    .step-desc {
      color: #A1A1B5;
      font-size: 14px;
      line-height: 1.7;
      max-width: 340px;
      margin: 0 auto;
    }

    /* Dots */
    .dots {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
    }

    .dot {
      height: 8px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      background: rgba(255, 255, 255, 0.15);
      width: 8px;
      padding: 0;
      transition: width 200ms ease, background 200ms ease;
    }

    .dot--active {
      width: 24px;
      background: #FFD8A9;
    }

    /* Footer */
    .tour-footer {
      padding: 18px 28px 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .btn-prev {
      background: transparent;
      border: none;
      font-size: 13px;
      font-weight: 500;
      padding: 8px 0;
      color: #A1A1B5;
      cursor: pointer;
      transition: color 0.15s;
    }
    .btn-prev:hover { color: #F5F5F5; }

    .btn-next {
      border-radius: 12px;
      padding: 10px 22px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 216, 169, 0.15);
      border: 1px solid rgba(255, 216, 169, 0.30);
      color: #FFD8A9;
      transition: background 0.15s, border-color 0.15s;
    }
    .btn-next:hover {
      background: rgba(255, 216, 169, 0.22);
      border-color: rgba(255, 216, 169, 0.45);
    }

    .btn-next--finish {
      background: #FFD8A9;
      border-color: rgba(255, 216, 169, 0.30);
      color: #000;
    }
    .btn-next--finish:hover {
      background: #ffe4b8;
      border-color: rgba(255, 216, 169, 0.50);
    }
  `],
})
export class TourOverlayComponent implements OnInit, OnDestroy {
  tour = inject(TourService);
  private cdr = inject(ChangeDetectorRef);

  readonly steps: TourStep[] = TOUR_STEPS;
  isOpen = signal(false);

  private sub!: Subscription;

  currentStep = computed<TourStep>(() => {
    const idx = this.tour.currentStep();
    return TOUR_STEPS[idx] ?? TOUR_STEPS[0];
  });

  isLast = computed(() => this.tour.currentStep() === this.tour.totalSteps - 1);

  ngOnInit(): void {
    this.sub = this.tour.open$.subscribe(open => {
      this.isOpen.set(open);
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
