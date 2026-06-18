import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OnboardingStatusDto } from '../../core/models/api-models';

@Injectable({ providedIn: 'root' })
export class OnboardingService {
  private http = inject(HttpClient);
  private readonly base = `${environment.apiBase}/onboarding`;

  readonly status  = signal<OnboardingStatusDto | null>(null);
  readonly visible = signal(false);

  cargarEstado(): Observable<OnboardingStatusDto> {
    return this.http.get<OnboardingStatusDto>(`${this.base}/status`).pipe(
      tap((s) => {
        this.status.set(s);
        if (!s.dismissed && s.completedCount < s.totalSteps) {
          this.visible.set(true);
        }
      }),
    );
  }

  descartar(): Observable<void> {
    return this.http.patch<void>(`${this.base}/dismiss`, {}).pipe(
      tap(() => {
        const s = this.status();
        if (s) this.status.set({ ...s, dismissed: true });
        this.visible.set(false);
      }),
    );
  }

  reabrir(): void {
    this.http.patch<void>(`${this.base}/reopen`, {}).subscribe({
      next: () => this.cargarEstado().subscribe(),
      error: () => this.visible.set(true),
    });
  }
}
