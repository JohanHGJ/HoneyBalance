import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from '../services/token.service';
import { environment } from '../../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly apiBase = environment.apiBase;

  constructor(
    private tokenService: TokenService,
    private router: Router,
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Obtener token
    const token = this.tokenService.getToken();

    // Si existe token y la petición es a la API, agregarlo
    if (token && req.url.startsWith(this.apiBase)) {
      req = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }

    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        // Solo cerrar sesión automáticamente si el error 401 viene de un endpoint de autenticación
        // o si el error 403 indica que el token es inválido
        if ((err.status === 401 && req.url.includes('/auth/')) || err.status === 403) {
          // Token inválido o expirado, limpiar y redirigir
          console.warn('Token inválido o expirado. Cerrando sesión...');
          this.tokenService.removeToken();
          this.router.navigate(['/']);
        }
        // Para otros 401 (como reportes sin autenticación), simplemente propagar el error
        return throwError(() => err);
      }),
    );
  }
}
