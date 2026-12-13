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
    label: 'Terceros',
    icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
    route: '/empresa/terceros',
  },
  {
    label: 'Impuestos',
    icon: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
    route: '/empresa/impuestos',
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
  host: { '(document:keydown.escape)': 'alEscape()' },
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './empresa-sidebar.component.html',
  styleUrl: './empresa-sidebar.component.scss',
})
export class EmpresaSidebarComponent {
  collapsed = input<boolean>(false);
  onToggle = output<boolean>();
  /** En móvil la barra es un panel que se abre sobre el contenido. */
  abiertoMovil = input<boolean>(false);
  cerrarMovil = output<void>();

  navPrincipal = NAV_PRINCIPAL;
  navGestion = NAV_GESTION;
  configItem = CONFIG_ITEM;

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
