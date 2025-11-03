import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastService } from './toast.service';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface LoginResponse {
  token: string;
  user?: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  email: string;
  name: string;
}

export interface ContactRequest {
  name: string;
  email: string;
  message: string;
}

export interface ApiError {
  status: number;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  // TODO: Mover a environment cuando esté disponible
  private readonly apiUrl = '/api';

  constructor(private http: HttpClient, private toast: ToastService) {}

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/login`, payload)
      .pipe(catchError((error) => this.handleError(error, 'No se pudo iniciar sesión')));
  }

  register(payload: RegisterRequest): Observable<RegisterResponse> {
    return this.http
      .post<RegisterResponse>(`${this.apiUrl}/auth/register`, payload)
      .pipe(catchError((error) => this.handleError(error, 'No se pudo registrar')));
  }

  contact(payload: ContactRequest): Observable<{ ok: true }> {
    return this.http
      .post<{ ok: true }>(`${this.apiUrl}/contact`, payload)
      .pipe(catchError((error) => this.handleError(error, 'No se pudo enviar el mensaje')));
  }

  getCurrentUser(): Observable<User> {
    return this.http
      .get<User>(`${this.apiUrl}/auth/me`)
      .pipe(catchError((error) => this.handleError(error, 'No se pudo obtener el usuario actual')));
  }

  private handleError(err: HttpErrorResponse, fallbackMsg: string) {
    const apiError: ApiError = {
      status: err.status || 0,
      message: (err.error && (err.error.message || err.error.error)) || err.message || fallbackMsg,
    };
    // Notificación de error global
    this.toast.error(apiError.message);
    return throwError(() => apiError);
  }
}
