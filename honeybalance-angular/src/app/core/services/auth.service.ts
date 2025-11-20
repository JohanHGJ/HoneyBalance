import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from './token.service';
import {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from '../models/auth.models';
import { environment } from '../../../environments/environment';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly API_URL = `${environment.apiBase}/auth`;

  // BehaviorSubject para manejar el estado de autenticación
  private isAuthenticatedSubject!: BehaviorSubject<boolean>;
  public isAuthenticated$!: Observable<boolean>;

  // BehaviorSubject para información del usuario
  private currentUserSubject!: BehaviorSubject<any>;
  public currentUser$!: Observable<any>;

  // Para compatibilidad con componentes existentes
  public state$!: Observable<{ isAuthenticated: boolean; token: string | null; user: any }>;
  private stateSubject!: BehaviorSubject<{
    isAuthenticated: boolean;
    token: string | null;
    user: any;
  }>;

  constructor(
    private http: HttpClient,
    private tokenService: TokenService,
    private router: Router,
    private toast: ToastService
  ) {
    // Inicializar BehaviorSubjects
    this.isAuthenticatedSubject = new BehaviorSubject<boolean>(this.tokenService.isTokenValid());
    this.isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

    this.currentUserSubject = new BehaviorSubject<any>(this.tokenService.getUserInfo());
    this.currentUser$ = this.currentUserSubject.asObservable();

    // Para compatibilidad con componentes existentes
    this.stateSubject = new BehaviorSubject<{
      isAuthenticated: boolean;
      token: string | null;
      user: any;
    }>({
      isAuthenticated: this.tokenService.isTokenValid(),
      token: this.tokenService.getToken(),
      user: this.tokenService.getUserInfo(),
    });
    this.state$ = this.stateSubject.asObservable();

    // Verificar token al iniciar
    this.checkTokenValidity();
  }

  /**
   * Login de usuario usando JWT backend
   */
  login(credentials: LoginRequest): Observable<LoginResponse> {
    console.log('🔐 Enviando credenciales al endpoint JWT:', `${this.API_URL}/login`);

    // Usar el endpoint JWT del backend directamente
    return this.http.post<LoginResponse>(`${this.API_URL}/login`, credentials).pipe(
      tap((response) => {
        console.log('✅ Respuesta del backend JWT:', response);

        // Guardar token y usuario (el backend ya validó la contraseña con BCrypt)
        this.tokenService.setToken(response.token, response.expiresAt, response.usuario);

        // Actualizar estado
        this.isAuthenticatedSubject.next(true);
        this.currentUserSubject.next(response.usuario);
        this.stateSubject.next({
          isAuthenticated: true,
          token: response.token,
          user: response.usuario,
        });

        // Mostrar toast visible al usuario
        this.toast.success(`Bienvenido, ${response.usuario.nombreCompleto}`, '¡Login exitoso!');
        console.log('✅ Login exitoso:', response.usuario.nombreCompleto);
        console.log('✅ Token guardado:', response.token.substring(0, 20) + '...');
      }),
      catchError((error) => {
        console.error('❌ Error en login JWT:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Registro de usuario usando JWT backend
   */
  register(userData: RegisterRequest): Observable<any> {
    console.log('📝 Registrando usuario en:', `${this.API_URL}/register`);

    return this.http.post(`${this.API_URL}/register`, userData).pipe(
      tap((response) => {
        console.log('✅ Usuario registrado exitosamente:', response);
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Logout
   */
  logout(): void {
    this.tokenService.removeToken();
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
    this.stateSubject.next({ isAuthenticated: false, token: null, user: null });

    // Mostrar toast visible
    this.toast.info('Sesión cerrada correctamente', 'Hasta pronto');
    console.log('🚪 Sesión cerrada');

    this.router.navigate(['/']);
  }

  /**
   * Cambiar contraseña del usuario actual
   */
  changePassword(request: ChangePasswordRequest): Observable<void> {
    console.log('🔑 Cambiando contraseña...');

    return this.http.post<void>(`${this.API_URL}/cambiar-password`, request).pipe(
      tap(() => {
        console.log('✅ Contraseña cambiada exitosamente');
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Refrescar datos del usuario desde el backend
   */
  refreshUserData(): Observable<any> {
    console.log('🔄 Actualizando datos del usuario...');

    return this.http.get(`${this.API_URL}/me`).pipe(
      tap((user) => {
        console.log('✅ Datos del usuario actualizados:', user);
        // Actualizar usuario almacenado
        this.tokenService.setToken(
          this.tokenService.getToken()!,
          localStorage.getItem('honeybalance_token_exp')!,
          user
        );
        this.currentUserSubject.next(user);
        this.stateSubject.next({
          isAuthenticated: true,
          token: this.tokenService.getToken(),
          user: user,
        });
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Solicitar recuperación de contraseña (envía código/token por email)
   */
  forgotPassword(email: string): Observable<{ message: string }> {
    console.log('📧 Solicitando recuperación de contraseña para:', email);

    return this.http.post<{ message: string }>(`${this.API_URL}/forgot-password`, { email }).pipe(
      tap((response) => {
        console.log('✅ Solicitud enviada:', response.message);
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Restablecer contraseña con token
   */
  resetPassword(request: ResetPasswordRequest): Observable<{ message: string }> {
    console.log('🔑 Restableciendo contraseña con token...');

    return this.http.post<{ message: string }>(`${this.API_URL}/reset-password`, request).pipe(
      tap((response) => {
        console.log('✅ Contraseña restablecida:', response.message);
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Verificar si el usuario está autenticado
   */
  isAuthenticated(): boolean {
    return this.tokenService.isTokenValid();
  }

  /**
   * Obtener token actual
   */
  getToken(): string | null {
    return this.tokenService.getToken();
  }

  /**
   * Obtener información del usuario actual
   */
  getCurrentUser(): any {
    return this.tokenService.getUserInfo();
  }

  /**
   * Obtener ID del usuario actual
   */
  getCurrentUserId(): number | null {
    const userInfo = this.tokenService.getUserInfo();
    return userInfo ? userInfo.usuarioId : null;
  }

  /**
   * Verificar validez del token periódicamente
   */
  private checkTokenValidity(): void {
    if (!this.tokenService.isTokenValid()) {
      // Limpiar estado sin mostrar toast (para inicialización silenciosa)
      this.clearAuthState();
    }
  }

  /**
   * Limpiar estado de autenticación sin notificación
   */
  private clearAuthState(): void {
    this.tokenService.removeToken();
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
    this.stateSubject.next({ isAuthenticated: false, token: null, user: null });
  }

  /**
   * Refrescar estado de autenticación
   */
  refreshAuthState(): void {
    const isValid = this.tokenService.isTokenValid();
    const user = this.tokenService.getUserInfo();
    const token = this.tokenService.getToken();

    this.isAuthenticatedSubject.next(isValid);
    this.currentUserSubject.next(isValid ? user : null);
    this.stateSubject.next({
      isAuthenticated: isValid,
      token: isValid ? token : null,
      user: isValid ? user : null,
    });

    console.log('🔄 Estado de autenticación actualizado:', { isValid, user: user?.nombreCompleto });
  }

  /**
   * Obtener usuario actual (para compatibilidad con componentes existentes)
   */
  getUser(options: { forceRefresh?: boolean } = {}): Observable<any> {
    const user = this.tokenService.getUserInfo();
    return new Observable((observer) => {
      observer.next(user);
      observer.complete();
    });
  }

  /**
   * Obtener información completa del usuario desde el backend
   */
  getMe(): Observable<any> {
    return this.http.get(`${this.API_URL}/me`).pipe(
      tap((user) => {
        console.log('👤 Usuario actual desde backend:', user);
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Manejo de errores HTTP
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Ocurrió un error desconocido';

    if (error.error instanceof ErrorEvent) {
      // Error del lado del cliente
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Error del lado del servidor
      if (error.status === 401) {
        errorMessage = 'Credenciales inválidas';
      } else if (error.status === 400) {
        errorMessage = error.error?.mensaje || 'Datos inválidos';
      } else if (error.status === 404) {
        errorMessage = error.error?.mensaje || 'Usuario no encontrado';
      } else if (error.status === 409) {
        errorMessage = error.error?.mensaje || 'El email ya está registrado';
      } else if (error.status === 500) {
        errorMessage = 'Error en el servidor. Intente más tarde';
      } else {
        errorMessage = error.error?.mensaje || `Error ${error.status}`;
      }
    }

    console.error('❌ Error en AuthService:', errorMessage, error);
    return throwError(() => new Error(errorMessage));
  }
}
