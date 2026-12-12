import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { noAdminGuard } from './core/guards/no-admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'dashboard',
    data: { precargar: true },
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    canActivate: [authGuard, noAdminGuard],
  },
  {
    path: 'dashboard/transacciones',
    data: { precargar: true },
    loadComponent: () =>
      import('./features/transacciones/transacciones.component').then(
        (m) => m.TransaccionesComponent,
      ),
    canActivate: [authGuard, noAdminGuard],
  },
  {
    path: 'dashboard/ahorro',
    data: { precargar: true },
    loadComponent: () => import('./features/metas/metas.component').then((m) => m.MetasComponent),
    canActivate: [authGuard, noAdminGuard],
  },
  {
    path: 'dashboard/entornos',
    data: { precargar: true },
    loadComponent: () =>
      import('./features/entornos-personales/pages/entornos-hub/entornos-hub.component').then(
        (m) => m.EntornosHubComponent,
      ),
    canActivate: [authGuard, noAdminGuard],
    children: [
      {
        path: 'presupuesto',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/presupuesto-personal/presupuesto-personal.component').then(
            (m) => m.PresupuestoPersonalComponent,
          ),
      },
      {
        path: 'ahorro-meta',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/ahorro-meta/ahorro-meta.component').then(
            (m) => m.AhorroMetaComponent,
          ),
      },
      {
        path: 'deudas',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/deudas-personales/deudas-personales.component').then(
            (m) => m.DeudasPersonalesComponent,
          ),
      },
      {
        path: 'gastos-hormiga',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/gastos-hormiga/gastos-hormiga.component').then(
            (m) => m.GastosHormigaComponent,
          ),
      },
      {
        path: 'fondo-emergencia',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/fondo-emergencia/fondo-emergencia.component').then(
            (m) => m.FondoEmergenciaComponent,
          ),
      },
      {
        path: 'suscripciones',
        loadComponent: () =>
          import('./features/entornos-personales/entornos/suscripciones/suscripciones.component').then(
            (m) => m.SuscripcionesComponent,
          ),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
  {
    path: 'dashboard/settings',
    data: { precargar: true },
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
    canActivate: [authGuard, noAdminGuard],
  },
  {
    path: 'empresa',
    canActivate: [authGuard, noAdminGuard],
    loadChildren: () =>
      import('./features/empresa/empresa.routes').then(m => m.EMPRESA_ROUTES),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
