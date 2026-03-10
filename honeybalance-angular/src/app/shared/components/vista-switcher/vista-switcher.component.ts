import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

type Vista = 'empresarial' | 'personal';

@Component({
  selector: 'app-vista-switcher',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="switcher-container">
      <p class="switcher-label">Modo de vista</p>

      <div class="switcher-pill">
        <!-- Personal (activa) -->
        <a routerLink="/dashboard" class="switcher-option activo">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="8" r="4"/>
            <path d="M6 20v-1a6 6 0 0 1 12 0v1"/>
          </svg>
          Personal
        </a>

        <!-- Empresarial (próximamente) -->
        <button
          type="button"
          class="switcher-option proximamente"
          (click)="mostrarProximamente()"
          aria-label="Vista Empresarial — Próximamente"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2">
            <rect x="2" y="7" width="20" height="14" rx="2"/>
            <path d="M16 7V5a2 2 0 0 0-4 0v2M8 7V5a2 2 0 0 0-4 0v2"/>
          </svg>
          Empresarial
          <span class="badge-pronto">Pronto</span>
        </button>
      </div>

      @if (toastVisible) {
        <div class="switcher-toast" role="alert">
          🏢 La vista Empresarial estará disponible próximamente.
        </div>
      }
    </div>
  `,
  styles: [`
    .switcher-container {
      padding: 12px 10px 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      margin-top: auto;
    }

    .switcher-label {
      font-size: 10px;
      color: #4A4A4A;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin: 0 0 8px 2px;
    }

    .switcher-pill {
      display: flex;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 3px;
      gap: 2px;
    }

    .switcher-option {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 7px 8px;
      border-radius: 7px;
      font-size: 11px;
      color: #4A4A4A;
      text-decoration: none;
      cursor: pointer;
      border: none;
      background: transparent;
      transition: all 0.2s ease;
      position: relative;
      white-space: nowrap;
    }

    .switcher-option.activo {
      background: rgba(255, 216, 169, 0.12);
      color: #FFD8A9;
      border: 1px solid rgba(255, 216, 169, 0.20);
    }

    .switcher-option:not(.activo):not(.proximamente):hover {
      color: #A1A1B5;
      background: rgba(255, 255, 255, 0.04);
    }

    .switcher-option.proximamente {
      cursor: pointer;
      opacity: 0.55;
    }
    .switcher-option.proximamente:hover { opacity: 0.75; }

    .badge-pronto {
      position: absolute;
      top: -7px;
      right: -4px;
      background: #FFD8A9;
      color: #000;
      font-size: 7px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 10px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.5;
    }

    .switcher-toast {
      margin-top: 8px;
      background: rgba(255, 216, 169, 0.06);
      border: 1px solid rgba(255, 216, 169, 0.15);
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 11px;
      color: #A1A1B5;
      animation: toastIn 0.2s ease;
    }

    @keyframes toastIn {
      from { opacity: 0; transform: translateY(-4px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class VistaSwitcherComponent {
  private router = inject(Router);
  toastVisible = false;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  mostrarProximamente(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastVisible = true;
    this.toastTimer = setTimeout(() => { this.toastVisible = false; }, 3000);
  }
}
