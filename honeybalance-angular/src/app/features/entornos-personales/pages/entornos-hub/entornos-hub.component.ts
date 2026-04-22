/**
 * @fileoverview Componente Hub de Entornos Personales
 * @description Vista principal que muestra la cuadricula de modulos financieros
 * y permite navegar a cada herramienta individual.
 */

import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ConfiguracionesUsuarioService } from '../../../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../../../core/services/toast.service';
import { LayoutStateService } from '../../../../core/services/layout-state.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { DashboardHeaderComponent } from '../../../../shared/components/dashboard-header/dashboard-header';
import { ModuloCardComponent } from '../../components/modulo-card/modulo-card.component';
import { EntornoStorageService } from '../../services/entorno-storage.service';
import { MODULOS } from '../../constants/modulos.constants';
import { ModuloClave } from '../../models/modulo-def.model';
import { staggerFade, fadeSlide } from '../../animations/entornos-animations';

@Component({
  selector: 'app-entornos-hub',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    ModuloCardComponent,
  ],
  templateUrl: './entornos-hub.component.html',
  styleUrl: './entornos-hub.component.scss',
  animations: [staggerFade, fadeSlide],
})
export class EntornosHubComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);
  private entornoStorage = inject(EntornoStorageService);
  private destroyRef = inject(DestroyRef);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  // -- Items del sidebar --
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos', icon: 'receipt', route: '/dashboard/transacciones' },
    { id: 'goals', label: 'Ahorro', icon: 'target', route: '/dashboard/ahorro' },
    { id: 'entornos', label: 'Entornos', icon: 'compass', route: '/dashboard/entornos' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  // -- Modulos --
  readonly MODULOS = MODULOS;

  moduloRutaActiva = signal<ModuloClave | null>(null);

  modulosActivos = computed(() =>
    this.MODULOS.filter((m) => m.activo).sort((a, b) => a.orden - b.orden),
  );

  modulosProximamente = computed(() =>
    this.MODULOS.filter((m) => !m.activo).sort((a, b) => a.orden - b.orden),
  );

  modulos = computed(() => [...this.modulosActivos(), ...this.modulosProximamente()]);

  // -- Lifecycle --

  ngOnInit(): void {
    this.authService.getUser().subscribe({
      next: (user: any) => {
        if (!user) {
          this.router.navigate(['/']);
        } else {
          this.user.set(user);
        }
      },
      error: () => {
        this.router.navigate(['/']);
      },
    });

    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }

    this.actualizarModuloDesdeRuta();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.actualizarModuloDesdeRuta());
  }

  // -- Sidebar / sesion --

  onSidebarToggle(collapsed: boolean): void {
    this.layoutState.toggle(collapsed);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.toast.success('Foto de perfil actualizada');
  }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
  onUserClick(): void {}

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  // -- Modulos --

  getBadge(clave: ModuloClave): number {
    return this.entornoStorage.obtenerRegistros(clave).length;
  }

  seleccionarModulo(clave: ModuloClave): void {
    this.router.navigate([clave], { relativeTo: this.route });
  }

  volverAlGrid(): void {
    this.router.navigate(['/dashboard/entornos']);
  }

  getModuloActivoNombre(): string {
    const clave = this.moduloRutaActiva();
    if (!clave) return '';
    const modulo = this.MODULOS.find((m) => m.clave === clave);
    return modulo?.nombre ?? 'Módulo';
  }

  private actualizarModuloDesdeRuta(): void {
    const childPath = this.route.firstChild?.snapshot.routeConfig?.path ?? null;
    if (!childPath) {
      this.moduloRutaActiva.set(null);
      return;
    }

    const existe = this.modulosActivos().some((m) => m.clave === childPath);
    this.moduloRutaActiva.set(existe ? (childPath as ModuloClave) : null);
  }
}
