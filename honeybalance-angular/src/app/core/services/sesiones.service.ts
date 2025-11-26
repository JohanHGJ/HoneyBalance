import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Sesion } from '../models/api-models';

/**
 * Servicio para gestión de sesiones de usuario.
 * NOTA: Este servicio está preparado para uso futuro cuando se implemente
 * la gestión avanzada de sesiones y tokens de autenticación.
 * Actualmente no se utiliza en la aplicación.
 */
@Injectable({ providedIn: 'root' })
export class SesionesService {
  private baseUrl = `${environment.apiBase}/sesiones`;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<Sesion[]> {
    return this.http.get<Sesion[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<Sesion> {
    return this.http.get<Sesion>(`${this.baseUrl}/${id}`);
  }

  obtenerPorUsuario(usuarioId: number): Observable<Sesion[]> {
    return this.http.get<Sesion[]>(`${this.baseUrl}/usuario/${usuarioId}`);
  }

  crear(sesion: Sesion): Observable<Sesion> {
    return this.http.post<Sesion>(this.baseUrl, sesion);
  }

  validarToken(token: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.baseUrl}/validar`, JSON.stringify(token), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  limpiarExpiradas(): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.baseUrl}/limpiar-expiradas`, {});
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
