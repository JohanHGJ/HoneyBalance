import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { tap, catchError, finalize, map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService, StorageKey } from '../../../core/services/user-storage.service';
import {
  MetaAhorroCreateDto,
  MetaAhorroUpdateDto,
  MetaAhorroResponseDto,
} from '../../../core/models/api-models';
import {
  Meta,
  MetaCategoria,
  getCategoriaInfo,
  CATEGORIAS_META,
  fromBackendResponse,
} from '../models/meta.model';

@Injectable({
  providedIn: 'root',
})
export class MetasService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private userStorage = inject(UserStorageService);

  /** ID del usuario actual cargado */
  private loadedUserId: number | null = null;

  private readonly API_URL = `${environment.apiBase}/MetasAhorro`;

  // ============================================
  // ESTADO REACTIVO
  // ============================================

  private metasSubject = new BehaviorSubject<Meta[]>([]);
  public metas$ = this.metasSubject.asObservable();

  // Signal para compatibilidad con código existente
  private metasSignal = signal<Meta[]>([]);
  readonly metas = this.metasSignal.asReadonly();

  // Estado de carga y conexión
  public loading = signal<boolean>(false);
  public backendDisponible = signal<boolean>(true);
  public ultimoError = signal<string | null>(null);
  public cargaInicial = signal<boolean>(false);

  // ============================================
  // COMPUTED SIGNALS (estadísticas)
  // ============================================

  readonly totalAhorrado = computed(() =>
    this.metasSignal()
      .filter((m) => !m.completada && m.activa !== false)
      .reduce((sum, meta) => sum + meta.montoActual, 0),
  );

  readonly totalObjetivo = computed(() =>
    this.metasSignal()
      .filter((m) => !m.completada && m.activa !== false)
      .reduce((sum, meta) => sum + meta.montoObjetivo, 0),
  );

  readonly progresoGeneral = computed(() => {
    const total = this.totalObjetivo();
    if (total === 0) return 0;
    return Math.min((this.totalAhorrado() / total) * 100, 100);
  });

  readonly metasActivas = computed(() =>
    this.metasSignal().filter((m) => !m.completada && m.activa !== false),
  );

  readonly metasCompletadas = computed(() =>
    this.metasSignal().filter((m) => m.completada === true),
  );

  readonly cantidadMetas = computed(() => this.metasSignal().length);

  readonly porCompletar = computed(() => Math.max(this.totalObjetivo() - this.totalAhorrado(), 0));

  readonly completadasCount = computed(() => this.metasCompletadas().length);

  constructor() {
    // 1. Cargar desde localStorage inmediatamente
    this.loadFromStorage();

    // 2. Sincronizar BehaviorSubject con Signal
    this.metasSubject.subscribe((metas) => {
      this.metasSignal.set(metas);
    });

    // 3. Intentar cargar del backend cuando haya usuario
    this.inicializarCargaAutomatica();
  }

  // ============================================
  // INICIALIZACIÓN Y SINCRONIZACIÓN
  // ============================================

  /**
   * Inicializa la carga automática cuando hay usuario autenticado
   */
  private inicializarCargaAutomatica(): void {
    this.auth.getUser().subscribe({
      next: (user) => {
        if (user && !this.cargaInicial()) {
          console.log('[MetasService] 🔄 Usuario detectado, cargando metas del backend...');
          this.cargarMetasDelBackend().subscribe({
            next: () => {
              this.cargaInicial.set(true);
              console.log('[MetasService] ✅ Metas sincronizadas desde backend');
            },
            error: () => {
              this.cargaInicial.set(true);
              console.log('[MetasService] ⚠️ Usando metas locales (backend no disponible)');
            },
          });
        }
      },
    });
  }

  /**
   * Carga las metas del usuario desde el backend
   */
  cargarMetasDelBackend(): Observable<Meta[]> {
    const usuarioId = this.obtenerUsuarioId();
    if (!usuarioId) {
      console.warn('[MetasService] No hay usuario autenticado');
      return of(this.metasSubject.value);
    }

    this.loading.set(true);
    this.ultimoError.set(null);

    return this.http.get<MetaAhorroResponseDto[]>(`${this.API_URL}/usuario/${usuarioId}`).pipe(
      map((response) => response.map(fromBackendResponse)),
      tap((metas) => {
        console.log('[MetasService] ✅ Metas obtenidas del backend:', metas.length);
        this.backendDisponible.set(true);

        // Mergear con metas locales no sincronizadas
        const metasLocalesNoSincronizadas = this.metasSubject.value.filter(
          (m) => !m.sincronizadoConBackend && !m.metaId,
        );

        const metasCombinadas = [...metas, ...metasLocalesNoSincronizadas];
        this.actualizarMetas(metasCombinadas);
      }),
      catchError((error: HttpErrorResponse) => {
        console.warn('[MetasService] ⚠️ Error al obtener metas:', error.status, error.message);
        this.backendDisponible.set(false);

        if (error.status === 404) {
          // Usuario sin metas - es normal
          this.ultimoError.set(null);
          return of([]);
        }

        this.ultimoError.set('No se pudo conectar con el servidor');
        return of(this.metasSubject.value);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /**
   * Fuerza la recarga de metas desde el backend
   */
  recargar(): Observable<Meta[]> {
    this.cargaInicial.set(false);
    return this.cargarMetasDelBackend();
  }

  // ============================================
  // OPERACIONES CRUD
  // ============================================

  /**
   * Crea una nueva meta
   * ESTRATEGIA: Intenta backend primero, fallback a localStorage
   */
  createMeta(data: {
    nombre: string;
    categoria: MetaCategoria;
    montoObjetivo: number;
    montoInicial?: number;
    fechaObjetivo?: string;
    descripcion?: string;
    prioridad?: number;
    color?: string;
  }): Observable<Meta> {
    const usuarioId = this.obtenerUsuarioId();
    const categoriaInfo = getCategoriaInfo(data.categoria);

    // Crear meta local primero (respuesta instantánea)
    const metaLocal: Meta = {
      id: this.generateId(),
      nombre: data.nombre.trim(),
      descripcion: data.descripcion,
      categoria: data.categoria,
      montoObjetivo: data.montoObjetivo,
      montoActual: data.montoInicial || 0,
      fechaObjetivo: data.fechaObjetivo,
      fechaCreacion: new Date().toISOString().split('T')[0],
      color: data.color || categoriaInfo.color,
      icono: categoriaInfo.icono,
      prioridad: data.prioridad,
      activa: true,
      completada: false,
      sincronizadoConBackend: false,
    };

    // Actualizar UI inmediatamente
    this.metasSubject.next([...this.metasSubject.value, metaLocal]);
    this.saveToStorage();

    // Si no hay usuario o no hay backend, solo guardar local
    if (!usuarioId) {
      // Meta guardada localmente, se sincronizará cuando haya usuario
      return of(metaLocal);
    }

    // Intentar guardar en backend
    const dto: MetaAhorroCreateDto = {
      nombre: data.nombre.trim(),
      descripcion: data.descripcion,
      montoObjetivo: data.montoObjetivo,
      montoActual: data.montoInicial || 0,
      usuarioId,
      fechaObjetivo: data.fechaObjetivo,
      color: data.color || categoriaInfo.color,
      icono: categoriaInfo.icono,
      prioridad: data.prioridad,
    };

    return this.http.post<MetaAhorroResponseDto>(this.API_URL, dto).pipe(
      map(fromBackendResponse),
      tap((metaBackend) => {
        console.log('[MetasService] ✅ Meta creada en backend:', metaBackend.metaId);
        this.backendDisponible.set(true);

        // Reemplazar meta local con la del backend
        const metasActualizadas = this.metasSubject.value.map((m) =>
          m.id === metaLocal.id ? metaBackend : m,
        );
        this.actualizarMetas(metasActualizadas);
        this.toast.success('Meta creada correctamente');
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('[MetasService] ❌ Error al crear meta:', error);
        this.backendDisponible.set(false);
        this.toast.warning('Meta guardada localmente (pendiente de sincronización)');
        return of(metaLocal);
      }),
    );
  }

  /**
   * Actualiza una meta existente
   */
  updateMeta(id: string, data: Partial<Meta>): Observable<Meta | null> {
    const metaActual = this.metasSubject.value.find((m) => m.id === id);
    if (!metaActual) {
      return of(null);
    }

    // Si se cambió la categoría, actualizar color e icono
    let color = data.color || metaActual.color;
    let icono = data.icono || metaActual.icono;
    if (data.categoria && data.categoria !== metaActual.categoria) {
      const categoriaInfo = getCategoriaInfo(data.categoria);
      color = categoriaInfo.color;
      icono = categoriaInfo.icono;
    }

    // Actualizar localmente primero
    const metaActualizada: Meta = {
      ...metaActual,
      ...data,
      color,
      icono,
      sincronizadoConBackend: false,
    };

    const metasActualizadas = this.metasSubject.value.map((m) =>
      m.id === id ? metaActualizada : m,
    );
    this.actualizarMetas(metasActualizadas);

    // Si tiene metaId, intentar actualizar en backend
    if (metaActual.metaId) {
      const dto: MetaAhorroUpdateDto = {
        nombre: metaActualizada.nombre,
        descripcion: metaActualizada.descripcion,
        montoObjetivo: metaActualizada.montoObjetivo,
        montoActual: metaActualizada.montoActual,
        fechaObjetivo: metaActualizada.fechaObjetivo,
        color: metaActualizada.color,
        icono: metaActualizada.icono,
        prioridad: metaActualizada.prioridad,
        activa: metaActualizada.activa,
        completada: metaActualizada.completada,
      };

      return this.http.put<MetaAhorroResponseDto>(`${this.API_URL}/${metaActual.metaId}`, dto).pipe(
        map(fromBackendResponse),
        tap((metaBackend) => {
          console.log('[MetasService] ✅ Meta actualizada en backend');
          this.backendDisponible.set(true);

          const metas = this.metasSubject.value.map((m) => (m.id === id ? metaBackend : m));
          this.actualizarMetas(metas);
          this.toast.success('Meta actualizada');
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('[MetasService] ❌ Error al actualizar:', error);
          this.backendDisponible.set(false);
          this.toast.warning('Actualización guardada localmente');
          return of(metaActualizada);
        }),
      );
    }

    this.toast.success('Meta actualizada');
    return of(metaActualizada);
  }

  /**
   * Actualiza solo el monto actual de una meta
   * Usa el endpoint PATCH optimizado
   */
  actualizarMonto(id: string, nuevoMonto: number): Observable<Meta | null> {
    const meta = this.metasSubject.value.find((m) => m.id === id);
    if (!meta) return of(null);

    // Reglas de negocio (Cambios 1–4):
    // - Una meta se considera completada cuando montoActual >= montoObjetivo.
    // - Si una meta completada recibe un retiro y baja del objetivo, vuelve a "en progreso".
    // Nota (conservadora): NO forzamos activa=false al completar para permitir retiros desde Ahorro.
    const objetivo = meta.montoObjetivo;
    const wasCompleted = meta.completada === true || (objetivo > 0 && meta.montoActual >= objetivo);
    const isCompletedNow = objetivo > 0 && nuevoMonto >= objetivo;
    const shouldReopen = wasCompleted && !isCompletedNow;

    // Actualizar localmente primero
    const metaActualizada: Meta = {
      ...meta,
      montoActual: nuevoMonto,
      porcentajeAvance:
        meta.montoObjetivo > 0
          ? Math.round((nuevoMonto / meta.montoObjetivo) * 100 * 100) / 100
          : 0,
      completada: isCompletedNow ? true : false,
      activa: shouldReopen ? true : meta.activa,
      fechaCompletada: isCompletedNow
        ? meta.fechaCompletada ?? new Date().toISOString()
        : shouldReopen
          ? undefined
          : meta.fechaCompletada,
      sincronizadoConBackend: false,
    };

    const metasActualizadas = this.metasSubject.value.map((m) =>
      m.id === id ? metaActualizada : m,
    );
    this.actualizarMetas(metasActualizadas);

    // Si tiene metaId, usar endpoint PATCH optimizado
    if (meta.metaId) {
      return this.http
        .patch<MetaAhorroResponseDto>(`${this.API_URL}/${meta.metaId}/monto`, nuevoMonto)
        .pipe(
          map(fromBackendResponse),
          tap((metaBackendRaw) => {
            console.log('[MetasService] ✅ Monto actualizado en backend');
            this.backendDisponible.set(true);

            const backendObjetivo = metaBackendRaw.montoObjetivo;
            const backendIsCompletedNow =
              backendObjetivo > 0 && metaBackendRaw.montoActual >= backendObjetivo;
            const backendShouldReopen = wasCompleted && !backendIsCompletedNow;

            const metaBackend: Meta = {
              ...metaBackendRaw,
              completada: backendIsCompletedNow,
              activa: backendShouldReopen ? true : metaBackendRaw.activa,
              fechaCompletada: backendIsCompletedNow
                ? metaBackendRaw.fechaCompletada ?? new Date().toISOString()
                : backendShouldReopen
                  ? undefined
                  : metaBackendRaw.fechaCompletada,
            };

            const metas = this.metasSubject.value.map((m) => (m.id === id ? metaBackend : m));
            this.actualizarMetas(metas);
          }),
          catchError((error: HttpErrorResponse) => {
            console.error('[MetasService] ❌ Error al actualizar monto:', error);
            this.backendDisponible.set(false);
            return of(metaActualizada);
          }),
        );
    }

    return of(metaActualizada);
  }

  /**
   * Marca una meta como completada
   */
  completarMeta(id: string): Observable<boolean> {
    const meta = this.metasSubject.value.find((m) => m.id === id);
    if (!meta) return of(false);

    // Actualizar localmente primero
    const metaCompletada: Meta = {
      ...meta,
      completada: true,
      activa: false,
      fechaCompletada: new Date().toISOString(),
      sincronizadoConBackend: false,
    };

    const metasActualizadas = this.metasSubject.value.map((m) =>
      m.id === id ? metaCompletada : m,
    );
    this.actualizarMetas(metasActualizadas);

    // Si tiene metaId, usar endpoint especial
    if (meta.metaId) {
      return this.http
        .post<{ mensaje: string }>(`${this.API_URL}/${meta.metaId}/completar`, {})
        .pipe(
          tap(() => {
            console.log('[MetasService] ✅ Meta marcada como completada en backend');
            this.backendDisponible.set(true);

            // Actualizar como sincronizada
            const metas = this.metasSubject.value.map((m) =>
              m.id === id ? { ...m, sincronizadoConBackend: true } : m,
            );
            this.actualizarMetas(metas);
            this.toast.success('¡Meta completada! 🎉');
          }),
          map(() => true),
          catchError((error: HttpErrorResponse) => {
            console.error('[MetasService] ❌ Error al completar meta:', error);
            this.backendDisponible.set(false);
            this.toast.warning('Meta completada localmente');
            return of(true);
          }),
        );
    }

    this.toast.success('¡Meta completada! 🎉');
    return of(true);
  }

  /**
   * Elimina una meta
   */
  deleteMeta(id: string): Observable<boolean> {
    const meta = this.metasSubject.value.find((m) => m.id === id);
    if (!meta) return of(false);

    // Eliminar localmente primero
    const metasFiltradas = this.metasSubject.value.filter((m) => m.id !== id);
    this.actualizarMetas(metasFiltradas);

    // Si tiene metaId, eliminar en backend
    if (meta.metaId) {
      return this.http.delete<{ mensaje: string }>(`${this.API_URL}/${meta.metaId}`).pipe(
        tap(() => {
          console.log('[MetasService] ✅ Meta eliminada del backend');
          this.backendDisponible.set(true);
          this.toast.success('Meta eliminada');
        }),
        map(() => true),
        catchError((error: HttpErrorResponse) => {
          console.error('[MetasService] ❌ Error al eliminar meta:', error);
          this.backendDisponible.set(false);

          if (error.status === 404) {
            // Ya no existe en backend, todo bien
            return of(true);
          }

          // Restaurar la meta localmente y marcarla para eliminar después
          const metasRestauradas = [
            ...this.metasSubject.value,
            { ...meta, pendienteEliminar: true },
          ];
          this.actualizarMetas(metasRestauradas);
          this.toast.warning('Se eliminará cuando haya conexión');
          return of(false);
        }),
      );
    }

    this.toast.success('Meta eliminada');
    return of(true);
  }

  // ============================================
  // MÉTODOS DE CONSULTA
  // ============================================

  /**
   * Obtiene una meta por ID
   */
  getMeta(id: string): Meta | undefined {
    return this.metasSubject.value.find((m) => m.id === id);
  }

  /**
   * Verifica si una meta está vencida
   */
  isMetaVencida(meta: Meta): boolean {
    if (!meta.fechaObjetivo || meta.completada) return false;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaObjetivo = new Date(meta.fechaObjetivo);
    return fechaObjetivo < hoy && meta.montoActual < meta.montoObjetivo;
  }

  /**
   * Calcula el porcentaje de progreso de una meta
   */
  getProgreso(meta: Meta): number {
    if (meta.montoObjetivo === 0) return 0;
    return Math.min((meta.montoActual / meta.montoObjetivo) * 100, 100);
  }

  /**
   * Obtiene las categorías disponibles
   */
  getCategorias() {
    return CATEGORIAS_META;
  }

  // ============================================
  // MÉTODOS DE SINCRONIZACIÓN
  // ============================================

  /**
   * Sincroniza las metas locales pendientes con el backend
   */
  sincronizarPendientes(): Observable<void> {
    const pendientes = this.metasSubject.value.filter(
      (m) => !m.sincronizadoConBackend && !m.metaId,
    );

    if (pendientes.length === 0) {
      return of(undefined);
    }

    console.log('[MetasService] 🔄 Sincronizando', pendientes.length, 'metas pendientes...');

    // Crear cada meta pendiente en el backend
    const observables = pendientes.map((meta) =>
      this.createMeta({
        nombre: meta.nombre,
        categoria: meta.categoria,
        montoObjetivo: meta.montoObjetivo,
        montoInicial: meta.montoActual,
        fechaObjetivo: meta.fechaObjetivo,
        descripcion: meta.descripcion,
        prioridad: meta.prioridad,
      }),
    );

    // Ejecutar secuencialmente
    return new Observable((subscriber) => {
      Promise.all(observables.map((obs) => obs.toPromise()))
        .then(() => {
          console.log('[MetasService] ✅ Sincronización completada');
          subscriber.next();
          subscriber.complete();
        })
        .catch((error) => {
          console.error('[MetasService] ❌ Error en sincronización:', error);
          subscriber.error(error);
        });
    });
  }

  /**
   * Verifica si hay metas pendientes de sincronizar
   */
  tienePendientes(): boolean {
    return this.metasSubject.value.some((m) => !m.sincronizadoConBackend);
  }

  // ============================================
  // MÉTODOS PRIVADOS
  // ============================================

  /**
   * Obtiene el ID del usuario actual
   */
  private obtenerUsuarioId(): number | null {
    const user = this.auth.getCurrentUser();
    return user?.usuarioId ? Number(user.usuarioId) : null;
  }

  /**
   * Genera un ID único para una nueva meta local
   */
  private generateId(): string {
    return `meta_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Actualiza las metas en el BehaviorSubject y localStorage
   */
  private actualizarMetas(metas: Meta[]): void {
    this.metasSubject.next(metas);
    this.saveToStorage();
  }

  /**
   * Carga las metas desde localStorage segregado por usuario
   */
  private loadFromStorage(): void {
    try {
      this.loadedUserId = this.userStorage.getCurrentUserId();
      const metas = this.userStorage.getItem<Meta[]>(StorageKey.METAS);
      if (metas) {
        this.metasSubject.next(metas);
        console.log(
          `[MetasService] 📂 Metas cargadas desde localStorage para usuario ${this.loadedUserId}:`,
          metas.length,
        );
      } else {
        this.metasSubject.next([]);
      }
    } catch (error) {
      console.error('[MetasService] Error al cargar desde localStorage:', error);
      this.metasSubject.next([]);
    }
  }

  /**
   * Guarda las metas en localStorage segregado por usuario
   */
  private saveToStorage(): void {
    try {
      this.userStorage.setItem(StorageKey.METAS, this.metasSubject.value);
    } catch (error) {
      console.error('[MetasService] Error al guardar en localStorage:', error);
    }
  }

  /**
   * Recarga las metas si el usuario cambió
   * Debe llamarse después de login/logout
   */
  reloadForCurrentUser(): void {
    const currentUserId = this.userStorage.getCurrentUserId();
    if (currentUserId !== this.loadedUserId) {
      this.loadFromStorage();
      this.cargaInicial.set(false); // Forzar recarga del backend
      this.inicializarCargaAutomatica();
    }
  }

  /**
   * Limpia las metas en memoria (para logout)
   */
  clear(): void {
    this.metasSubject.next([]);
    this.loadedUserId = null;
    this.cargaInicial.set(false);
  }
}
