import { Injectable, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { TOUR_STEPS } from './tour-step.model';

@Injectable({ providedIn: 'root' })
export class TourService {
  private currentUserId: number | string | null = null;

  private openSubject = new BehaviorSubject<boolean>(false);
  open$ = this.openSubject.asObservable();

  currentStep = signal(0);
  readonly totalSteps = TOUR_STEPS.length;

  private storageKey(userId: number | string): string {
    return `tour_seen_${userId}`;
  }

  checkFirstVisit(userId: number | string): void {
    this.currentUserId = userId;
    if (!localStorage.getItem(this.storageKey(userId))) {
      setTimeout(() => this.openSubject.next(true), 600);
    }
  }

  openTour(): void {
    this.currentStep.set(0);
    this.openSubject.next(true);
  }

  closeTour(): void {
    if (this.currentUserId !== null) {
      localStorage.setItem(this.storageKey(this.currentUserId), 'true');
    }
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
