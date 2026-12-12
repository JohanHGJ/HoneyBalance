import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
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
        [collapsed]="sidebarCollapsed()"
        (onToggle)="onSidebarToggle($event)"
      />
      <main class="empresa-main" [class.collapsed]="sidebarCollapsed()">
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

      @media (max-width: 768px) {
        .empresa-main {
          margin-left: 0;
        }
        .empresa-content {
          padding: 16px;
        }
      }
    `,
  ],
})
export class EmpresaComponent {
  sidebarCollapsed = signal(false);

  constructor() {
    inject(EmpresaStoreService).cargar();
  }

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }
}
