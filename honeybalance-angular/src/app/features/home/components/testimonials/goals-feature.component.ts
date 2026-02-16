import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { BackgroundParticlesComponent } from '../features/features-content/background-particles.component';

export interface Goal {
  id: string;
  name: string;
  current: number;
  target: number;
  color: string;
  warning: boolean;
}

const toastAnimation = trigger('toastAnimation', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(20px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [
    animate('300ms ease-in', style({ opacity: 0, transform: 'translateY(20px)' })),
  ]),
]);

@Component({
  selector: 'app-goals-feature',
  standalone: true,
  imports: [CommonModule, BackgroundParticlesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [toastAnimation],
  templateUrl: './goals-feature.component.html',
  styles: [
    `
      :host {
        display: block;
      }
      .progress-fill {
        width: 0;
        transition: width 1500ms cubic-bezier(0, 0.55, 0.45, 1);
      }
      .progress-fill.animate {
        width: var(--progress, 0%);
      }
      .goal-progress-fill {
        width: 0;
        transition: width 1000ms ease-out 200ms;
      }
      .goal-progress-fill.animate {
        width: var(--progress, 0%);
      }
    `,
  ],
})
export class GoalsFeatureComponent implements AfterViewInit, OnDestroy {
  @ViewChild('progressArea', { static: true }) progressArea!: ElementRef;

  readonly goals: Goal[] = [
    {
      id: 'emergency',
      name: 'Fondo Emergencia',
      current: 78,
      target: 312,
      color: '#3b82f6',
      warning: false,
    },
    {
      id: 'vacation',
      name: 'Viaje a Japón',
      current: 1250,
      target: 5000,
      color: '#f6c667',
      warning: false,
    },
    {
      id: 'car',
      name: 'Auto Nuevo',
      current: 450,
      target: 15000,
      color: '#22c55e',
      warning: true,
    },
  ];

  hovered: string | null = null;
  editNotice = false;
  animateProgressBars = false;

  private observer: IntersectionObserver | null = null;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private cd: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  get totalSaved(): number {
    return this.goals.reduce((acc, g) => acc + g.current, 0);
  }

  get totalTarget(): number {
    return this.goals.reduce((acc, g) => acc + g.target, 0);
  }

  get totalProgress(): number {
    return (this.totalSaved / this.totalTarget) * 100;
  }

  goalPercent(goal: Goal): number {
    return Math.round((goal.current / goal.target) * 100);
  }

  goalInitial(goal: Goal): string {
    return goal.name.charAt(0).toUpperCase();
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            this.ngZone.run(() => {
              this.animateProgressBars = true;
              this.cd.markForCheck();
            });
            this.observer?.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      this.observer.observe(this.progressArea.nativeElement);
    });
  }

  handleEdit(): void {
    this.editNotice = true;
    this.cd.markForCheck();
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.ngZone.runOutsideAngular(() => {
      this.toastTimeout = setTimeout(() => {
        this.ngZone.run(() => {
          this.editNotice = false;
          this.cd.markForCheck();
        });
      }, 2500);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
  }
}
