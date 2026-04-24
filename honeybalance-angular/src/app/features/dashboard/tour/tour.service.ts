import { Injectable, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { TOUR_STEPS } from './tour-step.model';

@Injectable({ providedIn: 'root' })
export class TourService {
  private readonly STORAGE_KEY = 'hb-v2-onboarded';

  private openSubject = new BehaviorSubject<boolean>(false);
  open$ = this.openSubject.asObservable();

  currentStep = signal(0);
  readonly totalSteps = TOUR_STEPS.length;

  checkFirstVisit(): void {
    if (!localStorage.getItem(this.STORAGE_KEY)) {
      setTimeout(() => this.openSubject.next(true), 600);
    }
  }

  openTour(): void {
    this.currentStep.set(0);
    this.openSubject.next(true);
  }

  closeTour(): void {
    localStorage.setItem(this.STORAGE_KEY, 'true');
    this.openSubject.next(false);
  }

  goToStep(index: number): void {
    if (index >= 0 && index < this.totalSteps) {
      this.currentStep.set(index);
    }
  }

  next(): void {
    const next = this.currentStep() + 1;
    if (next >= this.totalSteps) {
      this.closeTour();
    } else {
      this.currentStep.set(next);
    }
  }

  prev(): void {
    const prev = this.currentStep() - 1;
    if (prev >= 0) this.currentStep.set(prev);
  }
}
