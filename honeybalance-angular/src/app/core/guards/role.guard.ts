import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isSuperAdmin()) {
    return true;
  }

  toast.warning('No tienes permisos para acceder a esta sección', 'Acceso Restringido');
  return router.createUrlTree(['/dashboard']);
};
