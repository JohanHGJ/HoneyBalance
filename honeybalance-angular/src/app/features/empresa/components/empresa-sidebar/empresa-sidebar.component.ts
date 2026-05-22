import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

const NAV_PRINCIPAL: NavItem[] = [
  {
    label: 'Dashboard',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    route: '/empresa',
  },
  { label: 'Ingresos', icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6', route: '/empresa/ingresos' },
  { label: 'Gastos', icon: 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6', route: '/empresa/gastos' },
  {
    label: 'Flujo de Caja',
    icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
    route: '/empresa/flujo-caja',
  },
];

const NAV_GESTION: NavItem[] = [
  {
    label: 'Cuentas',
    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    route: '/empresa/cuentas',
  },
  {
    label: 'Facturación',
    icon: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
    route: '/empresa/facturacion',
  },
  {
    label: 'Reportes',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    route: '/empresa/reportes',
  },
  {
    label: 'Entornos',
    icon: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    route: '/empresa/entornos',
  },
  {
    label: 'Admin',
    icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    route: '/admin',
  },
];

const CONFIG_ITEM: NavItem = {
  label: 'Configuración',
  icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z',
  route: '/empresa/configuracion',
};

@Component({
  selector: 'app-empresa-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside [class.collapsed]="collapsed()" class="empresa-sidebar">
      <!-- Botón toggle -->
      <button
        class="empresa-toggle-btn"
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

      <nav class="empresa-sidebar__nav">
        <!-- Principal -->
        <div class="empresa-sidebar__group">
          @if (!collapsed()) {
            <span class="empresa-sidebar__group-label">Principal</span>
          }
          <div [class]="collapsed() ? 'empresa-nav-items empresa-nav-items--collapsed' : 'empresa-nav-items'">
            @for (item of navPrincipal; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="empresa-nav-item--active"
                [routerLinkActiveOptions]="{ exact: item.route === '/empresa' }"
                class="empresa-nav-item"
                [class.empresa-nav-item--collapsed]="collapsed()"
                [attr.title]="collapsed() ? item.label : null"
              >
                <svg
                  class="empresa-nav-item__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.75" 
                >
                  <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                @if (!collapsed()) {
                  <span class="empresa-nav-item__label">{{ item.label }}</span>
                  <span class="empresa-nav-item__dot"></span>
                }
              </a>
            }
          </div>
        </div>

        <!-- Gestión -->
        <div class="empresa-sidebar__group empresa-sidebar__group--gestion">
          @if (!collapsed()) {
            <span class="empresa-sidebar__group-label">Gestión</span>
          }
          <div [class]="collapsed() ? 'empresa-nav-items empresa-nav-items--collapsed' : 'empresa-nav-items'">
            @for (item of navGestion; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="empresa-nav-item--active"
                class="empresa-nav-item"
                [class.empresa-nav-item--collapsed]="collapsed()"
                [attr.title]="collapsed() ? item.label : null"
              >
                <svg
                  class="empresa-nav-item__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.75"
                >
                  <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                @if (!collapsed()) {
                  <span class="empresa-nav-item__label">{{ item.label }}</span>
                  <span class="empresa-nav-item__dot"></span>
                }
              </a>
            }
          </div>
        </div>
      </nav>

      <!-- Bottom -->
      <div class="empresa-sidebar__bottom">
        <a
          [routerLink]="configItem.route"
          routerLinkActive="empresa-nav-item--active"
          class="empresa-nav-item empresa-nav-item--config"
          [class.empresa-nav-item--collapsed]="collapsed()"
          [attr.title]="collapsed() ? configItem.label : null"
        >
          <svg
            class="empresa-nav-item__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
          >
            <path [attr.d]="configItem.icon" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          @if (!collapsed()) {
            <span class="empresa-nav-item__label">{{ configItem.label }}</span>
            <span class="empresa-nav-item__dot"></span>
          }
        </a>
        <a
          routerLink="/dashboard"
          class="empresa-sidebar__switch-link"
          [class.empresa-sidebar__switch-link--collapsed]="collapsed()"
          [attr.title]="collapsed() ? 'Modo Personal' : null"
        >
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
          @if (!collapsed()) {
            Modo Personal
          }
        </a>
      </div>
    </aside>
  `,
  styles: [
    `
      $dur: 320ms;

      .empresa-sidebar {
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

      /* Botón toggle circular — igual al sidebar personal */
      .empresa-toggle-btn {
        position: absolute;
        right: -14px;
        top: 50%;
        transform: translateY(-50%);
        z-index: 110;
        width: 1.75rem;
        height: 1.75rem;
        border-radius: 50%;
        border: 1.5px solid rgba(var(--hb-e-primary-rgb, 245 158 11), 0.50);
        background: var(--hb-toggle-btn-bg, #0D0D0D);
        color: var(--hb-e-primary, #f59e0b);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: box-shadow $dur ease, transform 150ms ease, background 150ms ease;
        box-shadow:
          0 0 14px rgba(var(--hb-e-primary-rgb, 245 158 11), 0.18),
          0 2px 10px rgba(0, 0, 0, 0.30);
        flex-shrink: 0;

        &:hover {
          box-shadow:
            0 0 20px rgba(var(--hb-e-primary-rgb, 245 158 11), 0.35),
            0 2px 12px rgba(0, 0, 0, 0.40);
          transform: translateY(-50%) scale(1.15);
        }

        &:active {
          transform: translateY(-50%) scale(0.88);
        }

        &:focus-visible {
          outline: 2px solid rgba(var(--hb-e-primary-rgb, 245 158 11), 0.50);
          outline-offset: 2px;
        }
      }

      .empresa-sidebar__nav {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 0.875rem 0.75rem;
        display: flex;
        flex-direction: column;
        scrollbar-width: thin;
        scrollbar-color: var(--hb-scrollbar-thumb, rgba(245, 158, 11, 0.25)) transparent;

        &::-webkit-scrollbar { width: 5px; }
        &::-webkit-scrollbar-track { background: transparent; }
        &::-webkit-scrollbar-thumb {
          background: rgba(245, 158, 11, 0.25);
          border-radius: 99px;
        }
      }

      .empresa-sidebar__group {
        margin-bottom: 0.25rem;
      }
      .empresa-sidebar__group--gestion {
        margin-top: 1rem;
      }

      .empresa-sidebar__group-label {
        display: block;
        color: var(--hb-e-text-muted);
        font-size: 0.625rem;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        padding: 0.25rem 0.75rem 0.5rem;
        white-space: nowrap;
        overflow: hidden;
      }

      .empresa-nav-items {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;

        &--collapsed {
          align-items: center;
        }
      }

      .empresa-nav-item {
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
        color: var(--hb-e-text-sec);
        text-decoration: none;
        white-space: nowrap;
        overflow: hidden;

        &:hover {
          background: rgba(var(--hb-e-primary-rgb), 0.1);
          border-color: rgba(var(--hb-e-primary-rgb), 0.2);
          color: var(--hb-e-primary);
        }

        &--active {
          background: var(--hb-e-primary-dim) !important;
          border-color: var(--hb-e-card-border-hover) !important;
          color: var(--hb-e-primary) !important;
          font-weight: 600 !important;

          .empresa-nav-item__dot {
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

      .empresa-nav-item__icon {
        width: 1.0625rem;
        height: 1.0625rem;
        flex-shrink: 0;
      }

      .empresa-nav-item__label {
        flex: 1;
        font-size: 0.875rem;
        font-weight: 400;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: opacity 220ms ease;
      }

      .empresa-nav-item__dot {
        display: none;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--hb-e-primary);
        margin-left: auto;
        flex-shrink: 0;
      }

      .empresa-sidebar__bottom {
        padding: 0.75rem 0.75rem 1rem;
        border-top: 1px solid var(--hb-e-border);
        flex-shrink: 0;
      }

      .empresa-sidebar__switch-link {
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

        &--collapsed {
          width: 2.75rem;
          height: 2.75rem;
          padding: 0;
          justify-content: center;
          gap: 0;
          border-color: transparent;
        }
      }
    `,
  ],
})
export class EmpresaSidebarComponent {
  collapsed = input<boolean>(false);
  onToggle = output<boolean>();

  navPrincipal = NAV_PRINCIPAL;
  navGestion = NAV_GESTION;
  configItem = CONFIG_ITEM;

  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
  }
}
