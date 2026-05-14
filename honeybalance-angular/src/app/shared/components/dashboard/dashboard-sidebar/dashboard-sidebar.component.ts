import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

export interface SidebarItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  badge?: number;
}

@Component({
  selector: 'app-dashboard-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="sidebar-host">
      <!-- Mobile overlay: visible solo cuando está expandido en pantallas pequeñas -->
      @if (!collapsed()) {
        <div class="sidebar-overlay" (click)="toggleCollapse()"></div>
      }

      <aside [class.collapsed]="collapsed()" class="sidebar">
        <!-- Botón toggle chevron — el ÚNICO que modifica el estado del sidebar -->
        <button
          class="sidebar-toggle-btn"
          (click)="toggleCollapse()"
          [attr.aria-label]="collapsed() ? 'Expandir sidebar' : 'Colapsar sidebar'"
        >
          @if (collapsed()) {
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              ></path>
            </svg>
          } @else {
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 19l-7-7 7-7"
              ></path>
            </svg>
          }
        </button>

        <!-- Navegación — los clicks SOLO cambian la sección, nunca el sidebar -->
        <nav class="sidebar-nav">
          @if (!collapsed()) {
            <span class="sidebar-section-label">Mi vida financiera</span>
          }
          <div
            [class]="collapsed() ? 'items-container items-container--collapsed' : 'items-container'"
          >
            @for (item of items(); track item.id) {
              <a
                [routerLink]="item.route"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: true }"
                class="sidebar-item"
                [class.sidebar-item--collapsed]="collapsed()"
                [attr.title]="collapsed() ? item.label : null"
                [attr.data-tour]="'nav-' + item.id"
              >
                <div class="sidebar-item-icon">
                  <span
                    class="hb-sidebar-icon"
                    [style.--hb-mask]="getIconMask(item)"
                    aria-hidden="true"
                  ></span>
                </div>

                @if (!collapsed()) {
                  <span class="sidebar-item-label">{{ item.label }}</span>
                }
                @if (!collapsed() && item.badge) {
                  <span class="sidebar-item-badge">{{ item.badge }}</span>
                }
                @if (!collapsed()) {
                  <span class="sidebar-item-dot" aria-hidden="true"></span>
                }
              </a>
            }
          </div>
        </nav>

        <!-- Footer: cerrar sesión -->
        <div class="sidebar-footer">
          <button
            (click)="onLogout.emit()"
            class="sidebar-item sidebar-logout"
            [class.sidebar-item--collapsed]="collapsed()"
            [attr.title]="collapsed() ? 'Cerrar sesión' : null"
          >
            <div class="sidebar-item-icon">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                ></path>
              </svg>
            </div>
            @if (!collapsed()) {
              <span class="sidebar-item-label">Cerrar Sesión</span>
            }
          </button>
        </div>
      </aside>
    </div>
  `,
  styleUrl: './dashboard-sidebar.component.scss',
  styles: [
    `
      .hb-sidebar-icon {
        width: 20px;
        height: 20px;
        display: block;
        background-color: currentColor;
        -webkit-mask-image: var(--hb-mask);
        mask-image: var(--hb-mask);
        -webkit-mask-repeat: no-repeat;
        mask-repeat: no-repeat;
        -webkit-mask-position: center;
        mask-position: center;
        -webkit-mask-size: contain;
        mask-size: contain;
      }
    `,
  ],
})
export class DashboardSidebarComponent {
  collapsed = input<boolean>(false);
  items = input<SidebarItem[]>([]);

  onToggle = output<boolean>();
  onLogout = output<void>();

  getIconMask(item: SidebarItem): string {
    if (item.id === 'settings' || item.icon === 'settings') return "url('/assets/icons/settings.svg')";
    if (item.id === 'goals' || item.icon === 'target') return "url('/assets/icons/piggy-bank.svg')";
    if (item.id === 'overview' || item.icon === 'layout-dashboard')
      return "url('/assets/icons/dashboard.svg')";
    if (item.id === 'transactions' || item.icon === 'receipt') return "url('/assets/icons/bills.svg')";
    if (item.id === 'entornos' || item.icon === 'compass') return "url('/assets/icons/environments.svg')";
    if (item.id === 'admin' || item.icon === 'shield')
      return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/%3E%3C/svg%3E\")";

    // Fallback visual consistente (mismo tamaño/color)
    return "radial-gradient(circle at center, #000 0 35%, transparent 36% 100%)";
  }

  // El ÚNICO método que modifica el estado del sidebar
  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
    // ⛔ NO emite sectionChange — REGLA CRÍTICA
  }
}
