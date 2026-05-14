import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

const NAV_PRINCIPAL: NavItem[] = [
  {
    label: 'Resumen',
    icon: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    route: '/admin',
  },
  {
    label: 'Usuarios',
    icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
    route: '/admin/usuarios',
  },
];

const NAV_SISTEMA: NavItem[] = [
  {
    label: 'Roles y Permisos',
    icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    route: '/admin/roles',
  },
  {
    label: 'Analíticas',
    icon: 'M18 20V10M12 20V4M6 20v-6',
    route: '/admin/analiticas',
  },
];

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="admin-sidebar">
      <!-- Logo -->
      <div class="admin-sidebar__logo">
        <div class="admin-sidebar__logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <div>
          <div class="admin-sidebar__logo-name">HoneyBalance</div>
          <div class="admin-sidebar__logo-mode">Administración</div>
        </div>
      </div>

      <nav class="admin-sidebar__nav">
        <!-- Principal -->
        <div class="admin-sidebar__group">
          <span class="admin-sidebar__group-label">Principal</span>
          @for (item of navPrincipal; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="admin-nav-item--active"
              [routerLinkActiveOptions]="{ exact: item.route === '/admin' }"
              class="admin-nav-item"
            >
              <svg
                class="admin-nav-item__icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
              >
                <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>{{ item.label }}</span>
              <span class="admin-nav-item__dot"></span>
            </a>
          }
        </div>

        <!-- Sistema -->
        <div class="admin-sidebar__group admin-sidebar__group--sistema">
          <span class="admin-sidebar__group-label">Sistema</span>
          @for (item of navSistema; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="admin-nav-item--active"
              class="admin-nav-item"
            >
              <svg
                class="admin-nav-item__icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
              >
                <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>{{ item.label }}</span>
              <span class="admin-nav-item__dot"></span>
            </a>
          }
        </div>
      </nav>

      <!-- Bottom -->
      <div class="admin-sidebar__bottom">
        <a routerLink="/dashboard" class="admin-sidebar__switch-link">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            width="15"
            height="15"
          >
            <path d="M4.5 12h15m0 0l-6-6m6 6l-6 6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Modo Personal
        </a>
        <a routerLink="/empresa" class="admin-sidebar__switch-link admin-sidebar__switch-link--empresa">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            width="15"
            height="15"
          >
            <path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Modo Empresarial
        </a>
      </div>
    </aside>
  `,
  styles: [
    `
      .admin-sidebar {
        width: 240px;
        min-width: 240px;
        height: calc(100vh - 64px);
        position: fixed;
        left: 0;
        top: 64px;
        z-index: 100;
        display: flex;
        flex-direction: column;
        background: var(--hb-sidebar-bg);
        border-right: 1px solid var(--hb-sidebar-border);
        overflow-y: auto;
      }

      .admin-sidebar__logo {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 20px 16px 16px;
        border-bottom: 1px solid var(--hb-border);
        flex-shrink: 0;
      }

      .admin-sidebar__logo-icon {
        width: 32px;
        height: 32px;
        border-radius: 9px;
        background: linear-gradient(135deg, #8B5CF6, #6366F1);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        flex-shrink: 0;

        svg {
          width: 16px;
          height: 16px;
        }
      }

      .admin-sidebar__logo-name {
        color: var(--hb-text);
        font-size: 15px;
        font-weight: 700;
        line-height: 1;
        font-family: 'Inter', sans-serif;
      }

      .admin-sidebar__logo-mode {
        color: var(--hb-text-muted);
        font-size: 10px;
        font-weight: 500;
        margin-top: 2px;
        font-family: 'Inter', sans-serif;
      }

      .admin-sidebar__nav {
        flex: 1;
        padding: 14px 12px;
        display: flex;
        flex-direction: column;
      }

      .admin-sidebar__group {
        margin-bottom: 4px;
      }

      .admin-sidebar__group--sistema {
        margin-top: 16px;
      }

      .admin-sidebar__group-label {
        display: block;
        color: var(--hb-text-muted);
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        padding: 4px 12px 8px;
        font-family: 'Inter', sans-serif;
      }

      .admin-nav-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        margin-bottom: 2px;
        cursor: pointer;
        transition: all 0.15s;
        background: transparent;
        border: 1px solid transparent;
        color: var(--hb-text-secondary);
        text-decoration: none;
        font-size: 14px;
        font-weight: 400;
        font-family: 'Inter', sans-serif;

        &:hover {
          background: rgba(139, 92, 246, 0.08);
          border-color: rgba(139, 92, 246, 0.2);
          color: #8B5CF6;
        }

        &--active {
          background: rgba(139, 92, 246, 0.12) !important;
          border-color: rgba(139, 92, 246, 0.25) !important;
          color: #8B5CF6 !important;
          font-weight: 600 !important;
        }

        &--active .admin-nav-item__dot {
          display: block;
        }
      }

      .admin-nav-item__icon {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
      }

      .admin-nav-item__dot {
        display: none;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #8B5CF6;
        margin-left: auto;
        flex-shrink: 0;
      }

      .admin-sidebar__bottom {
        padding: 12px 12px 16px;
        border-top: 1px solid var(--hb-border);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .admin-sidebar__switch-link {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid var(--hb-border);
        color: var(--hb-text-muted);
        text-decoration: none;
        font-size: 13px;
        font-family: 'Inter', sans-serif;
        transition: all 0.15s;

        &:hover {
          background: var(--hb-primary-subtle);
          border-color: rgba(var(--hb-primary-rgb), 0.35);
          color: var(--hb-primary);
        }

        &--empresa:hover {
          background: rgba(245, 158, 11, 0.06);
          border-color: rgba(245, 158, 11, 0.3);
          color: #f59e0b;
        }
      }

      @media (max-width: 768px) {
        .admin-sidebar {
          display: none;
        }
      }
    `,
  ],
})
export class AdminSidebarComponent {
  navPrincipal = NAV_PRINCIPAL;
  navSistema = NAV_SISTEMA;
}
