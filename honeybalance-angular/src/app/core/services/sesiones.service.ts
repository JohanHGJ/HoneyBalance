import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Sesion } from '../models/api-models';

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
