import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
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
];

const CONFIG_ITEM: NavItem = {
  label: 'Configuración',
  icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z',
  route: '/empresa/configuracion',
};

@Component({
  selector: 'app-empresa-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="empresa-sidebar">
      <!-- Logo -->
      <div class="empresa-sidebar__logo">
        <div class="empresa-sidebar__logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div>
          <div class="empresa-sidebar__logo-name">HoneyBalance</div>
          <div class="empresa-sidebar__logo-mode">Empresarial</div>
        </div>
      </div>

      <nav class="empresa-sidebar__nav">
        <!-- Principal -->
        <div class="empresa-sidebar__group">
          <span class="empresa-sidebar__group-label">Principal</span>
          @for (item of navPrincipal; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="empresa-nav-item--active"
              [routerLinkActiveOptions]="{ exact: item.route === '/empresa' }"
              class="empresa-nav-item"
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
              <span>{{ item.label }}</span>
              <span class="empresa-nav-item__dot"></span>
            </a>
          }
        </div>

        <!-- Gestión -->
        <div class="empresa-sidebar__group empresa-sidebar__group--gestion">
          <span class="empresa-sidebar__group-label">Gestión</span>
          @for (item of navGestion; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="empresa-nav-item--active"
              class="empresa-nav-item"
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
              <span>{{ item.label }}</span>
              <span class="empresa-nav-item__dot"></span>
            </a>
          }
        </div>
      </nav>

      <!-- Bottom -->
      <div class="empresa-sidebar__bottom">
        <a
          [routerLink]="configItem.route"
          routerLinkActive="empresa-nav-item--active"
          class="empresa-nav-item empresa-nav-item--config"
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
          <span>{{ configItem.label }}</span>
          <span class="empresa-nav-item__dot"></span>
        </a>
        <a routerLink="/dashboard" class="empresa-sidebar__switch-link">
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
      </div>
    </aside>
  `,
  styles: [
    `
      .empresa-sidebar {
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

      .empresa-sidebar__logo {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 20px 16px 16px;
        border-bottom: 1px solid var(--hb-e-border);
        flex-shrink: 0;
      }

      .empresa-sidebar__logo-icon {
        width: 32px;
        height: 32px;
        border-radius: 9px;
        background: linear-gradient(135deg, #f59e0b, #f97316);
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

      .empresa-sidebar__logo-name {
        color: var(--hb-e-text);
        font-size: 15px;
        font-weight: 700;
        line-height: 1;
        font-family: 'Inter', sans-serif;
      }

      .empresa-sidebar__logo-mode {
        color: var(--hb-e-text-muted);
        font-size: 10px;
        font-weight: 500;
        margin-top: 2px;
        font-family: 'Inter', sans-serif;
      }

      .empresa-sidebar__nav {
        flex: 1;
        padding: 14px 12px;
        display: flex;
        flex-direction: column;
      }

      .empresa-sidebar__group {
        margin-bottom: 4px;
      }
      .empresa-sidebar__group--gestion {
        margin-top: 16px;
      }

      .empresa-sidebar__group-label {
        display: block;
        color: var(--hb-e-text-muted);
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        padding: 4px 12px 8px;
        font-family: 'Inter', sans-serif;
      }

      .empresa-nav-item {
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
        color: var(--hb-e-text-sec);
        text-decoration: none;
        font-size: 14px;
        font-weight: 400;
        font-family: 'Inter', sans-serif;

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
        }

        &--active .empresa-nav-item__dot {
          display: block;
        }
      }

      .empresa-nav-item__icon {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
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
        padding: 12px 12px 16px;
        border-top: 1px solid var(--hb-e-border);
      }

      .empresa-sidebar__switch-link {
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
      }
    `,
  ],
})
export class EmpresaSidebarComponent {
  navPrincipal = NAV_PRINCIPAL;
  navGestion = NAV_GESTION;
  configItem = CONFIG_ITEM;
}
