import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from './token.service';
import { LoginRequest, LoginResponse, RegisterRequest } from '../models/auth.models';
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
   * Login de usuario
   */
  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.API_URL}/login`, credentials).pipe(
      tap((response) => {
        // Guardar token y usuario
        this.tokenService.setToken(response.token, response.expiresAt, response.user);

        // Actualizar estado
        this.isAuthenticatedSubject.next(true);
        this.currentUserSubject.next(response.user);
        this.stateSubject.next({
          isAuthenticated: true,
          token: response.token,
          user: response.user,
        });

        // Mostrar toast visible al usuario
        this.toast.success(`Bienvenido, ${response.user.nombreCompleto}`, '¡Login exitoso!');
        console.log('Login exitoso:', response.user.nombreCompleto);
      }),
      catchError(this.handleError.bind(this))
    );
  }

  /**
   * Registro de usuario
   */
  register(userData: RegisterRequest): Observable<any> {
    return this.http.post(`${environment.apiBase}/usuarios`, userData).pipe(
      tap(() => {
        // No mostrar toast aquí, lo hará el componente
        console.log('Registro exitoso');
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
    console.log('Sesión cerrada');

    this.router.navigate(['/']);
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
    return userInfo ? userInfo.id : null;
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
    return this.http.get(`${this.API_URL}/me`).pipe(catchError(this.handleError.bind(this)));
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
      } else if (error.status === 500) {
        errorMessage = 'Error en el servidor. Intente más tarde';
      } else {
        errorMessage = error.error?.mensaje || `Error ${error.status}`;
      }
    }

    console.error('Error en AuthService:', errorMessage);
    // No mostrar toast aquí, dejar que el componente lo maneje
    return throwError(() => new Error(errorMessage));
  }
}
