/**
 * @fileoverview Servicio de Configuraciones de Usuario
 * @description Gestiona las configuraciones del usuario con integración backend
 *
 * ESTRATEGIA DE DATOS:
 * 1. BACKEND PRIMERO: Intenta cargar/guardar en /api/ConfiguracionesUsuario
 * 2. FALLBACK LOCAL: Si el backend falla, usa localStorage
 * 3. SINCRONIZACIÓN: Cuando el backend vuelve, sincroniza datos locales
 *
 * RUTAS DEL BACKEND UTILIZADAS:
 * - GET    /api/ConfiguracionesUsuario/usuario/{usuarioId} -> Obtener config del usuario
 * - POST   /api/ConfiguracionesUsuario                     -> Crear nueva config
 * - PUT    /api/ConfiguracionesUsuario/{id}                -> Actualizar config existente
 * - DELETE /api/ConfiguracionesUsuario/{id}                -> Eliminar config
 * - POST   /api/ConfiguracionesUsuario/usuario/{usuarioId}/marcar-veterano -> Marcar como veterano
 *
 * LIMITACIONES DEL BACKEND:
 * - No soporta notificaciones push/email (solo local)
 * - No soporta almacenamiento de archivos de imagen (avatar como base64 en localStorage)
 * - No tiene endpoint de cambio de contraseña en este controlador (usa /auth/cambiar-password)
 */

import { Injectable, inject, signal } from '@angular/core';
import { devLog, devWarn } from '../utils/logger.util';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError, BehaviorSubject } from 'rxjs';
import { catchError, tap, map, finalize } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';
import { UserStorageService } from './user-storage.service';
import {
  ConfiguracionUsuario,
  CrearConfiguracionDto,
  ActualizarConfiguracionDto,
  ConfiguracionLocal,
  CONFIGURACION_LOCAL_DEFAULT,
} from '../models/configuracion-usuario.model';

/**
 * Claves de localStorage para configuración
 * NOTA: Estas claves se usan a través de UserStorageService que agrega
 * el prefijo del usuario automáticamente: honeybalance_{userId}_{key}
 */
const STORAGE_KEYS = {
  CONFIG_LOCAL: 'configuracion_local',
  AVATAR: 'user_avatar',
  PROFILE: 'profile',
  PREFERENCES: 'preferences',
  NOTIFICATIONS: 'notifications',
} as const;

/** Solo un error de red o del servidor indica que la API no está disponible; un 4xx es una respuesta válida. */
function esFalloDeServidor(error: HttpErrorResponse): boolean {
  return error.status === 0 || error.status >= 500;
}

function mensajeDeError(error: HttpErrorResponse, porDefecto: string): string {
  return error.error?.mensaje ?? error.error?.message ?? porDefecto;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionesUsuarioService {
  private http = inject(HttpClient);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private userStorage = inject(UserStorageService);

  private readonly API_URL = `${environment.apiBase}/ConfiguracionesUsuario`;

  // Estado de la configuración
  private configSubject = new BehaviorSubject<ConfiguracionUsuario | null>(null);
  public config$ = this.configSubject.asObservable();

  // Estado de carga y conexión
  public loading = signal<boolean>(false);
  public backendDisponible = signal<boolean>(true);
  public ultimoError = signal<string | null>(null);

  // Configuración combinada (backend + local)
  private configLocalSubject = new BehaviorSubject<ConfiguracionLocal>(CONFIGURACION_LOCAL_DEFAULT);
  public configLocal$ = this.configLocalSubject.asObservable();

  /** ID del usuario cargado actualmente */
  private loadedUserId: number | null = null;

  constructor() {
    // Cargar configuración inicial solo si hay usuario autenticado
    const currentUserId = this.userStorage.getCurrentUserId();
    if (currentUserId) {
      devLog('[ConfigService] 🔄 Inicializando con usuario:', currentUserId);
      this.loadedUserId = currentUserId;
      this.cargarConfiguracionLocal();
      this.obtenerConfiguracion().subscribe();
    } else {
      devLog('[ConfigService] 📂 Sin usuario autenticado, usando valores por defecto');
    }
  }

  // ============================================
  // MÉTODOS PRINCIPALES - INTEGRACIÓN BACKEND
  // ============================================

  /**
   * Obtiene la configuración del usuario actual
   * ESTRATEGIA: Backend primero, fallback a localStorage
   */
  obtenerConfiguracion(): Observable<ConfiguracionUsuario | null> {
    const usuarioId = this.obtenerUsuarioId();
    if (!usuarioId) {
      devWarn('[ConfigService] No hay usuario autenticado');
      return of(null);
    }

    this.loading.set(true);
    this.ultimoError.set(null);

    return this.http.get<ConfiguracionUsuario>(`${this.API_URL}/usuario/${usuarioId}`).pipe(
      tap((config) => {
        devLog('[ConfigService] ✅ Configuración obtenida del backend:', config);
        this.configSubject.next(config);
        this.backendDisponible.set(true);

        // Sincronizar con configuración local
        this.sincronizarDesdeBackend(config);
      }),
      catchError((error: HttpErrorResponse) => {
        this.backendDisponible.set(!esFalloDeServidor(error));

        if (error.status === 404) {
          devLog('[ConfigService] 📝 Usuario sin configuración en backend, usando local');
          this.ultimoError.set(null);
          return of(null);
        }

        console.error('[ConfigService] Error al obtener configuración del backend:', error.status, error.message);
        this.ultimoError.set('No se pudo conectar con el servidor');
        return of(null);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /**
   * Crea una nueva configuración para el usuario
   * Solo se usa si no existe configuración previa en el backend
   */
  crearConfiguracion(dto: CrearConfiguracionDto): Observable<ConfiguracionUsuario> {
    this.loading.set(true);

    return this.http.post<ConfiguracionUsuario>(this.API_URL, dto).pipe(
      tap((config) => {
        devLog('[ConfigService] ✅ Configuración creada en backend:', config);
        this.configSubject.next(config);
        this.backendDisponible.set(true);
        this.toast.success('Configuración guardada correctamente');
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('[ConfigService] ❌ Error al crear configuración:', error);
        if (!esFalloDeServidor(error)) {
          this.ultimoError.set('Error al guardar configuración');
          this.toast.error(mensajeDeError(error, 'No se pudo guardar la configuración'));
          return throwError(() => error);
        }
        this.backendDisponible.set(false);
        this.ultimoError.set('Error al guardar configuración');

        // Fallback: guardar localmente
        this.guardarConfiguracionLocal({
          ...this.configLocalSubject.value,
          moneda: dto.monedaPreferida || 'COP',
          idioma: dto.idioma || 'es',
          tema: dto.tema || 'dark',
          formatoFecha: dto.formatoFecha || 'DD/MM/YYYY',
          nombreUsuario: dto.nombreUsuario,
          sincronizadoConBackend: false,
        });

        this.toast.warning('Guardado localmente (sin conexión al servidor)');
        return throwError(() => error);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /**
   * Actualiza la configuración existente del usuario
   * @param id - ID de la configuración (configuracionId del backend)
   * @param dto - Datos a actualizar
   */
  actualizarConfiguracion(
    id: number,
    dto: ActualizarConfiguracionDto,
  ): Observable<ConfiguracionUsuario> {
    this.loading.set(true);

    return this.http.put<ConfiguracionUsuario>(`${this.API_URL}/${id}`, dto).pipe(
      tap((config) => {
        devLog('[ConfigService] ✅ Configuración actualizada en backend:', config);
        this.configSubject.next(config);
        this.backendDisponible.set(true);

        // Actualizar local también
        this.sincronizarDesdeBackend(config);
        this.toast.success('Configuración actualizada');
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('[ConfigService] ❌ Error al actualizar configuración:', error);
        if (!esFalloDeServidor(error)) {
          this.ultimoError.set('Error al actualizar configuración');
          this.toast.error(mensajeDeError(error, 'No se pudo actualizar la configuración'));
          return throwError(() => error);
        }
        this.backendDisponible.set(false);
        this.ultimoError.set('Error al actualizar configuración');

        // Fallback: guardar localmente
        this.guardarConfiguracionLocal({
          ...this.configLocalSubject.value,
          ...dto,
          moneda: dto.monedaPreferida || this.configLocalSubject.value.moneda,
          sincronizadoConBackend: false,
        } as ConfiguracionLocal);

        this.toast.warning('Guardado localmente (pendiente de sincronización)');
        return throwError(() => error);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /**
   * Guarda o actualiza la configuración
   * Detecta automáticamente si debe crear o actualizar
   * IMPORTANTE: Actualiza configLocal$ inmediatamente para respuesta en tiempo real de la UI
   */
  guardarConfiguracion(
    datos: Partial<ConfiguracionLocal>,
  ): Observable<ConfiguracionUsuario | null> {
    const configActual = this.configSubject.value;
    const usuarioId = this.obtenerUsuarioId();

    // ⚡ ACTUALIZAR LOCAL INMEDIATAMENTE para respuesta instantánea de UI
    const configLocalActualizada: ConfiguracionLocal = {
      ...this.configLocalSubject.value,
      ...datos,
      ultimaActualizacion: new Date().toISOString(),
    };
    this.guardarConfiguracionLocal(configLocalActualizada);
    devLog(
      '[ConfigService] ⚡ Config local actualizada inmediatamente:',
      configLocalActualizada,
    );

    if (!usuarioId) {
      devWarn('[ConfigService] No hay usuario - guardado solo localmente');
      return of(null);
    }

    const dto: ActualizarConfiguracionDto = {
      monedaPreferida: datos.moneda,
      idioma: datos.idioma,
      tema: datos.tema,
      formatoFecha: datos.formatoFecha,
      nombreUsuario: datos.nombreUsuario,
    };

    if (configActual?.configuracionId) {
      // Actualizar existente
      return this.actualizarConfiguracion(configActual.configuracionId, dto);
    } else {
      // Crear nueva
      const crearDto: CrearConfiguracionDto = {
        usuarioId,
        ...dto,
      };
      return this.crearConfiguracion(crearDto);
    }
  }

  /**
   * Elimina la configuración del usuario (para privacidad/datos)
   */
  eliminarConfiguracion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`).pipe(
      tap(() => {
        devLog('[ConfigService] ✅ Configuración eliminada del backend');
        this.configSubject.next(null);
        this.toast.success('Datos de configuración eliminados');
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('[ConfigService] ❌ Error al eliminar configuración:', error);
        this.toast.error('Error al eliminar configuración');
        return throwError(() => error);
      }),
    );
  }

  /**
   * Marca al usuario como veterano (endpoint especial del backend)
   */
  marcarComoVeterano(): Observable<ConfiguracionUsuario> {
    const usuarioId = this.obtenerUsuarioId();
    if (!usuarioId) {
      return throwError(() => new Error('No hay usuario autenticado'));
    }

    return this.http
      .post<ConfiguracionUsuario>(`${this.API_URL}/usuario/${usuarioId}/marcar-veterano`, {})
      .pipe(
        tap((config) => {
          devLog('[ConfigService] ✅ Usuario marcado como veterano');
          this.configSubject.next(config);
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('[ConfigService] ❌ Error al marcar como veterano:', error);
          return throwError(() => error);
        }),
      );
  }

  // ============================================
  // MÉTODOS DE FALLBACK LOCAL (LOCALSTORAGE)
  // ============================================

  /**
   * Carga la configuración desde localStorage (segregada por usuario)
   */
  private cargarConfiguracionLocal(): void {
    try {
      const stored = this.userStorage.getItem<ConfiguracionLocal>(STORAGE_KEYS.CONFIG_LOCAL);
      if (stored) {
        this.configLocalSubject.next({ ...CONFIGURACION_LOCAL_DEFAULT, ...stored });
        devLog(
          '[ConfigService] 📂 Configuración local cargada para usuario:',
          this.userStorage.getCurrentUserId(),
        );
      } else {
        // Migrar datos antiguos si existen
        this.migrarDatosAntiguos();
      }
    } catch (error) {
      console.warn('[ConfigService] Error al cargar configuración local desde localStorage:', error);
      this.configLocalSubject.next(CONFIGURACION_LOCAL_DEFAULT);
    }
  }

  /**
   * Guarda la configuración en localStorage (fallback, segregada por usuario)
   */
  guardarConfiguracionLocal(config: ConfiguracionLocal): void {
    try {
      config.ultimaActualizacion = new Date().toISOString();
      this.userStorage.setItem(STORAGE_KEYS.CONFIG_LOCAL, config);
      this.configLocalSubject.next(config);
      devLog(
        '[ConfigService] 💾 Configuración guardada localmente para usuario:',
        this.userStorage.getCurrentUserId(),
      );
    } catch (error) {
      console.error('[ConfigService] Error al guardar localmente:', error);
    }
  }

  /**
   * Sincroniza configuración local desde datos del backend
   */
  private sincronizarDesdeBackend(config: ConfiguracionUsuario): void {
    const local = this.configLocalSubject.value;
    const actualizado: ConfiguracionLocal = {
      ...local,
      moneda: config.monedaPreferida || local.moneda,
      idioma: config.idioma || local.idioma,
      tema: config.tema || local.tema,
      formatoFecha: config.formatoFecha || local.formatoFecha,
      nombreUsuario: config.nombreUsuario,
      sincronizadoConBackend: true,
      ultimaActualizacion: new Date().toISOString(),
    };
    this.guardarConfiguracionLocal(actualizado);
  }

  /**
   * Migra datos de versiones anteriores del localStorage
   */
  private migrarDatosAntiguos(): void {
    const preferences = this.userStorage.getItem<any>(STORAGE_KEYS.PREFERENCES);
    const notifications = this.userStorage.getItem<any>(STORAGE_KEYS.NOTIFICATIONS);
    const profile = this.userStorage.getItem<any>(STORAGE_KEYS.PROFILE);

    let config = { ...CONFIGURACION_LOCAL_DEFAULT };

    if (preferences) {
      try {
        config.moneda = preferences.moneda || config.moneda;
        config.idioma = preferences.idioma || config.idioma;
        config.tema = preferences.tema || config.tema;
        config.formatoFecha = preferences.formatoFecha || config.formatoFecha;
      } catch {}
    }

    if (notifications) {
      try {
        config.notificaciones = { ...config.notificaciones, ...notifications };
      } catch {}
    }

    if (profile) {
      try {
        config.nombreCompleto = profile.nombreCompleto;
        config.nombreUsuario = profile.username;
      } catch {}
    }

    this.guardarConfiguracionLocal(config);
    devLog('[ConfigService] 🔄 Datos antiguos migrados');
  }

  // ============================================
  // MÉTODOS ESPECÍFICOS POR SECCIÓN
  // ============================================

  /**
   * NOTIFICACIONES: Solo localStorage (backend no soporta)
   * DOCUMENTACIÓN: El backend no tiene campos para preferencias de notificaciones.
   * Se almacenan localmente y se sincronizan manualmente si se agrega soporte futuro.
   */
  guardarNotificaciones(notificaciones: ConfiguracionLocal['notificaciones']): void {
    const config = this.configLocalSubject.value;
    config.notificaciones = notificaciones;
    this.guardarConfiguracionLocal(config);
    // También mantener compatibilidad con formato antiguo (segregado por usuario)
    this.userStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, notificaciones);
    this.toast.success('Notificaciones actualizadas');
  }

  obtenerNotificaciones(): ConfiguracionLocal['notificaciones'] {
    return this.configLocalSubject.value.notificaciones;
  }

  /**
   * AVATAR: Solo localStorage (backend no soporta archivos)
   * DOCUMENTACIÓN: El backend tiene campo avatarUrl pero no endpoint de upload.
   * Se almacena como base64 en localStorage segregado por usuario. Máximo recomendado: 500KB.
   */
  guardarAvatar(base64: string): void {
    try {
      this.userStorage.setItem(STORAGE_KEYS.AVATAR, base64);
      const config = this.configLocalSubject.value;
      config.avatarBase64 = base64;
      this.guardarConfiguracionLocal(config);
      devLog(
        '[ConfigService] 🖼️ Avatar guardado localmente para usuario:',
        this.userStorage.getCurrentUserId(),
      );
    } catch (error) {
      console.error('[ConfigService] Error al guardar avatar (posible exceso de tamaño):', error);
      this.toast.error('La imagen es demasiado grande. Usa una imagen más pequeña.');
    }
  }

  obtenerAvatar(): string | null {
    return this.userStorage.getItem<string>(STORAGE_KEYS.AVATAR);
  }

  eliminarAvatar(): void {
    this.userStorage.removeItem(STORAGE_KEYS.AVATAR);
    const config = this.configLocalSubject.value;
    config.avatarBase64 = undefined;
    this.guardarConfiguracionLocal(config);
  }

  // ============================================
  // DATOS Y PRIVACIDAD
  // ============================================

  /**
   * Limpia todos los datos locales del usuario actual
   */
  limpiarDatosLocales(): boolean {
    try {
      this.userStorage.clearUserData();
      this.configLocalSubject.next({
        ...CONFIGURACION_LOCAL_DEFAULT,
        ultimaActualizacion: new Date().toISOString(),
      });
      this.ultimoError.set(null);
      devLog(
        '[ConfigService] 🗑️ Datos locales eliminados para usuario:',
        this.userStorage.getCurrentUserId(),
      );
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? `No se pudieron limpiar los datos locales: ${error.message}`
          : 'No se pudieron limpiar los datos locales';
      this.ultimoError.set(message);
      console.error('[ConfigService] ❌ Error al limpiar datos locales:', error);
      return false;
    }
  }

  /**
   * Exporta todos los datos del usuario
   */
  exportarDatos(): object {
    const configLocal = this.configLocalSubject.value;
    const configBackend = this.configSubject.value;

    return {
      configuracionBackend: configBackend,
      configuracionLocal: configLocal,
      avatar: this.obtenerAvatar() ? '[IMAGEN BASE64 INCLUIDA]' : null,
      fechaExportacion: new Date().toISOString(),
      version: '1.0',
    };
  }

  // ============================================
  // UTILIDADES
  // ============================================

  /**
   * Obtiene el ID del usuario autenticado
   */
  private obtenerUsuarioId(): number | null {
    const user = this.auth.getCurrentUser();
    return user?.usuarioId || user?.id || null;
  }

  /**
   * Obtiene la configuración actual (local + backend combinados)
   */
  obtenerConfiguracionCombinada(): ConfiguracionLocal {
    return this.configLocalSubject.value;
  }

  /**
   * Verifica si hay cambios pendientes de sincronizar
   */
  tieneCambiosPendientes(): boolean {
    return !this.configLocalSubject.value.sincronizadoConBackend;
  }

  /**
   * Intenta sincronizar cambios pendientes con el backend
   */
  sincronizarPendientes(): Observable<ConfiguracionUsuario | null> {
    if (!this.tieneCambiosPendientes()) {
      return of(null);
    }

    const local = this.configLocalSubject.value;
    return this.guardarConfiguracion(local);
  }

  // ============================================
  // MÉTODOS DE RECARGA Y LIMPIEZA (para AuthService)
  // ============================================

  /**
   * Recarga la configuración para el usuario actual
   * Debe llamarse después de login para cargar la configuración correcta
   */
  reloadForCurrentUser(): void {
    const currentUserId = this.userStorage.getCurrentUserId();
    devLog('[ConfigService] 🔄 Recargando configuración para usuario:', currentUserId);

    // Actualizar el ID del usuario cargado
    this.loadedUserId = currentUserId;

    // Resetear a valores por defecto primero
    this.configSubject.next(null);
    this.configLocalSubject.next(CONFIGURACION_LOCAL_DEFAULT);

    if (!currentUserId) {
      devLog('[ConfigService] ⚠️ No hay usuario autenticado');
      return;
    }

    // Cargar la configuración local del usuario correcto
    this.cargarConfiguracionLocal();

    // Intentar cargar del backend
    this.obtenerConfiguracion().subscribe({
      next: (config) => {
        if (config) {
          devLog(
            '[ConfigService] ✅ Configuración del backend cargada para usuario:',
            currentUserId,
          );
        } else {
          devLog(
            '[ConfigService] 📂 Usuario sin configuración en backend, usando local/default',
          );
        }
      },
      error: (err) => {
        devWarn('[ConfigService] ⚠️ Error cargando del backend:', err);
      },
    });
  }

  /**
   * Limpia la configuración en memoria (para logout)
   * Se llama ANTES de eliminar el token
   */
  clear(): void {
    devLog('[ConfigService] 🗑️ Limpiando configuración en memoria');
    this.loadedUserId = null;
    this.configSubject.next(null);
    this.configLocalSubject.next(CONFIGURACION_LOCAL_DEFAULT);
  }
}
