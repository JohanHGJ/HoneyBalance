import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface UsuarioAdminDto {
  id: number;
  nombreCompleto: string;
  email: string;
  fechaRegistro: string;
  rol: string;
  activo: boolean;
}

export interface UsuariosPageDto {
  items: UsuarioAdminDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RolConfigDto {
  id: string;
  nombre: string;
  descripcion: string;
  permisos: string[];
}

@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/admin`;

  getUsuarios(
    page = 1,
    pageSize = 20,
    search = '',
    status = '',
  ): Observable<UsuariosPageDto> {
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);
    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    return this.http.get<UsuariosPageDto>(`${this.base}/usuarios`, { params });
  }

  cambiarRol(userId: number, nuevoRol: string): Observable<UsuarioAdminDto> {
    return this.http.patch<UsuarioAdminDto>(`${this.base}/usuarios/${userId}/rol`, { nuevoRol });
  }

  getConfigRoles(): Observable<RolConfigDto[]> {
    return this.http.get<RolConfigDto[]>(`${this.base}/roles/config`);
  }

  verificarPassword(email: string, password: string): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${environment.apiBase}/auth/login`, { email, password });
  }
}
