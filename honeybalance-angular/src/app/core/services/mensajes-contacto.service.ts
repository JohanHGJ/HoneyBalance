import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeContacto } from '../models/api-models';

@Injectable({ providedIn: 'root' })
export class MensajesContactoService {
  private baseUrl = `${environment.apiBase}/mensajescontacto`;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<MensajeContacto[]> {
    return this.http.get<MensajeContacto[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<MensajeContacto> {
    return this.http.get<MensajeContacto>(`${this.baseUrl}/${id}`);
  }

  crear(mensaje: MensajeContacto): Observable<MensajeContacto> {
    return this.http.post<MensajeContacto>(this.baseUrl, mensaje);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
