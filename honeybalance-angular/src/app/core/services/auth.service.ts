import { Injectable, Injector } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from './token.service';
import { UserStorageService } from './user-storage.service';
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
    private toast: ToastService,
    private userStorage: UserStorageService,
    private injector: Injector,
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
    // Limpiar datos de guest antes del login
    this.userStorage.clearGuestData();

    // Usar el endpoint JWT del backend directamente
    return this.http.post<LoginResponse>(`${this.API_URL}/login`, credentials).pipe(
      tap((response) => {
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

        // Migrar datos legacy si existen (solo primera vez)
        if (this.userStorage.hasLegacyData()) {
          this.userStorage.migrateFromLegacyKeys();
        }

        // Notificar a los servicios para recargar datos del usuario actual
        this.notifyServicesToReload();

        // Mostrar toast visible al usuario
        this.toast.success(`Bienvenido, ${response.usuario.nombreCompleto}`, '¡Login exitoso!');
      }),
      catchError((error) => {
        return throwError(() => error);
      }),
    );
  }

  /**
   * Registro de usuario usando JWT backend
   */
  register(userData: RegisterRequest): Observable<any> {
    return this.http.post(`${this.API_URL}/register`, userData).pipe(
      tap((response) => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Logout
   */
  logout(): void {
    // Limpiar servicios en memoria antes de eliminar el token
    this.notifyServicesToClear();

    this.tokenService.removeToken();
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
    this.stateSubject.next({ isAuthenticated: false, token: null, user: null });

    // Mostrar toast visible
    this.toast.info('Sesión cerrada correctamente', 'Hasta pronto');
    this.router.navigate(['/']);
  }

  /**
   * Notifica a los servicios que deben recargar datos del usuario actual
   * Usa inyección lazy para evitar dependencias circulares
   */
  private notifyServicesToReload(): void {
    try {
      // Importación lazy de servicios para evitar dependencias circulares
      import('../../features/transacciones/services/transacciones.service').then((m) => {
        const transaccionesService = this.injector.get(m.TransaccionesService);
        transaccionesService.reloadForCurrentUser();
      });

      import('./templates-store.service').then((m) => {
        const templatesStore = this.injector.get(m.TemplatesStoreService);
        templatesStore.reloadForCurrentUser();
      });

      import('../../features/metas/services/metas.service').then((m) => {
        const metasService = this.injector.get(m.MetasService);
        metasService.reloadForCurrentUser();
      });

      // Recargar configuraciones del usuario
      import('./configuraciones-usuario.service').then((m) => {
        const configuracionesService = this.injector.get(m.ConfiguracionesUsuarioService);
        configuracionesService.reloadForCurrentUser();
      });
    } catch (error) {
      console.error('[AuthService] Error notificando recarga a servicios:', error);
    }
  }

  /**
   * Notifica a los servicios que deben limpiar datos en memoria
   * Se ejecuta ANTES de eliminar el token para que puedan identificar al usuario
   */
  private notifyServicesToClear(): void {
    try {
      import('../../features/transacciones/services/transacciones.service').then((m) => {
        const transaccionesService = this.injector.get(m.TransaccionesService);
        transaccionesService.clear();
      });

      import('./templates-store.service').then((m) => {
        const templatesStore = this.injector.get(m.TemplatesStoreService);
        templatesStore.clear();
      });

      import('../../features/metas/services/metas.service').then((m) => {
        const metasService = this.injector.get(m.MetasService);
        metasService.clear();
      });

      // Limpiar configuraciones del usuario
      import('./configuraciones-usuario.service').then((m) => {
        const configuracionesService = this.injector.get(m.ConfiguracionesUsuarioService);
        configuracionesService.clear();
      });
    } catch (error) {
      console.error('[AuthService] Error limpiando servicios:', error);
    }
  }

  /**
   * Cambiar contraseña del usuario actual
   */
  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.API_URL}/cambiar-password`, request).pipe(
      tap(() => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Refrescar datos del usuario desde el backend
   */
  refreshUserData(): Observable<any> {
    return this.http.get(`${this.API_URL}/me`).pipe(
      tap((user) => {
        // Actualizar usuario almacenado
        this.tokenService.setToken(
          this.tokenService.getToken()!,
          localStorage.getItem('honeybalance_token_exp')!,
          user,
        );
        this.currentUserSubject.next(user);
        this.stateSubject.next({
          isAuthenticated: true,
          token: this.tokenService.getToken(),
          user: user,
        });
      }),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Solicitar recuperación de contraseña (envía código/token por email)
   */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API_URL}/forgot-password`, { email }).pipe(
      tap((response) => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Restablecer contraseña con token
   */
  resetPassword(request: ResetPasswordRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API_URL}/reset-password`, request).pipe(
      tap((response) => {}),
      catchError(this.handleError.bind(this)),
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
    // usuarioId puede venir undefined en StoredUser; normalizamos a null
    return userInfo && typeof userInfo.usuarioId === 'number' ? userInfo.usuarioId : null;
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
      } else if (error.status === 409) {
        errorMessage = error.error?.mensaje || 'El email ya está registrado';
      } else if (error.status === 500) {
        errorMessage = 'Error en el servidor. Intente más tarde';
      } else {
        errorMessage = error.error?.mensaje || `Error ${error.status}`;
      }
    }

    console.error('Error AuthService:', errorMessage, error);
    return throwError(() => new Error(errorMessage));
  }
}
