import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  EntornoPersonalCreateDto,
  EntornoPersonalUpdateDto,
  EntornoPersonalResponseDto,
} from '../../../core/models/api-models';

@Injectable({ providedIn: 'root' })
export class EntornosApiService {
  private baseUrl = `${environment.apiBase}/entornospersonales`;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<EntornoPersonalResponseDto[]> {
    return this.http.get<EntornoPersonalResponseDto[]>(this.baseUrl);
  }

  obtenerPorModulo(moduloClave: string): Observable<EntornoPersonalResponseDto[]> {
    return this.http.get<EntornoPersonalResponseDto[]>(`${this.baseUrl}/modulo/${moduloClave}`);
  }

  obtenerPorId(id: number): Observable<EntornoPersonalResponseDto> {
    return this.http.get<EntornoPersonalResponseDto>(`${this.baseUrl}/${id}`);
  }

  crear(dto: EntornoPersonalCreateDto): Observable<EntornoPersonalResponseDto> {
    return this.http.post<EntornoPersonalResponseDto>(this.baseUrl, dto);
  }

  actualizar(id: number, dto: EntornoPersonalUpdateDto): Observable<EntornoPersonalResponseDto> {
    return this.http.put<EntornoPersonalResponseDto>(`${this.baseUrl}/${id}`, dto);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  limpiarModulo(moduloClave: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/modulo/${moduloClave}`);
  }
}
