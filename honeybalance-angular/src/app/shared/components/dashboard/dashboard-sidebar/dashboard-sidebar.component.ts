import { Component, input, output, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../logo/logo.component';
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
  imports: [CommonModule, RouterModule, LogoComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <aside [class.collapsed]="collapsed()" class="sidebar">
      <!-- Logo Header -->
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <div class="logo-icon">
            <app-logo className="w-11 h-11"></app-logo>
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

      <!-- Floating Toggle when collapsed -->
      @if (collapsed()) {
      <button (click)="toggleCollapse()" class="sidebar-toggle-fab" aria-label="Expandir sidebar">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 5l7 7-7 7"
          ></path>
        </svg>
      </button>
      }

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
            @if (item.id === 'overview' || item.icon === 'layout-dashboard') {
            <lottie-player
              src="/assets/animation/dashboard.json"
              background="transparent"
              speed="0.5"
              loop
              autoplay
              renderer="svg"
              style="width: 24px; height: 24px; display: block;"
            ></lottie-player>
            } @else if (item.id === 'transactions' || item.icon === 'receipt') {
            <lottie-player
              src="/assets/animation/transaction.json"
              background="transparent"
              speed="0.5"
              loop
              autoplay
              renderer="svg"
              style="width: 24px; height: 24px; display: block;"
            ></lottie-player>
            } @else if (item.id === 'goals' || item.icon === 'target') {
            <lottie-player
              src="/assets/animation/goals.json"
              background="transparent"
              speed="0.5"
              loop
              autoplay
              renderer="svg"
              style="width: 24px; height: 24px; display: block;"
            ></lottie-player>
            } @else if (item.id === 'templates' || item.icon === 'file-text') {
            <lottie-player
              src="/assets/animation/templates.json"
              background="transparent"
              speed="0.5"
              loop
              autoplay
              renderer="svg"
              style="width: 24px; height: 24px; display: block;"
            ></lottie-player>
            } @else if (item.id === 'settings' || item.icon === 'settings') {
            <lottie-player
              src="/assets/animation/config.json"
              background="transparent"
              speed="0.5"
              loop
              autoplay
              renderer="svg"
              style="width: 24px; height: 24px; display: block;"
            ></lottie-player>
            } @else {
            <i [class]="'lucide-' + item.icon"></i>
            }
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
