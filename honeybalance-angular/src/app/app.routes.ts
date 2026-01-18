import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    canActivate: [authGuard],
  },
  {
    // Ruta del módulo de Transacciones - gestión de ingresos y gastos
    path: 'dashboard/transacciones',
    loadComponent: () =>
      import('./features/transacciones/transacciones.component').then(
        (m) => m.TransaccionesComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/metas',
    loadComponent: () => import('./features/metas/metas.component').then((m) => m.MetasComponent),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/templates',
    loadComponent: () =>
      import('./features/templates/templates.component').then((m) => m.TemplatesComponent),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
    canActivate: [authGuard],
  },
  // Ruta por defecto - redirigir a home
  {
    path: 'dashboard/settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
