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
  templateUrl: './tour-overlay.component.html',
  styleUrl: './tour-overlay.component.scss',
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
        // completionEvent = auto-advance opcional, Next siempre visible
        showButtons: index === 0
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

      onHighlighted: (_el, step) => {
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
