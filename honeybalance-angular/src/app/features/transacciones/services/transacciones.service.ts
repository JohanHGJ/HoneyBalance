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

const SIN_SERVICE_WORKER = { 'ngsw-bypass': 'true' };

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

  // Las escrituras llevan `ngsw-bypass` para que el service worker no las intercepte: ante un POST borra su copia
  // del listado, llegue o no al servidor, y cuando falla la red responde 504 en vez de dejar ver que no hubo respuesta.
  crear(dto: TransaccionCreateDto): Observable<TransaccionResponseDto> {
    return this.http.post<TransaccionResponseDto>(this.baseUrl, dto, { params: SIN_SERVICE_WORKER });
  }

  actualizar(id: number, dto: TransaccionUpdateDto): Observable<TransaccionResponseDto> {
    return this.http.put<TransaccionResponseDto>(`${this.baseUrl}/${id}`, dto, { params: SIN_SERVICE_WORKER });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`, { params: SIN_SERVICE_WORKER });
  }

  obtenerResumenMensual(usuarioId: number, anio: number, mes: number): Observable<ResumenMensual> {
    return this.http.get<ResumenMensual>(
      `${this.baseUrl}/usuario/${usuarioId}/resumen/${anio}/${mes}`,
    );
  }
}
