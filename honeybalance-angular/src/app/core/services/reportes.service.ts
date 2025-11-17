import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reporte } from '../models/api-models';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private baseUrl = `${environment.apiBase}/reportes`;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<Reporte> {
    return this.http.get<Reporte>(`${this.baseUrl}/${id}`);
  }

  obtenerPorUsuario(usuarioId: number): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(`${this.baseUrl}/usuario/${usuarioId}`);
  }

  obtenerPorEstado(estado: string): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(`${this.baseUrl}/estado/${estado}`);
  }

  crear(reporte: Reporte): Observable<Reporte> {
    return this.http.post<Reporte>(this.baseUrl, reporte);
  }

  actualizar(id: number, reporte: Reporte): Observable<Reporte> {
    return this.http.put<Reporte>(`${this.baseUrl}/${id}`, reporte);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
