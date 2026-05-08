import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { EmpresaSidebarComponent } from './components/empresa-sidebar/empresa-sidebar.component';
import { VersionSwitcherComponent } from '../../shared/components/version-switcher/version-switcher.component';

@Component({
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
      <app-empresa-sidebar />
      <main class="empresa-main">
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
        margin-left: 240px;
        padding-top: 64px;
        min-height: 100vh;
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
export class EmpresaComponent {}
