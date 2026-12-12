import { Injectable, inject } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, of } from 'rxjs';
import { TokenService } from './services/token.service';

@Injectable({ providedIn: 'root' })
export class PrecargaSelectiva implements PreloadingStrategy {
  private readonly token = inject(TokenService);

  // Sin sesión no se descarga nada por adelantado: un visitante de la portada
  // puede no entrar nunca al panel.
  preload(route: Route, cargar: () => Observable<unknown>): Observable<unknown> {
    return route.data?.['precargar'] && this.token.isTokenValid() ? cargar() : of(null);
  }
}
