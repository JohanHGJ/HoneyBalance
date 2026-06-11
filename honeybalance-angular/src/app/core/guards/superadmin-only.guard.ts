import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const superAdminOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isSuperAdmin()) {
    return true;
  }

  toast.warning('Solo el SuperAdmin puede gestionar roles y permisos', 'Acceso Restringido');
  return router.createUrlTree(['/admin']);
};
