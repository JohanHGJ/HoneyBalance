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
    label: 'Analíticas',
    icon: 'M18 20V10M12 20V4M6 20v-6',
    route: '/admin/analiticas',
  },
];

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'alEscape()' },
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './admin-sidebar.component.html',
  styleUrl: './admin-sidebar.component.scss',
})
export class AdminSidebarComponent {
  collapsed = input<boolean>(false);
  onToggle = output<boolean>();
  /** En móvil la barra es un panel que se abre sobre el contenido. */
  abiertoMovil = input<boolean>(false);
  cerrarMovil = output<void>();

  navPrincipal = NAV_PRINCIPAL;
  navSistema = NAV_SISTEMA;
  authService = inject(AuthService);

  toggleCollapse(): void {
    this.onToggle.emit(!this.collapsed());
  }

  /** Elegir un destino cierra el panel; pulsar en un hueco de la barra, no. */
  alPulsar(evento: Event): void {
    if ((evento.target as HTMLElement).closest('a')) this.cerrarMovil.emit();
  }

  alEscape(): void {
    if (this.abiertoMovil()) this.cerrarMovil.emit();
  }
}
