import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Guard para proteger rutas que requieren autenticación
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  return authService.isAuthenticated$.pipe(
    map((isAuthenticated) => {
      if (isAuthenticated) {
        return true;
      }

      // Mostrar mensaje de acceso denegado
      toastService.warning('Debes iniciar sesión para acceder a esta página', 'Acceso Restringido');

      // Redirigir al home si no está autenticado
      router.navigate(['/']);
      return false;
    })
  );
};
