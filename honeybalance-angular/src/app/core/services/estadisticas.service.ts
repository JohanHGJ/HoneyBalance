import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticaMensual } from '../models/api-models';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private baseUrl = `${environment.apiBase}/estadisticasMensuales`;

  constructor(private http: HttpClient) {}

  /**
   * Obtener estadísticas de un año completo para un usuario
   * GET /api/estadisticasMensuales/usuario/{usuarioId}/anio/{anio}
   */
  getByAnio(usuarioId: number, anio: number): Observable<EstadisticaMensual[]> {
    return this.http.get<EstadisticaMensual[]>(`${this.baseUrl}/usuario/${usuarioId}/anio/${anio}`);
  }

  /**
   * Obtener una estadística específica por período
   * GET /api/estadisticasMensuales/usuario/{usuarioId}/periodo/{anio}/{mes}
   */
  getByPeriodo(usuarioId: number, anio: number, mes: number): Observable<EstadisticaMensual> {
    return this.http.get<EstadisticaMensual>(
      `${this.baseUrl}/usuario/${usuarioId}/periodo/${anio}/${mes}`
    );
  }
}
