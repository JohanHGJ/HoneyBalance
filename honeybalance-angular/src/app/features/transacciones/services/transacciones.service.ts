import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  TransaccionCreateDto,
  TransaccionUpdateDto,
  TransaccionResponseDto,
} from '../../../core/models/api-models';

export interface ResumenMensual {
  anio: number;
  mes: number;
  totalIngresos: number;
  totalGastos: number;
  balance: number;
}

@Injectable({ providedIn: 'root' })
export class TransaccionesService {
  private baseUrl = `${environment.apiBase}/transacciones`;

  constructor(private http: HttpClient) {}

  obtenerMisTransacciones(): Observable<TransaccionResponseDto[]> {
    return this.http.get<TransaccionResponseDto[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<TransaccionResponseDto> {
    return this.http.get<TransaccionResponseDto>(`${this.baseUrl}/${id}`);
  }

  crear(dto: TransaccionCreateDto): Observable<TransaccionResponseDto> {
    return this.http.post<TransaccionResponseDto>(this.baseUrl, dto);
  }

  actualizar(id: number, dto: TransaccionUpdateDto): Observable<TransaccionResponseDto> {
    return this.http.put<TransaccionResponseDto>(`${this.baseUrl}/${id}`, dto);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  obtenerResumenMensual(usuarioId: number, anio: number, mes: number): Observable<ResumenMensual> {
    return this.http.get<ResumenMensual>(
      `${this.baseUrl}/usuario/${usuarioId}/resumen/${anio}/${mes}`,
    );
  }
}
