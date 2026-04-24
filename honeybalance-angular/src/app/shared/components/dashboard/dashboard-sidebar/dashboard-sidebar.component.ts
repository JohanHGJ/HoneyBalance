import { Component, input, output, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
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
  imports: [CommonModule, RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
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
                  @if (item.id === 'overview' || item.icon === 'layout-dashboard') {
                    <lottie-player
                      src="/assets/animation/dashboard.json"
                      background="transparent"
                      speed="0.5"
                      loop
                      autoplay
                      renderer="svg"
                      style="width:20px;height:20px;display:block;"
                    ></lottie-player>
                  } @else if (item.id === 'transactions' || item.icon === 'receipt') {
                    <lottie-player
                      src="/assets/animation/transaction.json"
                      background="transparent"
                      speed="0.5"
                      loop
                      autoplay
                      renderer="svg"
                      style="width:20px;height:20px;display:block;"
                    ></lottie-player>
                  } @else if (item.id === 'goals' || item.icon === 'target') {
                    <lottie-player
                      src="/assets/animation/goals.json"
                      background="transparent"
                      speed="0.5"
                      loop
                      autoplay
                      renderer="svg"
                      style="width:20px;height:20px;display:block;"
                    ></lottie-player>
                  } @else if (item.id === 'entornos' || item.icon === 'compass') {
                    <lottie-player
                      src="/assets/animation/Loading.json"
                      background="transparent"
                      speed="0.5"
                      loop
                      autoplay
                      renderer="svg"
                      style="width:30px;height:30px;display:block;"
                    ></lottie-player>
                  } @else if (item.id === 'settings' || item.icon === 'settings') {
                    <lottie-player
                      src="/assets/animation/config.json"
                      background="transparent"
                      speed="0.5"
                      loop
                      autoplay
                      renderer="svg"
                      style="width:20px;height:20px;display:block;"
                    ></lottie-player>
                  } @else {
                    <svg
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  }
                </div>

                @if (!collapsed()) {
                  <span class="sidebar-item-label">{{ item.label }}</span>
                }
                @if (!collapsed() && item.badge) {
                  <span class="sidebar-item-badge">{{ item.badge }}</span>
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
})
export class DashboardSidebarComponent {
  collapsed = input<boolean>(false);
  items = input<SidebarItem[]>([]);

  onToggle = output<boolean>();
  onLogout = output<void>();

  // El ÚNICO método que modifica el estado del sidebar
  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
    // ⛔ NO emite sectionChange — REGLA CRÍTICA
  }
}
