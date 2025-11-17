import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { finalize, shareReplay, tap } from 'rxjs/operators';
import {
  ApiService,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  User,
} from './api.service';
import { ToastService } from './toast.service';

export interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: User | null;
}

const STORAGE_KEY = 'hb_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly stateSubject = new BehaviorSubject<AuthState>({
    isAuthenticated: false,
    token: null,
    user: null,
  });

  readonly state$ = this.stateSubject.asObservable();
  private userRequest$?: Observable<User>;

  constructor(private api: ApiService, private toast: ToastService) {
    // Rehidratar desde storage si existe
    const token = this.getStoredToken();
    if (token) {
      this.stateSubject.next({ isAuthenticated: true, token, user: null });
    }
  }

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.api.login(payload).pipe(
      tap((res) => {
        this.persistToken(res.token);
        this.stateSubject.next({ isAuthenticated: true, token: res.token, user: res.user ?? null });
        this.toast.success('Login exitoso');
      })
    );
  }

  register(payload: RegisterRequest): Observable<RegisterResponse> {
    return this.api.register(payload).pipe(
      tap(() => {
        this.toast.success('Registro exitoso');
      })
    );
  }

  logout(): void {
    const token = this.getToken();

    // Si existe un token, intentar eliminar la sesión del backend
    if (token) {
      // Buscar la sesión por token y eliminarla
      this.api.getCurrentUser(token).subscribe({
        next: () => {
          // La sesión existe, podemos intentar limpiarla
          // Por ahora solo limpiamos localmente
          this.clearLocalSession();
        },
        error: () => {
          // Si hay error, igual limpiamos localmente
          this.clearLocalSession();
        },
      });
    } else {
      this.clearLocalSession();
    }
  }

  private clearLocalSession(): void {
    this.clearToken();
    this.stateSubject.next({ isAuthenticated: false, token: null, user: null });
    this.toast.info('Sesión cerrada');
  }

  /** Devuelve el token actual (si existe) */
  getToken(): string | null {
    return this.stateSubject.value.token;
  }

  /**
   * Obtiene el usuario actual. Usa caché en memoria para evitar múltiples llamadas.
   * Si ya existe en el estado y no se solicita refresh, retorna el valor cacheado.
   */
  getUser(options: { forceRefresh?: boolean } = {}): Observable<User | null> {
    const { forceRefresh = false } = options;
    const state = this.stateSubject.value;

    if (!state.isAuthenticated || !state.token) {
      return of(null);
    }

    if (!forceRefresh && state.user) {
      return of(state.user);
    }

    if (!forceRefresh && this.userRequest$) {
      return this.userRequest$;
    }

    this.userRequest$ = this.api.getCurrentUser(state.token).pipe(
      tap((user) => {
        const cur = this.stateSubject.value;
        this.stateSubject.next({ ...cur, user });
      }),
      shareReplay(1),
      finalize(() => {
        this.userRequest$ = undefined;
      })
    );

    return this.userRequest$;
  }

  private persistToken(token: string) {
    try {
      localStorage.setItem(STORAGE_KEY, token);
    } catch {}
  }

  private clearToken() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }

  private getStoredToken(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }
}
