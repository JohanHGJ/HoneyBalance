import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from '../services/token.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { environment } from '../../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly apiBase = environment.apiBase;
  private readonly analyticsBase = environment.analyticsBase;
  private isRefreshing = false;
  private refreshDone$ = new BehaviorSubject<boolean>(false);

  constructor(
    private tokenService: TokenService,
    private authService: AuthService,
    private toastService: ToastService,
    private router: Router,
  ) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.tokenService.getToken();
    if (token && (req.url.startsWith(this.apiBase) || req.url.startsWith(this.analyticsBase))) {
      req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    }

    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 429) {
          this.toastService.warning('Demasiadas solicitudes. Espera un momento.', 'Límite alcanzado');
          return throwError(() => err);
        }

        const isPublicAuthEndpoint =
          req.url.includes('/auth/login') ||
          req.url.includes('/auth/google') ||
          req.url.includes('/auth/register') ||
          req.url.includes('/auth/refresh') ||
          req.url.includes('/auth/forgot-password') ||
          req.url.includes('/auth/reset-password');

        if (err.status === 401 && !isPublicAuthEndpoint) {
          return this.handle401(req, next);
        }

        if (err.status === 403) {
          console.warn('[AuthInterceptor] 403 Forbidden — eliminando token y redirigiendo a inicio. URL:', req.url);
          this.tokenService.removeToken();
          this.router.navigate(['/']);
        }

        return throwError(() => err);
      }),
    );
  }

  private handle401(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (this.isRefreshing) {
      // Otra petición ya está refrescando; esperar a que termine y reintentar
      return this.refreshDone$.pipe(
        filter((done) => done),
        take(1),
        switchMap(() => {
          const token = this.tokenService.getToken();
          return next.handle(
            token
              ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
              : req,
          );
        }),
      );
    }

    this.isRefreshing = true;
    this.refreshDone$.next(false);

    return this.authService.refreshAccessToken().pipe(
      switchMap((success) => {
        this.isRefreshing = false;
        this.refreshDone$.next(true);
        if (!success) {
          return throwError(() => new Error('Session expired'));
        }
        const token = this.tokenService.getToken();
        return next.handle(
          token
            ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
            : req,
        );
      }),
      catchError((err) => {
        this.isRefreshing = false;
        this.refreshDone$.next(false);
        return throwError(() => err);
      }),
    );
  }
}
