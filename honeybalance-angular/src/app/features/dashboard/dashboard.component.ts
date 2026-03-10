import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/services/api.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { fadeInUp } from '../../shared/animations';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { FabComponent } from '../../shared/components/ui/fab/fab.component';
import { trigger, transition, style, animate } from '@angular/animations';
import { MiResumenComponent } from './components/mi-resumen/mi-resumen.component';
import { TourService } from './tour/tour.service';
import { TourOverlayComponent } from './tour/tour-overlay.component';
import { VersionSwitcherComponent } from '../../shared/components/version-switcher/version-switcher.component';

const contentFade = trigger('contentFade', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(10px)' }),
    animate('350ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [
    animate('1ms', style({ opacity: 1 })),
  ]),
  transition('* => *', [
    style({ opacity: 0, transform: 'translateY(8px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    FabComponent,
    MiResumenComponent,
    TourOverlayComponent,
    VersionSwitcherComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  animations: [fadeInUp, contentFade],
})
export class DashboardComponent implements OnInit {
  private authService  = inject(AuthService);
  private router       = inject(Router);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast        = inject(ToastService);
  private layoutState  = inject(LayoutStateService);
  private tourService  = inject(TourService);

  user             = signal<User | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;
  userAvatar       = signal<string | null>(null);
  fabMenuOpen      = signal<boolean>(false);

  sidebarItems: SidebarItem[] = [
    { id: 'overview',     label: 'Dashboard',      icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos',    icon: 'receipt',          route: '/dashboard/transacciones' },
    { id: 'templates',    label: 'Plantillas',     icon: 'file-text',        route: '/dashboard/templates' },
    { id: 'goals',        label: 'Metas',          icon: 'target',           route: '/dashboard/metas' },
    { id: 'settings',     label: 'Configuración',  icon: 'settings',         route: '/dashboard/settings' },
  ];

  ngOnInit(): void {
    this.authService.getUser().subscribe({
      next: (user: any) => {
        this.user.set(user);
        if (!user) this.router.navigate(['/']);
      },
      error: () => this.router.navigate(['/'])
    });

    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) this.userAvatar.set(savedAvatar);

    // Iniciar tour de bienvenida si es la primera visita
    this.tourService.checkFirstVisit();
  }

  onSidebarToggle(collapsed: boolean): void { this.layoutState.toggle(collapsed); }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.toast.success('Foto de perfil actualizada');
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
  onUserClick(): void { this.router.navigate(['/dashboard/settings']); }
  toggleFabMenu(): void { this.fabMenuOpen.set(!this.fabMenuOpen()); }

  onFabNavigate(id: string): void {
    switch (id) {
      case 'transaction': this.router.navigate(['/dashboard/transacciones']); break;
      case 'template':    this.router.navigate(['/dashboard/templates']);     break;
      case 'goal':        this.router.navigate(['/dashboard/metas']);         break;
      case 'report':      this.toast.info('Función de reportes próximamente'); break;
    }
  }
}
