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
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';

export interface Goal {
  id: string;
  name: string;
  current: number;
  target: number;
  color: string;
  warning: boolean;
}

@Component({
  selector: 'app-metas-ahorro-content',
  standalone: true,
  imports: [CommonModule, InViewportDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './metas-ahorro-content.component.html',
  styleUrls: ['./metas-ahorro-content.component.scss'],
})
export class MetasAhorroContentComponent implements AfterViewInit, OnDestroy {
  @ViewChild('progressArea', { static: true }) progressArea!: ElementRef;

  readonly goals: Goal[] = [
    { id: 'vacaciones', name: 'Vacaciones',       current: 1500000, target: 4000000, color: '#f6c667', warning: false },
    { id: 'emergencia', name: 'Fondo Emergencia', current: 3200000, target: 8000000, color: '#22c55e', warning: false },
    { id: 'moto',       name: 'Moto nueva',       current: 850000,  target: 5500000, color: '#3b82f6', warning: false },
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
