import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';
import { noAdminGuard } from './no-admin.guard';

describe('guards', () => {
  let toast: jasmine.SpyObj<ToastService>;

  function preparar(auth: Partial<AuthService>): void {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['warning']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
      ],
    });
  }

  const ejecutar = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  const destino = (resultado: unknown) => TestBed.inject(Router).serializeUrl(resultado as UrlTree);

  it('authGuard deja pasar con sesión', async () => {
    preparar({ isAuthenticated$: of(true) });

    expect(await firstValueFrom(ejecutar(authGuard) as Observable<boolean>)).toBeTrue();
  });

  it('authGuard sin sesión avisa y vuelve al inicio', async () => {
    preparar({ isAuthenticated$: of(false) });
    const navegar = spyOn(TestBed.inject(Router), 'navigate');

    expect(await firstValueFrom(ejecutar(authGuard) as Observable<boolean>)).toBeFalse();
    expect(navegar).toHaveBeenCalledWith(['/']);
    expect(toast.warning).toHaveBeenCalled();
  });

  it('adminGuard deja pasar a un administrador', () => {
    preparar({ isAdminOrSuperAdmin: () => true });

    expect(ejecutar(adminGuard)).toBeTrue();
  });

  it('adminGuard manda al panel personal a quien no es administrador', () => {
    preparar({ isAdminOrSuperAdmin: () => false });

    expect(destino(ejecutar(adminGuard))).toBe('/dashboard');
    expect(toast.warning).toHaveBeenCalled();
  });

  it('noAdminGuard manda al SuperAdmin al panel de administración', () => {
    preparar({ isSuperAdmin: () => true });

    expect(destino(ejecutar(noAdminGuard))).toBe('/admin');
  });

  it('noAdminGuard deja pasar al resto', () => {
    preparar({ isSuperAdmin: () => false });

    expect(ejecutar(noAdminGuard)).toBeTrue();
  });
});
