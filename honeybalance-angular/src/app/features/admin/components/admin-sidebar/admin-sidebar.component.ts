import { Component, input, output, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';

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
  {
    label: 'Mensajes',
    icon: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
    route: '/admin/mensajes',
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
    <aside [class.collapsed]="collapsed()" class="admin-sidebar">
      <!-- Botón toggle -->
      <button
        class="admin-toggle-btn"
        (click)="toggleCollapse()"
        [attr.aria-label]="collapsed() ? 'Expandir sidebar' : 'Colapsar sidebar'"
      >
        @if (collapsed()) {
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        } @else {
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        }
      </button>

      <nav class="admin-sidebar__nav">
        <!-- Principal -->
        <div class="admin-sidebar__group">
          @if (!collapsed()) {
            <span class="admin-sidebar__group-label">Principal</span>
          }
          <div [class]="collapsed() ? 'admin-nav-items admin-nav-items--collapsed' : 'admin-nav-items'">
            @for (item of navPrincipal; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="admin-nav-item--active"
                [routerLinkActiveOptions]="{ exact: item.route === '/admin' }"
                class="admin-nav-item"
                [class.admin-nav-item--collapsed]="collapsed()"
                [attr.title]="collapsed() ? item.label : null"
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
                @if (!collapsed()) {
                  <span class="admin-nav-item__label">{{ item.label }}</span>
                  <span class="admin-nav-item__dot"></span>
                }
              </a>
            }
          </div>
        </div>

        <!-- Sistema -->
        <div class="admin-sidebar__group admin-sidebar__group--sistema">
          @if (!collapsed()) {
            <span class="admin-sidebar__group-label">Sistema</span>
          }
          <div [class]="collapsed() ? 'admin-nav-items admin-nav-items--collapsed' : 'admin-nav-items'">
            @for (item of navSistema; track item.route) {
              @if (item.route !== '/admin/roles' || authService.isSuperAdmin()) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="admin-nav-item--active"
                  class="admin-nav-item"
                  [class.admin-nav-item--collapsed]="collapsed()"
                  [attr.title]="collapsed() ? item.label : null"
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
                  @if (!collapsed()) {
                    <span class="admin-nav-item__label">{{ item.label }}</span>
                    <span class="admin-nav-item__dot"></span>
                  }
                </a>
              }
            }
          </div>
        </div>
      </nav>

      <!-- Bottom: solo visible para Administrador (no SuperAdmin) -->
      @if (!authService.isSuperAdmin()) {
        <div class="admin-sidebar__bottom">
          <a
            routerLink="/dashboard"
            class="admin-sidebar__switch-link"
            [class.admin-sidebar__switch-link--collapsed]="collapsed()"
            [attr.title]="collapsed() ? 'Modo Personal' : null"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="15" height="15">
              <path d="M4.5 12h15m0 0l-6-6m6 6l-6 6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            @if (!collapsed()) {
              Modo Personal
            }
          </a>
          <a
            routerLink="/empresa"
            class="admin-sidebar__switch-link admin-sidebar__switch-link--empresa"
            [class.admin-sidebar__switch-link--collapsed]="collapsed()"
            [attr.title]="collapsed() ? 'Modo Empresarial' : null"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="15" height="15">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            @if (!collapsed()) {
              Modo Empresarial
            }
          </a>
        </div>
      }
    </aside>
  `,
  styles: [
    `
      $dur: 320ms;

      .admin-sidebar {
        width: 15rem;
        min-width: 0;
        height: calc(100vh - 64px);
        position: fixed;
        left: 0;
        top: 64px;
        z-index: 100;
        display: flex;
        flex-direction: column;
        background: var(--hb-sidebar-bg);
        border-right: 1px solid var(--hb-sidebar-border);
        overflow: visible;
        will-change: width;
        transition: width $dur cubic-bezier(0.4, 0, 0.2, 1);

        &.collapsed {
          width: 4.5rem;
        }
      }

      /* Botón toggle circular — mismo patrón que personal y empresa */
      .admin-toggle-btn {
        position: absolute;
        right: -14px;
        top: 50%;
        transform: translateY(-50%);
        z-index: 110;
        width: 1.75rem;
        height: 1.75rem;
        border-radius: 50%;
        border: 1.5px solid rgba(139, 92, 246, 0.50);
        background: var(--hb-toggle-btn-bg, #0D0D0D);
        color: #8B5CF6;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: box-shadow $dur ease, transform 150ms ease, background 150ms ease;
        box-shadow:
          0 0 14px rgba(139, 92, 246, 0.18),
          0 2px 10px rgba(0, 0, 0, 0.30);
        flex-shrink: 0;

        &:hover {
          box-shadow:
            0 0 20px rgba(139, 92, 246, 0.35),
            0 2px 12px rgba(0, 0, 0, 0.40);
          transform: translateY(-50%) scale(1.15);
        }

        &:active {
          transform: translateY(-50%) scale(0.88);
        }

        &:focus-visible {
          outline: 2px solid rgba(139, 92, 246, 0.50);
          outline-offset: 2px;
        }
      }

      .admin-sidebar__nav {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 0.875rem 0.75rem;
        display: flex;
        flex-direction: column;
        scrollbar-width: thin;
        scrollbar-color: rgba(139, 92, 246, 0.25) transparent;

        &::-webkit-scrollbar { width: 5px; }
        &::-webkit-scrollbar-track { background: transparent; }
        &::-webkit-scrollbar-thumb {
          background: rgba(139, 92, 246, 0.25);
          border-radius: 99px;
        }
      }

      .admin-sidebar__group {
        margin-bottom: 0.25rem;
      }

      .admin-sidebar__group--sistema {
        margin-top: 1rem;
      }

      .admin-sidebar__group-label {
        display: block;
        color: var(--hb-text-muted);
        font-size: 0.625rem;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        padding: 0.25rem 0.75rem 0.5rem;
        white-space: nowrap;
        overflow: hidden;
      }

      .admin-nav-items {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;

        &--collapsed {
          align-items: center;
        }
      }

      .admin-nav-item {
        display: flex;
        align-items: center;
        gap: 0.625rem;
        width: 100%;
        padding: 0.625rem 0.75rem;
        border-radius: 0.625rem;
        margin-bottom: 0.125rem;
        cursor: pointer;
        transition: background $dur cubic-bezier(0.4, 0, 0.2, 1), border-color $dur ease, color $dur ease;
        background: transparent;
        border: 1px solid transparent;
        color: var(--hb-text-secondary);
        text-decoration: none;
        white-space: nowrap;
        overflow: hidden;

        &:hover {
          background: rgba(139, 92, 246, 0.08);
          border-color: rgba(139, 92, 246, 0.20);
          color: #8B5CF6;
        }

        &--active {
          background: rgba(139, 92, 246, 0.12) !important;
          border-color: rgba(139, 92, 246, 0.25) !important;
          color: #8B5CF6 !important;
          font-weight: 600 !important;

          .admin-nav-item__dot {
            display: block;
          }
        }

        &--collapsed {
          width: 2.75rem;
          height: 2.75rem;
          padding: 0;
          justify-content: center;
          gap: 0;
          margin-bottom: 0.125rem;
        }
      }

      .admin-nav-item__icon {
        width: 1.0625rem;
        height: 1.0625rem;
        flex-shrink: 0;
      }

      .admin-nav-item__label {
        flex: 1;
        font-size: 0.875rem;
        font-weight: 400;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: opacity 220ms ease;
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
        padding: 0.75rem 0.75rem 1rem;
        border-top: 1px solid var(--hb-border);
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        flex-shrink: 0;
      }

      .admin-sidebar__switch-link {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5625rem 0.75rem;
        border-radius: 0.625rem;
        border: 1px solid var(--hb-border);
        color: var(--hb-text-muted);
        text-decoration: none;
        font-size: 0.8125rem;
        transition: all 150ms ease;
        white-space: nowrap;
        overflow: hidden;

        &:hover {
          background: var(--hb-primary-subtle);
          border-color: rgba(var(--hb-primary-rgb), 0.35);
          color: var(--hb-primary);
        }

        &--empresa:hover {
          background: rgba(245, 158, 11, 0.06);
          border-color: rgba(245, 158, 11, 0.30);
          color: #f59e0b;
        }

        &--collapsed {
          width: 2.75rem;
          height: 2.75rem;
          padding: 0;
          justify-content: center;
          gap: 0;
          border-color: transparent;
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
  collapsed = input<boolean>(false);
  onToggle = output<boolean>();

  navPrincipal = NAV_PRINCIPAL;
  navSistema = NAV_SISTEMA;
  authService = inject(AuthService);

  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
  }
}
