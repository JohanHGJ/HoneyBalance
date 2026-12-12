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
  templateUrl: './dashboard-sidebar.component.html',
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
    // NO emite sectionChange — REGLA CRÍTICA
  }
}
