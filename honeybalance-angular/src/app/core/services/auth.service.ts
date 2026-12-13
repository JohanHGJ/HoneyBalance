import { Injectable, Injector } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, from, of, throwError } from 'rxjs';
import { tap, catchError, map, switchMap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from './token.service';
import { UserStorageService } from './user-storage.service';
import {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ChangePasswordRequest,
  SesionUsuario,
  ResetPasswordRequest,
  GoogleLoginRequest,
  StoredUser,
} from '../models/auth.models';
import { environment } from '../../../environments/environment';
import { ToastService } from './toast.service';
import { CLAVE_MOVIMIENTOS_PENDIENTES, vaciarDatosSinConexion } from '../utils/datos-sin-conexion.util';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly API_URL = `${environment.apiBase}/auth`;

  // BehaviorSubject para manejar el estado de autenticación
  private isAuthenticatedSubject!: BehaviorSubject<boolean>;
  public isAuthenticated$!: Observable<boolean>;

  // BehaviorSubject para información del usuario
  private currentUserSubject!: BehaviorSubject<StoredUser | null>;
  public currentUser$!: Observable<StoredUser | null>;

  // Para compatibilidad con componentes existentes
  public state$!: Observable<{ isAuthenticated: boolean; token: string | null; user: StoredUser | null }>;
  private stateSubject!: BehaviorSubject<{
    isAuthenticated: boolean;
    token: string | null;
    user: StoredUser | null;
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

    this.currentUserSubject = new BehaviorSubject<StoredUser | null>(this.tokenService.getUserInfo());
    this.currentUser$ = this.currentUserSubject.asObservable();

    // Para compatibilidad con componentes existentes
    this.stateSubject = new BehaviorSubject<{
      isAuthenticated: boolean;
      token: string | null;
      user: StoredUser | null;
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
        // Quien entra puede no ser quien usó antes este dispositivo.
        void vaciarDatosSinConexion();
        // Guardar token y usuario (el backend ya validó la contraseña con BCrypt)
        this.tokenService.setToken(response.token, response.expiresAt, response.usuario);
        if (response.refreshToken) {
          this.tokenService.setRefreshToken(response.refreshToken);
        }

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

        // Migrar transacciones de localStorage al backend (one-time)
        this.migrateLocalTransactions();

        // Migrar entornos personales de localStorage al backend (one-time)
        this.migrateLocalEntornos();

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
   * Login con Google: recibe el idToken del SDK de GIS y lo valida en el backend.
   * El componente es responsable de obtener el idToken usando GoogleAuthService.
   */
  loginWithGoogleToken(idToken: string): Observable<LoginResponse> {
    const body: GoogleLoginRequest = { idToken };
    return this.http.post<LoginResponse>(`${this.API_URL}/google`, body).pipe(
      tap((response) => {
        // Quien entra puede no ser quien usó antes este dispositivo.
        void vaciarDatosSinConexion();
        this.tokenService.setToken(response.token, response.expiresAt, response.usuario);
        if (response.refreshToken) {
          this.tokenService.setRefreshToken(response.refreshToken);
        }
        this.isAuthenticatedSubject.next(true);
        this.currentUserSubject.next(response.usuario);
        this.stateSubject.next({
          isAuthenticated: true,
          token: response.token,
          user: response.usuario,
        });
        this.notifyServicesToReload();
        this.toast.success(`Bienvenido, ${response.usuario.nombreCompleto}`, '¡Login exitoso!');
      }),
      catchError((error) => throwError(() => error)),
    );
  }

  /**
   * Registro de usuario usando JWT backend
   */
  register(userData: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.API_URL}/register`, userData).pipe(
      tap(() => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Logout
   */
  logout(): void {
    // Limpiar servicios en memoria antes de eliminar el token
    this.notifyServicesToClear();
    const sinEnviar = this.userStorage.getItem<unknown[]>(CLAVE_MOVIMIENTOS_PENDIENTES)?.length ?? 0;

    this.tokenService.removeToken();
    void vaciarDatosSinConexion();
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
    this.stateSubject.next({ isAuthenticated: false, token: null, user: null });

    // Mostrar toast visible
    this.toast.info('Sesión cerrada correctamente', 'Hasta pronto');
    if (sinEnviar > 0) {
      this.toast.warning(
        `${sinEnviar === 1 ? 'Queda 1 movimiento' : `Quedan ${sinEnviar} movimientos`} sin enviar en este dispositivo. Se enviarán cuando vuelvas a iniciar sesión aquí.`,
        'Movimientos pendientes',
      );
    }
    this.router.navigate(['/']);
  }

  /**
   * Refresca el access token usando el refresh token almacenado.
   * Retorna true si el refresh fue exitoso, false si falló. Solo cierra la sesión si el servidor la rechaza (4xx).
   */
  refreshAccessToken(): Observable<boolean> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken) return of(false);

    return this.http
      .post<{ accessToken: string; expiresAt: string; refreshToken: string }>(
        `${this.API_URL}/refresh`,
        { RefreshToken: refreshToken },
      )
      .pipe(
        tap((res) => {
          const userInfo = this.tokenService.getUserInfo();
          this.tokenService.setToken(res.accessToken, res.expiresAt, userInfo ?? {});
          this.tokenService.setRefreshToken(res.refreshToken);
        }),
        map(() => true),
        catchError((err) => {
          // Sin red (0) o con el servidor caído (5xx) nadie ha rechazado la sesión: se conserva.
          const rechazada = err?.status >= 400 && err?.status < 500 && err.status !== 408 && err.status !== 429;
          console.warn('[AuthService] refreshAccessToken falló:', err?.status ?? err);
          if (rechazada) this.logout();
          return of(false);
        }),
      );
  }

  /**
   * Notifica a los servicios que deben recargar datos del usuario actual
   * Usa inyección lazy para evitar dependencias circulares
   */
  private notifyServicesToReload(): void {
    try {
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
   * Migra transacciones de localStorage al backend (one-time).
   * Lee la clave legacy, envía cada transacción al backend y limpia localStorage.
   */
  private migrateLocalTransactions(): void {
    const LS_KEY = 'honeybalance_transacciones_personal';
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;

      const localTxs = JSON.parse(raw) as Array<{
        id?: number;
        fecha: string;
        descripcion?: string;
        monto: number;
        categoria?: string;
      }>;

      if (!Array.isArray(localTxs) || localTxs.length === 0) {
        localStorage.removeItem(LS_KEY);
        return;
      }

      import('../../features/transacciones/services/transacciones.service').then((m) => {
        const txSvc = this.injector.get(m.TransaccionesService);
        let completed = 0;
        const total = localTxs.length;

        for (const tx of localTxs) {
          const tipo = tx.monto >= 0 ? 'ingreso' : 'gasto';
          const dto = {
            nombre: (tx.descripcion || 'Sin descripción').slice(0, 200),
            monto: Math.abs(tx.monto),
            tipo: tipo as 'ingreso' | 'gasto',
            fecha: tx.fecha,
            categoria: tx.categoria,
            usuarioId: this.getCurrentUserId()!,
          };

          txSvc.crear(dto).subscribe({
            next: () => {
              completed++;
              if (completed === total) {
                localStorage.removeItem(LS_KEY);
                this.toast.success(
                  `${total} transacciones migradas al servidor`,
                  'Datos sincronizados',
                );
              }
            },
            error: (err) => {
              console.error('[AuthService] Error migrando transacción:', err);
            },
          });
        }
      });
    } catch {
      console.error('[AuthService] Error leyendo transacciones locales para migración');
    }
  }

  /**
   * Migra entornos personales de localStorage al backend (one-time).
   * Lee las claves de cada módulo, envía al backend y deja localStorage como cache.
   */
  private migrateLocalEntornos(): void {
    const userId = this.getCurrentUserId();
    if (!userId) return;

    import('../../features/entornos-personales/constants/modulos.constants').then(
      ({ ACTIVE_MODULO_CLAVES }) => {
        const modulesWithData: {
          clave: string;
          registros: Array<{
            titulo?: string;
            subtitulo?: string;
            valorPrincipal?: string;
            etiqueta?: string;
            datos?: Record<string, unknown>;
          }>;
        }[] = [];

        for (const clave of ACTIVE_MODULO_CLAVES) {
          const raw = this.userStorage.getItem<(typeof modulesWithData)[number]['registros']>(`entorno_${clave}`);
          if (raw && Array.isArray(raw) && raw.length > 0) {
            modulesWithData.push({ clave, registros: raw });
          }
        }

        if (modulesWithData.length === 0) return;

        import('../../features/entornos-personales/services/entornos-api.service').then((m) => {
          const entornosApi = this.injector.get(m.EntornosApiService);

          // First check if user already has data on the backend
          entornosApi.obtenerTodos().subscribe({
            next: (existing) => {
              // If user already has backend data, skip migration (already migrated)
              if (existing.length > 0) return;

              let totalMigrated = 0;
              const totalToMigrate = modulesWithData.reduce(
                (sum, mod) => sum + mod.registros.length,
                0,
              );

              for (const { clave, registros } of modulesWithData) {
                for (const registro of registros) {
                  const dto = {
                    moduloClave: clave,
                    titulo: registro.titulo || 'Sin título',
                    subtitulo: registro.subtitulo,
                    valorPrincipal: registro.valorPrincipal,
                    etiqueta: registro.etiqueta,
                    datosJson: JSON.stringify(registro.datos || {}),
                  };

                  entornosApi.crear(dto).subscribe({
                    next: () => {
                      totalMigrated++;
                      if (totalMigrated === totalToMigrate) {
                        this.toast.success(
                          `${totalMigrated} registros de entornos migrados al servidor`,
                          'Entornos sincronizados',
                        );
                      }
                    },
                    error: (err) => {
                      console.error(`[AuthService] Error migrando entorno ${clave}:`, err);
                    },
                  });
                }
              }
            },
            error: (err) => {
              console.error('[AuthService] Error verificando entornos existentes:', err);
            },
          });
        });
      },
    );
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

  /** Borra la cuenta y todos sus datos en la API. La contraseña solo se exige si la cuenta la tiene. */
  eliminarCuenta(password?: string): Observable<void> {
    return this.http
      .delete<void>(`${this.API_URL}/cuenta`, { body: { password: password ?? null } })
      .pipe(catchError(this.handleError.bind(this)));
  }

  obtenerSesiones(): Observable<SesionUsuario[]> {
    return this.http
      .get<SesionUsuario[]>(`${environment.apiBase}/Sesiones`)
      .pipe(catchError(this.handleError.bind(this)));
  }

  /**
   * Refrescar datos del usuario desde el backend
   */
  refreshUserData(): Observable<StoredUser> {
    return this.http.get<StoredUser>(`${this.API_URL}/me`).pipe(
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
      tap(() => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Restablecer contraseña con token
   */
  resetPassword(request: ResetPasswordRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API_URL}/reset-password`, request).pipe(
      tap(() => {}),
      catchError(this.handleError.bind(this)),
    );
  }

  /**
   * Verificar si el usuario tiene rol SuperAdmin (lee del JWT decodificado)
   */
  isSuperAdmin(): boolean {
    const payload = this.tokenService.decodeToken();
    return payload?.role === 'SuperAdmin';
  }

  isAdministrador(): boolean {
    const payload = this.tokenService.decodeToken();
    return payload?.role === 'Administrador';
  }

  isAdminOrSuperAdmin(): boolean {
    const role = this.tokenService.decodeToken()?.role;
    return role === 'SuperAdmin' || role === 'Administrador';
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
  getCurrentUser(): StoredUser | null {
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
    void vaciarDatosSinConexion();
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
  getUser(_options: { forceRefresh?: boolean } = {}): Observable<StoredUser | null> {
    const user = this.tokenService.getUserInfo();
    return new Observable((observer) => {
      observer.next(user);
      observer.complete();
    });
  }

  /**
   * Obtener información completa del usuario desde el backend
   */
  getMe(): Observable<StoredUser> {
    return this.http.get<StoredUser>(`${this.API_URL}/me`).pipe(catchError(this.handleError.bind(this)));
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
      const msg = (e: { message?: string; mensaje?: string } | null) => e?.message || e?.mensaje;
      if (error.status === 401) {
        errorMessage = 'Credenciales inválidas';
      } else if (error.status === 400) {
        errorMessage = msg(error.error) || 'Datos inválidos';
      } else if (error.status === 404) {
        errorMessage = msg(error.error) || 'Usuario no encontrado';
      } else if (error.status === 409) {
        errorMessage = msg(error.error) || 'El email ya está registrado';
      } else if (error.status === 500) {
        errorMessage = 'Error en el servidor. Intente más tarde';
      } else {
        errorMessage = msg(error.error) || `Error ${error.status}`;
      }
    }

    console.error('Error AuthService:', errorMessage, error);
    return throwError(() => new Error(errorMessage));
  }
}
