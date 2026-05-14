import { Routes } from '@angular/router';
import { AdminComponent } from './admin.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/admin-overview/admin-overview.component').then(
            (m) => m.AdminOverviewComponent,
          ),
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./pages/admin-usuarios/admin-usuarios.component').then(
            (m) => m.AdminUsuariosComponent,
          ),
      },
      {
        path: 'roles',
        loadComponent: () =>
          import('./pages/admin-roles/admin-roles.component').then(
            (m) => m.AdminRolesComponent,
          ),
      },
      {
        path: 'analiticas',
        loadComponent: () =>
          import('./pages/admin-analiticas/admin-analiticas.component').then(
            (m) => m.AdminAnaliticasComponent,
          ),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
