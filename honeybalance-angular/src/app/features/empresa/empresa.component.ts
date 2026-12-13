import { Component, DestroyRef, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { EmpresaSidebarComponent } from './components/empresa-sidebar/empresa-sidebar.component';
import { VersionSwitcherComponent } from '../../shared/components/version-switcher/version-switcher.component';
import { EmpresaStoreService } from './services/empresa-store.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-empresa',
  standalone: true,
  imports: [
    RouterOutlet,
    DashboardHeaderComponent,
    EmpresaSidebarComponent,
    VersionSwitcherComponent,
  ],
  template: `
    <div class="empresa-layout">
      <app-dashboard-header moduleLabel="Empresarial" />
      <app-empresa-sidebar
        [collapsed]="sidebarCollapsed() && !esMovil()"
        [abiertoMovil]="menuAbierto()"
        (onToggle)="onSidebarToggle($event)"
        (cerrarMovil)="menuAbierto.set(false)"
      />
      <main class="empresa-main" [class.collapsed]="sidebarCollapsed() && !esMovil()">
        <div class="empresa-menu-bar">
          <button
            type="button"
            class="empresa-menu-btn"
            aria-controls="empresa-sidebar"
            [attr.aria-expanded]="menuAbierto()"
            (click)="menuAbierto.set(!menuAbierto())"
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-width="2" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menú
          </button>
        </div>
        <div class="empresa-content">
          <router-outlet />
        </div>
      </main>
    </div>
    <app-version-switcher activeMode="empresarial" />
  `,
  styles: [
    `
      .empresa-layout {
        min-height: 100vh;
        background: var(--hb-bg, #000000);
        position: relative;
      }

      .empresa-main {
        margin-left: 15rem;
        padding-top: 64px;
        min-height: 100vh;
        transition: margin-left 320ms cubic-bezier(0.4, 0, 0.2, 1);

        &.collapsed {
          margin-left: 4.5rem;
        }
      }

      .empresa-content {
        padding: 32px;
        max-width: 1440px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 28px;
      }

      .empresa-menu-bar {
        display: none;
      }

      @media (max-width: 768px) {
        .empresa-main {
          margin-left: 0;
          min-width: 0;
        }
        .empresa-content {
          padding: 16px;
        }

        .empresa-menu-bar {
          display: flex;
          align-items: center;
          position: sticky;
          top: 64px;
          z-index: 60;
          padding: 2px 8px;
          background: var(--hb-bg, #000000);
          border-bottom: 1px solid var(--hb-sidebar-border);
        }

        .empresa-menu-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          min-height: 44px;
          padding: 0 12px 0 8px;
          background: transparent;
          border: none;
          border-radius: 10px;
          color: var(--hb-e-text-sec);
          font: 600 14px 'Inter', sans-serif;
          cursor: pointer;

          &:focus-visible {
            outline: 2px solid rgba(var(--hb-e-primary-rgb, 245 158 11), 0.5);
            outline-offset: -2px;
          }
        }

        /* Los campos por debajo de 16px hacen que iOS amplíe la página al enfocarlos. */
        .empresa-content ::ng-deep :is(input:not([type='checkbox']):not([type='radio']), select, textarea) {
          font-size: 16px !important;
        }
      }
    `,
  ],
})
export class EmpresaComponent {
  sidebarCollapsed = signal(false);
  menuAbierto = signal(false);
  esMovil = signal(false);

  constructor() {
    inject(EmpresaStoreService).cargar();

    if (typeof matchMedia === 'function') {
      const consulta = matchMedia('(max-width: 768px)');
      const alCambiar = () => this.esMovil.set(consulta.matches);
      alCambiar();
      consulta.addEventListener('change', alCambiar);
      inject(DestroyRef).onDestroy(() => consulta.removeEventListener('change', alCambiar));
    }
  }

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }
}
