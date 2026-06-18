import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  inject,
  computed,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { OnboardingService } from './onboarding.service';
import { OnboardingStepDto } from '../../core/models/api-models';

@Component({
  selector: 'app-onboarding-banner',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible() && status()) {
      <div class="ob-banner">
        <div class="ob-header">
          <span class="ob-title">Primeros pasos</span>
          <span class="ob-progress-label">{{ status()!.completedCount }} de {{ status()!.totalSteps }}</span>
          <button class="ob-skip" (click)="omitir()" type="button">Omitir por ahora</button>
        </div>

        <div class="ob-bar-track">
          <div class="ob-bar-fill" [style.width.%]="progressPercent()"></div>
        </div>

        <ul class="ob-steps">
          @for (step of status()!.steps; track step.id) {
            <li
              class="ob-step"
              [class.ob-step--done]="step.completed"
              [class.ob-step--locked]="step.locked && !step.completed"
              [class.ob-step--active]="!step.completed && !step.locked"
              (click)="navegarA(step)"
            >
              <span class="ob-step-icon">
                @if (step.completed) {
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2.5 7l3 3 6-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                } @else if (step.locked) {
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <rect x="2" y="5" width="8" height="6" rx="1.5" stroke="currentColor" stroke-width="1.3"/>
                    <path d="M4 5V3.5a2 2 0 0 1 4 0V5" stroke="currentColor" stroke-width="1.3"/>
                  </svg>
                } @else {
                  <span class="ob-dot"></span>
                }
              </span>
              <span class="ob-step-label">{{ step.label }}</span>
              @if (!step.completed && !step.locked && step.href) {
                <span class="ob-step-cta">Ir →</span>
              }
            </li>
          }
        </ul>
      </div>
    }
  `,
  styles: [`
    .ob-banner {
      border: 1px solid var(--hb-border);
      border-radius: 12px;
      background: var(--hb-surface-active);
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .ob-header {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .ob-title {
      font-family: 'Titulo', system-ui, sans-serif;
      font-size: 13px;
      font-weight: 600;
      color: var(--hb-text);
      letter-spacing: 0.01em;
      flex: 1;
    }

    .ob-progress-label {
      font-size: 12px;
      color: var(--hb-text-muted);
      margin-right: 8px;
    }

    .ob-skip {
      font-size: 12px;
      color: var(--hb-text-muted);
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      font-family: inherit;
      transition: color 120ms ease;

      &:hover { color: var(--hb-text); }
    }

    .ob-bar-track {
      height: 3px;
      background: var(--hb-border);
      border-radius: 2px;
      overflow: hidden;
    }

    .ob-bar-fill {
      height: 100%;
      background: var(--hb-primary);
      border-radius: 2px;
      transition: width 300ms ease;
    }

    .ob-steps {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .ob-step {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 6px;
      border-radius: 8px;
      transition: background 120ms ease;
    }

    .ob-step--active {
      cursor: pointer;
      &:hover { background: var(--hb-primary-subtle, rgba(255,216,169,0.06)); }
    }

    .ob-step--locked {
      cursor: default;
      opacity: 0.45;
    }

    .ob-step-icon {
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ob-step--done .ob-step-icon { color: var(--hb-primary); }
    .ob-step--locked .ob-step-icon { color: var(--hb-text-muted); }
    .ob-step--active .ob-step-icon { color: var(--hb-text-muted); }

    .ob-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--hb-border);
      display: block;
    }

    .ob-step-label {
      font-size: 13px;
      color: var(--hb-text);
      flex: 1;
    }

    .ob-step--done .ob-step-label {
      color: var(--hb-text-muted);
      text-decoration: line-through;
      text-decoration-color: var(--hb-border);
    }

    .ob-step-cta {
      font-size: 11px;
      color: var(--hb-primary);
      font-weight: 600;
      opacity: 0;
      transition: opacity 120ms ease;
    }

    .ob-step--active:hover .ob-step-cta { opacity: 1; }
  `],
})
export class OnboardingBannerComponent implements OnInit {
  private onboardingService = inject(OnboardingService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly status  = this.onboardingService.status;
  readonly visible = this.onboardingService.visible;

  readonly progressPercent = computed(() => {
    const s = this.status();
    if (!s || s.totalSteps === 0) return 0;
    return Math.round((s.completedCount / s.totalSteps) * 100);
  });

  ngOnInit(): void {
    this.onboardingService
      .cargarEstado()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  navegarA(step: OnboardingStepDto): void {
    if (!step.completed && !step.locked && step.href) {
      this.router.navigateByUrl(step.href);
    }
  }

  omitir(): void {
    const ok = window.confirm(
      'Puedes retomar la configuración desde el botón "Guía de inicio" en el dashboard. ¿Deseas omitir por ahora?'
    );
    if (!ok) return;
    this.onboardingService
      .descartar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }
}
