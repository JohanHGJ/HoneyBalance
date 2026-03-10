import {
  Component, inject, signal, computed, OnInit, OnDestroy,
  ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter, startWith } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { TourService } from '../../../features/dashboard/tour/tour.service';

@Component({
  selector: 'app-version-switcher',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isVisible()) {
      <div class="vs-wrapper">

        <!-- Dropdown panel — aparece encima del botón de toggle -->
        @if (open()) {
          <div class="vs-dropdown">
            <!-- Header del dropdown -->
            <div class="vs-dropdown-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="#FFD8A9" stroke-width="2" stroke-linecap="round">
                <path d="m8 3-5 5 5 5"/><path d="M3 8h13a4 4 0 0 1 0 8h-1"/>
              </svg>
              <span>Cambiar versión</span>
            </div>

            <!-- Opciones -->
            <div class="vs-options">

              <!-- EMPRESARIAL -->
              <button
                class="vs-option"
                [class.vs-option--active]="false"
                (click)="onEmpresarialClick()"
              >
                <div class="vs-option-icon vs-option-icon--inactive">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" stroke-width="1.75" stroke-linecap="round">
                    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
                    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
                    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
                    <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/>
                  </svg>
                </div>
                <div class="vs-option-text">
                  <span class="vs-option-name vs-option-name--inactive">Empresarial</span>
                  <span class="vs-option-sub">Para negocios y empresas</span>
                </div>
                <span class="vs-badge vs-badge--inactive">V1</span>
              </button>

              <!-- PERSONAL (activo) -->
              <button class="vs-option vs-option--active" (click)="onPersonalClick()">
                <div class="vs-option-icon vs-option-icon--active">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" stroke-width="1.75" stroke-linecap="round">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
                  </svg>
                </div>
                <div class="vs-option-text">
                  <span class="vs-option-name vs-option-name--active">Personal</span>
                  <span class="vs-option-sub">Para uso y finanzas personales</span>
                </div>
                <span class="vs-badge vs-badge--active">V2</span>
                <span class="vs-dot"></span>
              </button>

            </div>

            <!-- Footer -->
            <div class="vs-dropdown-footer">
              Ambas versiones usan tus datos de forma independiente
            </div>
          </div>
        }

        <!-- Botón Tour -->
        <button class="vs-tour-btn" (click)="onOpenTour()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
               stroke="#FFD8A9" stroke-width="2" stroke-linecap="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          <span>Tour</span>
        </button>

        <!-- Botón toggle principal -->
        <button class="vs-toggle" [class.vs-toggle--open]="open()" (click)="toggleOpen()">
          <!-- Ícono Personal -->
          <div class="vs-toggle-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 stroke="#FFD8A9" stroke-width="2" stroke-linecap="round">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            </svg>
          </div>
          <!-- Texto -->
          <div class="vs-toggle-text">
            <span class="vs-toggle-name">Personal</span>
            <span class="vs-toggle-badge">V2</span>
          </div>
          <!-- Chevron -->
          <svg
            class="vs-chevron"
            [class.vs-chevron--open]="open()"
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="#A1A1B5" stroke-width="2" stroke-linecap="round">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </button>

        <!-- Toast empresarial -->
        @if (toastVisible()) {
          <div class="vs-toast" role="alert">
            🏢 La versión Empresarial estará disponible próximamente.
          </div>
        }

      </div>
    }
  `,
  styles: [`
    .vs-wrapper {
      position: fixed;
      bottom: 28px;
      right: 28px;
      z-index: 500;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
    }

    /* Dropdown */
    .vs-dropdown {
      background: #080808;
      border: 1px solid rgba(255, 216, 169, 0.25);
      border-radius: 18px;
      width: 280px;
      overflow: hidden;
      box-shadow:
        0 0 60px rgba(255, 216, 169, 0.08),
        0 24px 60px rgba(0, 0, 0, 0.80);
      animation: dropdownIn 180ms ease-out both;
    }

    @keyframes dropdownIn {
      from { opacity: 0; transform: translateY(12px) scale(0.95); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    .vs-dropdown-header {
      padding: 16px 18px 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      gap: 8px;
      color: #A1A1B5;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .vs-options {
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .vs-option {
      width: 100%;
      text-align: left;
      cursor: pointer;
      border-radius: 12px;
      padding: 13px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      background: transparent;
      border: 1px solid transparent;
      transition: all 0.15s;
    }

    .vs-option--active {
      background: rgba(255, 216, 169, 0.15);
      border-color: rgba(255, 216, 169, 0.30);
    }

    .vs-option:not(.vs-option--active):hover {
      transform: translateX(4px);
      background: rgba(255, 255, 255, 0.03);
    }

    .vs-option-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .vs-option-icon--active {
      background: rgba(255, 216, 169, 0.18);
      color: #FFD8A9;
    }
    .vs-option-icon--inactive {
      background: rgba(255, 255, 255, 0.05);
      color: #A1A1B5;
    }

    .vs-option-text { flex: 1; }

    .vs-option-name {
      display: block;
      font-size: 14px;
      font-weight: 600;
    }
    .vs-option-name--active { color: #FFD8A9; }
    .vs-option-name--inactive { color: #F5F5F5; }

    .vs-option-sub {
      display: block;
      font-size: 11px;
      color: #4A4A4A;
      margin-top: 2px;
    }

    .vs-badge {
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 11px;
      font-weight: 700;
      flex-shrink: 0;
    }
    .vs-badge--active {
      background: rgba(255, 216, 169, 0.20);
      color: #FFD8A9;
    }
    .vs-badge--inactive {
      background: rgba(255, 255, 255, 0.06);
      color: #4A4A4A;
    }

    .vs-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #FFD8A9;
      flex-shrink: 0;
    }

    .vs-dropdown-footer {
      padding: 10px 18px 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      color: #4A4A4A;
      font-size: 11px;
      text-align: center;
    }

    /* Tour button */
    .vs-tour-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #080808;
      border: 1px solid rgba(255, 216, 169, 0.20);
      border-radius: 12px;
      padding: 9px 14px;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      color: #A1A1B5;
      font-size: 12px;
      font-weight: 600;
      transition: transform 0.15s, border-color 0.15s;
    }
    .vs-tour-btn:hover {
      transform: scale(1.06);
      border-color: rgba(255, 216, 169, 0.40);
    }

    /* Toggle button */
    .vs-toggle {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #080808;
      border-radius: 14px;
      padding: 11px 16px;
      cursor: pointer;
      border: 1px solid rgba(255, 216, 169, 0.25);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
    }
    .vs-toggle:hover { transform: scale(1.05); }
    .vs-toggle:active { transform: scale(0.96); }

    .vs-toggle--open {
      border-color: rgba(255, 216, 169, 0.45);
      box-shadow:
        0 0 40px rgba(255, 216, 169, 0.12),
        0 8px 32px rgba(0, 0, 0, 0.6);
    }

    .vs-toggle-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: rgba(255, 216, 169, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .vs-toggle-text { text-align: left; }

    .vs-toggle-name {
      display: block;
      color: #F5F5F5;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
    }

    .vs-toggle-badge {
      display: block;
      color: #4A4A4A;
      font-size: 10px;
      margin-top: 2px;
    }

    .vs-chevron {
      transition: transform 200ms ease;
    }
    .vs-chevron--open { transform: rotate(180deg); }

    /* Toast */
    .vs-toast {
      position: absolute;
      bottom: 100%;
      right: 0;
      margin-bottom: 10px;
      background: rgba(8, 8, 8, 0.95);
      border: 1px solid rgba(255, 216, 169, 0.20);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 12px;
      color: #A1A1B5;
      white-space: nowrap;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
      animation: toastIn 0.15s ease;
    }

    @keyframes toastIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class VersionSwitcherComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private tourService = inject(TourService);
  private cdr = inject(ChangeDetectorRef);

  open = signal(false);
  isVisible = signal(false);
  toastVisible = signal(false);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private routeSub!: Subscription;

  ngOnInit(): void {
    this.routeSub = this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      startWith(null),
    ).subscribe(() => {
      const url = this.router.url;
      this.isVisible.set(url === '/dashboard' || url === '/');
      if (!this.isVisible()) this.open.set(false);
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  toggleOpen(): void {
    this.open.set(!this.open());
  }

  onOpenTour(): void {
    this.open.set(false);
    this.tourService.openTour();
  }

  onPersonalClick(): void {
    this.open.set(false);
    this.router.navigate(['/dashboard']);
  }

  onEmpresarialClick(): void {
    this.open.set(false);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastVisible.set(true);
    this.toastTimer = setTimeout(() => {
      this.toastVisible.set(false);
      this.cdr.markForCheck();
    }, 3000);
  }
}
