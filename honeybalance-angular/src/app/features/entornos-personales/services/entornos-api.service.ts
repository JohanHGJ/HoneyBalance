import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  EntornoPersonalCreateDto,
  EntornoPersonalUpdateDto,
  EntornoPersonalResponseDto,
} from '../../../core/models/api-models';

type EntornosListResponse =
  | EntornoPersonalResponseDto[]
  | { data?: EntornoPersonalResponseDto[]; items?: EntornoPersonalResponseDto[] };

@Injectable({ providedIn: 'root' })
export class EntornosApiService {
  private baseUrl = `${environment.apiBase}/entornospersonales`;

  // Cache de obtenerTodos() — se invalida tras mutaciones
  private todosCache$: Observable<EntornoPersonalResponseDto[]> | null = null;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<EntornoPersonalResponseDto[]> {
    if (!this.todosCache$) {
      this.todosCache$ = this.http
        .get<EntornosListResponse>(this.baseUrl)
        .pipe(
          map((response) => this.normalizeListResponse(response)),
          shareReplay({ bufferSize: 1, refCount: true }),
        );
    }
    return this.todosCache$;
  }

  obtenerPorModulo(moduloClave: string): Observable<EntornoPersonalResponseDto[]> {
    return this.obtenerTodos().pipe(map((response) => this.filterByModulo(response, moduloClave)));
  }

  obtenerPorId(id: number): Observable<EntornoPersonalResponseDto> {
    return this.http.get<EntornoPersonalResponseDto>(`${this.baseUrl}/${id}`);
  }

  crear(dto: EntornoPersonalCreateDto): Observable<EntornoPersonalResponseDto> {
    // Sin `ngsw-bypass` el service worker borraría su copia del listado al ver este POST.
    return this.http.post<EntornoPersonalResponseDto>(this.baseUrl, dto, { params: { 'ngsw-bypass': 'true' } }).pipe(
      map((result) => {
        this.invalidateCache();
        return result;
      }),
    );
  }

  actualizar(id: number, dto: EntornoPersonalUpdateDto): Observable<EntornoPersonalResponseDto> {
    return this.http.put<EntornoPersonalResponseDto>(`${this.baseUrl}/${id}`, dto).pipe(
      map((result) => {
        this.invalidateCache();
        return result;
      }),
    );
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`).pipe(
      map((result) => {
        this.invalidateCache();
        return result;
      }),
    );
  }

  invalidateCache(): void {
    this.todosCache$ = null;
  }

  private normalizeListResponse(response: EntornosListResponse): EntornoPersonalResponseDto[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (response && Array.isArray(response.data)) {
      return response.data;
    }

    if (response && Array.isArray(response.items)) {
      return response.items;
    }

    return [];
  }

  private filterByModulo(
    response: EntornosListResponse,
    moduloClave: string,
  ): EntornoPersonalResponseDto[] {
    const normalizedModulo = this.normalizeModuloClave(moduloClave);
    return this.normalizeListResponse(response).filter((item) =>
      this.normalizeModuloClave(item.moduloClave) === normalizedModulo,
    );
  }

  private normalizeModuloClave(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[\s_]+/g, '-');
  }
}
