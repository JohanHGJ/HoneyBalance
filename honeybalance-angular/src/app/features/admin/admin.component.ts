import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { AdminSidebarComponent } from './components/admin-sidebar/admin-sidebar.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-admin',
  standalone: true,
  imports: [RouterOutlet, DashboardHeaderComponent, AdminSidebarComponent],
  template: `
    <div class="admin-layout">
      <app-dashboard-header moduleLabel="Administración" [hideActionButtons]="true" />
      <app-admin-sidebar
        [collapsed]="sidebarCollapsed()"
        (onToggle)="onSidebarToggle($event)"
      />
      <main class="admin-main" [class.collapsed]="sidebarCollapsed()">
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
        margin-left: 15rem;
        padding-top: 64px;
        min-height: 100vh;
        transition: margin-left 320ms cubic-bezier(0.4, 0, 0.2, 1);

        &.collapsed {
          margin-left: 4.5rem;
        }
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
export class AdminComponent {
  sidebarCollapsed = signal(false);

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }
}
