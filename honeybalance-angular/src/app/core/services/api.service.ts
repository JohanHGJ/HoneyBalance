import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ToastService } from './toast.service';
import { Usuario } from '../models/api-models';
import { Sesion } from '../models/api-models';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface ContactRequest {
  name: string;
  email: string;
  message: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  nombreCompleto?: string; // Alias para compatibilidad
}

export interface LoginResponse {
  token: string;
  expiresAt: string; // Fecha de expiración del token
  user: {
    id: number;
    nombreCompleto: string;
    email: string;
  };
}

export interface RegisterResponse {
  id: string;
  email: string;
  name: string;
}

export interface ApiError {
  status: number;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private toast = inject(ToastService);
  private apiUrl = environment.apiBase;

  /**
   * Login: Verifica credenciales y crea una sesión
   */
  login(payload: LoginRequest): Observable<LoginResponse> {
    console.log('🔐 Iniciando proceso de login...');
    console.log('📧 Email:', payload.email);

    // 1. Buscar el usuario por email
    return this.http.get<Usuario[]>(`${this.apiUrl}/usuarios`).pipe(
      switchMap((usuarios) => {
        console.log('👥 Usuarios encontrados:', usuarios.length);
        const usuario = usuarios.find((u) => u.email === payload.email);

        if (!usuario) {
          console.error('❌ Usuario no encontrado');
          throw new Error('Usuario no encontrado');
        }

        console.log('✅ Usuario encontrado:', usuario.nombreCompleto);

        // ⚠️ TEMPORAL: No validamos contraseña aquí - debe hacerse en el backend
        // TODO: Implementar endpoint /api/auth/login en el backend para validar credenciales
        console.warn('⚠️ ADVERTENCIA: Validación de contraseña deshabilitada temporalmente');

        console.log('✅ Contraseña aceptada (sin validación)');

        // 3. Generar un token y crear la sesión
        const token = this.generateToken();
        console.log('🎫 Token generado:', token);

        const fechaExpiracion = new Date();
        // Expiración ajustada a 1 hora
        fechaExpiracion.setHours(fechaExpiracion.getHours() + 1);
        const fechaExpiracionISO = fechaExpiracion.toISOString();
        console.log('⏰ Fecha expiración:', fechaExpiracionISO);

        // DTO para crear sesión (sin navigation Usuario)
        const sesionCreateDto = {
          usuarioId: usuario.usuarioId,
          tokenSesion: token,
          fechaExpiracion: fechaExpiracionISO,
        };

        console.log('📤 Enviando DTO de sesión al backend:', sesionCreateDto);
        console.log('📤 URL:', `${this.apiUrl}/sesiones`);

        return this.http
          .post<Sesion>(`${this.apiUrl}/sesiones`, sesionCreateDto, {
            headers: { 'Content-Type': 'application/json' },
          })
          .pipe(
            map((sesionCreada) => {
              console.log('✅ Sesión creada exitosamente:', sesionCreada);
              return {
                token: token,
                expiresAt: fechaExpiracionISO,
                user: {
                  id: usuario.usuarioId!,
                  nombreCompleto: usuario.nombreCompleto,
                  email: usuario.email,
                },
              };
            }),
            catchError((error) => {
              console.error('❌ Error al crear sesión:', error);
              console.error('❌ Error status:', error.status);
              console.error('❌ Error message:', error.message);
              console.error('❌ Respuesta del servidor:', error.error);
              return this.handleError(error, 'Error al crear la sesión');
            })
          );
      }),
      catchError((error) => {
        console.error('❌ Error general en login:', error);
        return this.handleError(error, 'Error al iniciar sesión');
      })
    );
  }

  /**
   * Register: Crea un nuevo usuario en el backend
   */
  register(payload: RegisterRequest): Observable<RegisterResponse> {
    // Crear el hash de la contraseña
    const passwordHash = this.hashPassword(payload.password);

    const nuevoUsuario: Usuario = {
      nombreCompleto: payload.name,
      email: payload.email,
      passwordHash: passwordHash,
    };

    return this.http.post<Usuario>(`${this.apiUrl}/usuarios`, nuevoUsuario).pipe(
      map((usuario) => ({
        id: usuario.usuarioId!.toString(),
        email: usuario.email,
        name: usuario.nombreCompleto,
      })),
      catchError((error) => this.handleError(error, 'No se pudo registrar el usuario'))
    );
  }

  contact(payload: ContactRequest): Observable<{ ok: true }> {
    return this.http
      .post<{ ok: true }>(`${this.apiUrl}/contact`, payload)
      .pipe(catchError((error) => this.handleError(error, 'No se pudo enviar el mensaje')));
  }

  /**
   * Obtiene el usuario actual basándose en el token almacenado
   */
  getCurrentUser(token: string): Observable<User> {
    // Obtener la sesión por token para verificar que es válida
    return this.http.get<Sesion[]>(`${this.apiUrl}/sesiones`).pipe(
      switchMap((sesiones) => {
        const sesionActual = sesiones.find((s) => s.tokenSesion === token);

        if (!sesionActual) {
          throw new Error('Sesión no encontrada o expirada');
        }

        // Verificar si la sesión ha expirado
        if (new Date(sesionActual.fechaExpiracion) < new Date()) {
          throw new Error('Sesión expirada');
        }

        // Obtener los datos del usuario
        return this.http.get<Usuario>(`${this.apiUrl}/usuarios/${sesionActual.usuarioId}`).pipe(
          map((usuario) => ({
            id: usuario.usuarioId!.toString(),
            email: usuario.email,
            name: usuario.nombreCompleto,
          }))
        );
      }),
      catchError((error) => this.handleError(error, 'No se pudo obtener el usuario actual'))
    );
  }

  /**
   * Genera un token único para la sesión
   */
  private generateToken(): string {
    return 'token_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  /**
   * Crea un hash simple de la contraseña (en producción usar bcrypt en el backend)
   */
  private hashPassword(password: string): string {
    // Por simplicidad, usamos un hash básico
    // En producción, esto debe hacerse en el backend con bcrypt o similar
    return btoa(password); // Base64 simple para demo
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
