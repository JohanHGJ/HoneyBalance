import { Routes } from '@angular/router';
import { EmpresaComponent } from './empresa.component';

export const EMPRESA_ROUTES: Routes = [
  {
    path: '',
    component: EmpresaComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/empresa-dashboard/empresa-dashboard.component').then(
            m => m.EmpresaDashboardComponent,
          ),
      },
      {
        path: 'ingresos',
        loadComponent: () =>
          import('./pages/empresa-ingresos/empresa-ingresos.component').then(
            m => m.EmpresaIngresosComponent,
          ),
      },
      {
        path: 'gastos',
        loadComponent: () =>
          import('./pages/empresa-gastos/empresa-gastos.component').then(
            m => m.EmpresaGastosComponent,
          ),
      },
      {
        path: 'flujo-caja',
        loadComponent: () =>
          import('./pages/empresa-flujo-caja/empresa-flujo-caja.component').then(
            m => m.EmpresaFlujoCajaComponent,
          ),
      },
      {
        path: 'cuentas',
        loadComponent: () =>
          import('./pages/empresa-cuentas/empresa-cuentas.component').then(
            m => m.EmpresaCuentasComponent,
          ),
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./pages/empresa-reportes/empresa-reportes.component').then(
            m => m.EmpresaReportesComponent,
          ),
      },
      {
        path: 'facturacion',
        loadComponent: () =>
          import('./pages/empresa-facturacion/empresa-facturacion.component').then(
            m => m.EmpresaFacturacionComponent,
          ),
      },
      {
        path: 'terceros',
        loadComponent: () =>
          import('./pages/empresa-terceros/empresa-terceros.component').then(
            m => m.EmpresaTercerosComponent,
          ),
      },
      {
        path: 'impuestos',
        loadComponent: () =>
          import('./pages/empresa-impuestos/empresa-impuestos.component').then(
            m => m.EmpresaImpuestosComponent,
          ),
      },
      {
        path: 'entornos',
        loadComponent: () =>
          import('./pages/empresa-entornos/empresa-entornos.component').then(
            m => m.EmpresaEntornosComponent,
          ),
      },
      {
        path: 'configuracion',
        loadComponent: () =>
          import('./pages/empresa-configuracion/empresa-configuracion.component').then(
            m => m.EmpresaConfiguracionComponent,
          ),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
