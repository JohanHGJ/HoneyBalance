import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface MensajeAdminDto {
  id: number;
  nombre: string;
  email: string;
  asunto: string | null;
  mensaje: string;
  fechaEnvio: string;
  leido: boolean;
  fechaLeido: string | null;
  respuesta: string | null;
  fechaRespuesta: string | null;
  usuarioId: number | null;
}

export interface MensajesPageDto {
  items: MensajeAdminDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ResponderMensajeDto {
  asunto: string;
  cuerpo: string;
}

@Injectable({ providedIn: 'root' })
export class AdminMensajesService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/admin/mensajes`;

  getMensajes(page = 1, pageSize = 20, leido?: boolean, respondido?: boolean): Observable<MensajesPageDto> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (leido !== undefined) params = params.set('leido', leido);
    if (respondido !== undefined) params = params.set('respondido', respondido);
    return this.http.get<MensajesPageDto>(this.base, { params });
  }

  getMensaje(id: number): Observable<MensajeAdminDto> {
    return this.http.get<MensajeAdminDto>(`${this.base}/${id}`);
  }

  marcarLeido(id: number, leido: boolean): Observable<MensajeAdminDto> {
    return this.http.patch<MensajeAdminDto>(`${this.base}/${id}/estado`, { leido });
  }

  responder(id: number, dto: ResponderMensajeDto): Observable<MensajeAdminDto> {
    return this.http.post<MensajeAdminDto>(`${this.base}/${id}/responder`, dto);
  }
}
