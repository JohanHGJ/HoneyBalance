import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/auth.models';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { fadeInUp } from '../../shared/animations';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { trigger, transition, style, animate } from '@angular/animations';
import { MiResumenComponent } from './components/mi-resumen/mi-resumen.component';
import { VersionSwitcherComponent } from '../../shared/components/version-switcher/version-switcher.component';
import { OnboardingBannerComponent } from '../onboarding/onboarding-banner.component';
import { OnboardingService } from '../onboarding/onboarding.service';
import { TourOverlayComponent } from '../onboarding/tour-overlay.component';
import { TourService } from '../onboarding/tour.service';

const contentFade = trigger('contentFade', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(10px)' }),
    animate('350ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [animate('1ms', style({ opacity: 1 }))]),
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
    MiResumenComponent,
    VersionSwitcherComponent,
    OnboardingBannerComponent,
    TourOverlayComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  animations: [fadeInUp, contentFade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private configService = inject(ConfiguracionesUsuarioService);
  private layoutState = inject(LayoutStateService);
  private destroyRef = inject(DestroyRef);
  private onboardingService = inject(OnboardingService);
  private tourService = inject(TourService);

  user = signal<User | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;
  userAvatar = signal<string | null>(null);

  private readonly BASE_SIDEBAR_ITEMS: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos', icon: 'receipt', route: '/dashboard/transacciones' },
    { id: 'goals', label: 'Ahorro', icon: 'target', route: '/dashboard/ahorro' },
    { id: 'entornos', label: 'Entornos', icon: 'compass', route: '/dashboard/entornos' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  private readonly ADMIN_SIDEBAR_ITEM: SidebarItem = {
    id: 'admin', label: 'Admin', icon: 'shield', route: '/admin',
  };

  sidebarItems = computed<SidebarItem[]>(() => {
    const u = this.user() as any;
    return u?.rol === 'SuperAdmin' || u?.rol === 'Administrador'
      ? [...this.BASE_SIDEBAR_ITEMS, this.ADMIN_SIDEBAR_ITEM]
      : this.BASE_SIDEBAR_ITEMS;
  });

  ngOnInit(): void {
    this.authService.getUser().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (user: any) => {
        this.user.set(user);
        if (!user) this.router.navigate(['/']);
      },
      error: () => this.router.navigate(['/']),
    });

    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) this.userAvatar.set(savedAvatar);

    this.tourService.start();
  }

  onSidebarToggle(collapsed: boolean): void {
    this.layoutState.toggle(collapsed);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  }

  reabrirOnboarding(): void { this.tourService.restartTour(); }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
}
