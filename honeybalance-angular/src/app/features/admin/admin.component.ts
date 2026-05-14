import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { AdminSidebarComponent } from './components/admin-sidebar/admin-sidebar.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterOutlet, DashboardHeaderComponent, AdminSidebarComponent],
  template: `
    <div class="admin-layout">
      <app-dashboard-header moduleLabel="Administración" />
      <app-admin-sidebar />
      <main class="admin-main">
        <div class="admin-content">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styles: [
    `
      .admin-layout {
        min-height: 100vh;
        background: var(--hb-bg, #000000);
        position: relative;
      }

      .admin-main {
        margin-left: 240px;
        padding-top: 64px;
        min-height: 100vh;
      }

      .admin-content {
        padding: 32px;
        max-width: 1440px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 28px;
      }

      @media (max-width: 768px) {
        .admin-main {
          margin-left: 0;
        }
        .admin-content {
          padding: 16px;
        }
      }
    `,
  ],
})
export class AdminComponent {}
