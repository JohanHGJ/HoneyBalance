import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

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
  template: `
    <aside
      [class.collapsed]="collapsed()"
      class="sidebar"
    >
      <!-- Logo Header -->
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <div class="logo-icon">
            <svg class="w-8 h-8 text-[#FFD8A9]" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"
              />
            </svg>
          </div>
          @if (!collapsed()) {
          <span class="logo-text">HoneyBalance</span>
          }
        </div>

        <!-- Toggle Button -->
        <button
          (click)="toggleCollapse()"
          class="sidebar-toggle"
          [attr.aria-label]="collapsed() ? 'Expandir sidebar' : 'Colapsar sidebar'"
        >
          <svg
            class="w-5 h-5"
            [class.rotate-180]="collapsed()"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 19l-7-7 7-7"
            ></path>
          </svg>
        </button>
      </div>

      <!-- Navigation Items -->
      <nav class="sidebar-nav">
        @for (item of items(); track item.id) {
        <a
          [routerLink]="item.route"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
          class="sidebar-item"
          [attr.title]="collapsed() ? item.label : null"
        >
          <div class="sidebar-item-icon">
            <i [class]="'lucide-' + item.icon"></i>
          </div>
          @if (!collapsed()) {
          <span class="sidebar-item-label">{{ item.label }}</span>
          } @if (!collapsed() && item.badge) {
          <span class="sidebar-item-badge">{{ item.badge }}</span>
          }
        </a>
        }
      </nav>

      <!-- Footer Actions -->
      <div class="sidebar-footer">
        <button
          (click)="onLogout.emit()"
          class="sidebar-item sidebar-logout"
          [attr.title]="collapsed() ? 'Cerrar sesión' : null"
        >
          <div class="sidebar-item-icon">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
  `,
  styleUrl: './dashboard-sidebar.component.scss',
})
export class DashboardSidebarComponent {
  collapsed = input<boolean>(false);
  items = input<SidebarItem[]>([]);
  
  onToggle = output<boolean>();
  onLogout = output<void>();

  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
  }
}
