/**
 * @fileoverview Servicio de Transacciones
 * @description Gestiona el estado y operaciones CRUD de las transacciones
 *
 * ESTRATEGIA DE DATOS (patrón híbrido):
 * 1. BACKEND PRIMERO: Intenta cargar/guardar en /api/Transacciones
 * 2. FALLBACK LOCAL: Si el backend falla, usa localStorage
 * 3. OPTIMISTIC UI: Actualiza UI inmediatamente, sincroniza después
 *
 * RUTAS DEL BACKEND:
 * - GET    /api/Transacciones/usuario/{usuarioId} -> Obtener transacciones del usuario
 * - POST   /api/Transacciones                     -> Crear nueva transacción
 * - PUT    /api/Transacciones/{id}                -> Actualizar transacción
 * - DELETE /api/Transacciones/{id}                -> Eliminar transacción
 */

import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { tap, catchError, finalize, map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService, StorageKey } from '../../../core/services/user-storage.service';
import {
  TransaccionCreateDto,
  TransaccionUpdateDto,
  TransaccionResponseDto,
} from '../../../core/models/api-models';
import {
  Transaccion,
  CreateTransaccionDto,
  fromBackendTransaccion,
} from '../models/transaccion.model';

@Injectable({
  providedIn: 'root',
})
export class TransaccionesService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private userStorage = inject(UserStorageService);

  /** ID del usuario actual cargado */
  private loadedUserId: number | null = null;

  private readonly API_URL = `${environment.apiBase}/Transacciones`;

  // ============================================
  // ESTADO REACTIVO
  // ============================================

  private transaccionesSubject = new BehaviorSubject<Transaccion[]>([]);
  public transacciones$ = this.transaccionesSubject.asObservable();

  /** Signal principal con la lista de transacciones */
  private _transacciones = signal<Transaccion[]>([]);

  /** Exposición inmutable de las transacciones */
  readonly transacciones = this._transacciones.asReadonly();

  // Estado de carga y conexión
  public loading = signal<boolean>(false);
  public backendDisponible = signal<boolean>(true);
  public ultimoError = signal<string | null>(null);
  public cargaInicial = signal<boolean>(false);

  // ============================================
  // COMPUTED SIGNALS
  // ============================================

  /** Computed: transacciones ordenadas por fecha (más recientes primero) */
  readonly transaccionesOrdenadas = computed(() =>
    [...this._transacciones()].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    ),
  );

  /** Computed: últimas 5 transacciones para el Dashboard */
  readonly ultimasTransacciones = computed(() => this.transaccionesOrdenadas().slice(0, 5));

  /** Computed: total de ingresos */
  readonly totalIngresos = computed(() =>
    this._transacciones()
      .filter((t) => t.tipo === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0),
  );

  /** Computed: total de gastos */
  readonly totalGastos = computed(() =>
    this._transacciones()
      .filter((t) => t.tipo === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0),
  );

  /** Computed: balance actual (ingresos - gastos) */
  readonly balance = computed(() => this.totalIngresos() - this.totalGastos());

  /** Computed: verificar si hay transacciones */
  readonly hasTransacciones = computed(() => this._transacciones().length > 0);

  /** Computed: cantidad total de transacciones */
  readonly cantidadTransacciones = computed(() => this._transacciones().length);

  constructor() {
    // 1. Cargar desde localStorage inmediatamente
    this.loadFromStorage();

    // 2. Sincronizar BehaviorSubject con Signal
    this.transaccionesSubject.subscribe((transacciones) => {
      this._transacciones.set(transacciones);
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
          console.log(
            '[TransaccionesService] 🔄 Usuario detectado, cargando transacciones del backend...',
          );
          this.cargarTransaccionesDelBackend().subscribe({
            next: () => {
              this.cargaInicial.set(true);
              console.log('[TransaccionesService] ✅ Transacciones sincronizadas desde backend');
            },
            error: () => {
              this.cargaInicial.set(true);
              console.log(
                '[TransaccionesService] ⚠️ Usando transacciones locales (backend no disponible)',
              );
            },
          });
        }
      },
    });
  }

  /**
   * Carga las transacciones del usuario desde el backend
   */
  cargarTransaccionesDelBackend(): Observable<Transaccion[]> {
    const usuarioId = this.obtenerUsuarioId();
    if (!usuarioId) {
      console.warn('[TransaccionesService] No hay usuario autenticado');
      return of(this.transaccionesSubject.value);
    }

    this.loading.set(true);
    this.ultimoError.set(null);

    return this.http.get<TransaccionResponseDto[]>(`${this.API_URL}/usuario/${usuarioId}`).pipe(
      map((response) => response.map(fromBackendTransaccion)),
      tap((transacciones) => {
        console.log(
          '[TransaccionesService] ✅ Transacciones obtenidas del backend:',
          transacciones.length,
        );
        this.backendDisponible.set(true);

        // Mergear con transacciones locales no sincronizadas
        const localesNoSincronizadas = this.transaccionesSubject.value.filter(
          (t) => !t.sincronizadoConBackend && !t.transaccionId,
        );

        const transaccionesCombinadas = [...transacciones, ...localesNoSincronizadas];
        this.actualizarTransacciones(transaccionesCombinadas);
      }),
      catchError((error: HttpErrorResponse) => {
        console.warn(
          '[TransaccionesService] ⚠️ Error al obtener transacciones:',
          error.status,
          error.message,
        );
        this.backendDisponible.set(false);

        if (error.status === 404) {
          // Usuario sin transacciones - es normal
          this.ultimoError.set(null);
          return of([]);
        }

        this.ultimoError.set('No se pudo conectar con el servidor');
        return of(this.transaccionesSubject.value);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /**
   * Fuerza la recarga de transacciones desde el backend
   */
  recargar(): Observable<Transaccion[]> {
    this.cargaInicial.set(false);
    return this.cargarTransaccionesDelBackend();
  }

  /**
   * Recarga las transacciones si el usuario cambió
   * Debe llamarse después de login/logout
   */
  reloadForCurrentUser(): void {
    const currentUserId = this.userStorage.getCurrentUserId();
    if (currentUserId !== this.loadedUserId) {
      this.loadFromStorage();
      this.cargaInicial.set(false);
      this.cargarTransaccionesDelBackend().subscribe();
    }
  }

  /**
   * Limpia las transacciones en memoria (para logout)
   */
  clear(): void {
    this.transaccionesSubject.next([]);
    this._transacciones.set([]);
    this.loadedUserId = null;
    this.cargaInicial.set(false);
  }

  // ============================================
  // OPERACIONES CRUD
  // ============================================

  /**
   * Crea una nueva transacción
   * ESTRATEGIA: Optimistic UI + Backend + Fallback local
   * @param dto - Datos de la transacción a crear
   * @returns Observable con la transacción creada
   */
  createTransaccion(dto: CreateTransaccionDto): Observable<Transaccion> {
    const usuarioId = this.obtenerUsuarioId();

    // Crear transacción local primero (respuesta instantánea)
    const transaccionLocal: Transaccion = {
      id: this.generateId(),
      nombre: dto.nombre.trim(),
      monto: Math.abs(dto.monto),
      tipo: dto.tipo,
      fecha: dto.fecha,
      categoria: dto.categoria,
      createdAt: new Date().toISOString(),
      sincronizadoConBackend: false,
    };

    // Actualizar UI inmediatamente
    this.transaccionesSubject.next([...this.transaccionesSubject.value, transaccionLocal]);
    this.saveToStorage();

    // Si no hay usuario, solo guardar local
    if (!usuarioId) {
      console.warn('[TransaccionesService] Transacción guardada localmente (sin usuario)');
      return of(transaccionLocal);
    }

    // Intentar guardar en backend
    const backendDto: TransaccionCreateDto = {
      nombre: dto.nombre.trim(),
      monto: Math.abs(dto.monto),
      tipo: dto.tipo,
      fecha: dto.fecha,
      categoria: dto.categoria,
      usuarioId,
    };

    return this.http.post<TransaccionResponseDto>(this.API_URL, backendDto).pipe(
      map(fromBackendTransaccion),
      tap((transaccionBackend) => {
        console.log(
          '[TransaccionesService] ✅ Transacción creada en backend:',
          transaccionBackend.transaccionId,
        );
        this.backendDisponible.set(true);

        // Reemplazar transacción local con la del backend
        const transaccionesActualizadas = this.transaccionesSubject.value.map((t) =>
          t.id === transaccionLocal.id ? transaccionBackend : t,
        );
        this.actualizarTransacciones(transaccionesActualizadas);
        this.toast.success('Transacción registrada correctamente');
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('[TransaccionesService] ❌ Error al crear transacción:', error);
        this.backendDisponible.set(false);
        this.toast.warning('Transacción guardada localmente (pendiente de sincronización)');
        return of(transaccionLocal);
      }),
    );
  }

  /**
   * Actualiza una transacción existente
   * @param id - ID local de la transacción
   * @param updates - Campos a actualizar
   * @returns Observable con la transacción actualizada
   */
  updateTransaccion(
    id: string,
    updates: Partial<CreateTransaccionDto>,
  ): Observable<Transaccion | null> {
    const transaccionActual = this.transaccionesSubject.value.find((t) => t.id === id);
    if (!transaccionActual) {
      return of(null);
    }

    // Actualizar localmente primero
    const transaccionActualizada: Transaccion = {
      ...transaccionActual,
      ...updates,
      monto: updates.monto ? Math.abs(updates.monto) : transaccionActual.monto,
      sincronizadoConBackend: false,
    };

    const transaccionesActualizadas = this.transaccionesSubject.value.map((t) =>
      t.id === id ? transaccionActualizada : t,
    );
    this.actualizarTransacciones(transaccionesActualizadas);

    // Si tiene ID de backend, intentar actualizar en backend
    if (transaccionActual.transaccionId) {
      const backendDto: TransaccionUpdateDto = {
        nombre: transaccionActualizada.nombre,
        monto: transaccionActualizada.monto,
        tipo: transaccionActualizada.tipo,
        fecha: transaccionActualizada.fecha,
        categoria: transaccionActualizada.categoria,
      };

      return this.http
        .put<TransaccionResponseDto>(
          `${this.API_URL}/${transaccionActual.transaccionId}`,
          backendDto,
        )
        .pipe(
          map(fromBackendTransaccion),
          tap((transaccionBackend) => {
            console.log(
              '[TransaccionesService] ✅ Transacción actualizada en backend:',
              transaccionBackend.transaccionId,
            );
            this.backendDisponible.set(true);

            // Actualizar con datos del backend
            const actualizadas = this.transaccionesSubject.value.map((t) =>
              t.id === id ? transaccionBackend : t,
            );
            this.actualizarTransacciones(actualizadas);
            this.toast.success('Transacción actualizada');
          }),
          catchError((error: HttpErrorResponse) => {
            console.error('[TransaccionesService] ❌ Error al actualizar transacción:', error);
            this.backendDisponible.set(false);
            this.toast.warning('Actualización guardada localmente');
            return of(transaccionActualizada);
          }),
        );
    }

    // Sin ID de backend, solo local
    this.toast.success('Transacción actualizada');
    return of(transaccionActualizada);
  }

  /**
   * Elimina una transacción por ID
   * @param id - ID local de la transacción a eliminar
   */
  deleteTransaccion(id: string): Observable<boolean> {
    const transaccion = this.transaccionesSubject.value.find((t) => t.id === id);
    if (!transaccion) {
      return of(false);
    }

    // Eliminar localmente primero
    const transaccionesActualizadas = this.transaccionesSubject.value.filter((t) => t.id !== id);
    this.actualizarTransacciones(transaccionesActualizadas);

    // Si tiene ID de backend, intentar eliminar en backend
    if (transaccion.transaccionId) {
      return this.http.delete<void>(`${this.API_URL}/${transaccion.transaccionId}`).pipe(
        tap(() => {
          console.log(
            '[TransaccionesService] ✅ Transacción eliminada del backend:',
            transaccion.transaccionId,
          );
          this.backendDisponible.set(true);
          this.toast.success('Transacción eliminada');
        }),
        map(() => true),
        catchError((error: HttpErrorResponse) => {
          console.error('[TransaccionesService] ❌ Error al eliminar transacción:', error);
          this.backendDisponible.set(false);
          this.toast.warning('Transacción eliminada localmente');
          return of(true);
        }),
      );
    }

    // Sin ID de backend, solo local
    this.toast.success('Transacción eliminada');
    return of(true);
  }

  /**
   * Obtiene una transacción por ID
   * @param id - ID de la transacción
   * @returns La transacción o undefined si no existe
   */
  getTransaccionById(id: string): Transaccion | undefined {
    return this._transacciones().find((t) => t.id === id);
  }

  // ============================================
  // FILTROS SERVER-SIDE (con fallback local)
  // ============================================

  /**
   * Obtiene transacciones filtradas por tipo desde el backend
   * Fallback: filtra localmente si el backend no responde
   * @param tipo - 'ingreso' o 'gasto'
   */
  getByTipo(tipo: 'ingreso' | 'gasto'): Observable<Transaccion[]> {
    const usuarioId = this.obtenerUsuarioId();

    // Fallback local si no hay usuario
    if (!usuarioId) {
      return of(this._transacciones().filter((t) => t.tipo === tipo));
    }

    return this.http
      .get<TransaccionResponseDto[]>(`${this.API_URL}/usuario/${usuarioId}/tipo/${tipo}`)
      .pipe(
        map((response) => response.map(fromBackendTransaccion)),
        tap(() => this.backendDisponible.set(true)),
        catchError((error: HttpErrorResponse) => {
          console.warn('[TransaccionesService] Filtro por tipo fallback local:', error.status);
          this.backendDisponible.set(false);
          // Fallback: filtrar localmente
          return of(this._transacciones().filter((t) => t.tipo === tipo));
        }),
      );
  }

  /**
   * Obtiene transacciones filtradas por categoría desde el backend
   * Fallback: filtra localmente si el backend no responde
   * @param categoria - Categoría de la transacción
   */
  getByCategoria(categoria: string): Observable<Transaccion[]> {
    const usuarioId = this.obtenerUsuarioId();

    // Fallback local si no hay usuario
    if (!usuarioId) {
      return of(this._transacciones().filter((t) => t.categoria === categoria));
    }

    return this.http
      .get<TransaccionResponseDto[]>(`${this.API_URL}/usuario/${usuarioId}/categoria/${categoria}`)
      .pipe(
        map((response) => response.map(fromBackendTransaccion)),
        tap(() => this.backendDisponible.set(true)),
        catchError((error: HttpErrorResponse) => {
          console.warn('[TransaccionesService] Filtro por categoría fallback local:', error.status);
          this.backendDisponible.set(false);
          // Fallback: filtrar localmente
          return of(this._transacciones().filter((t) => t.categoria === categoria));
        }),
      );
  }

  /**
   * Obtiene transacciones filtradas por período de fechas desde el backend
   * Fallback: filtra localmente si el backend no responde
   * @param fechaInicio - Fecha inicial (YYYY-MM-DD)
   * @param fechaFin - Fecha final (YYYY-MM-DD)
   */
  getByPeriodo(fechaInicio: string, fechaFin: string): Observable<Transaccion[]> {
    const usuarioId = this.obtenerUsuarioId();

    // Fallback local si no hay usuario
    if (!usuarioId) {
      return of(this.filtrarPorPeriodoLocal(fechaInicio, fechaFin));
    }

    return this.http
      .get<
        TransaccionResponseDto[]
      >(`${this.API_URL}/usuario/${usuarioId}/periodo?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`)
      .pipe(
        map((response) => response.map(fromBackendTransaccion)),
        tap(() => this.backendDisponible.set(true)),
        catchError((error: HttpErrorResponse) => {
          console.warn('[TransaccionesService] Filtro por período fallback local:', error.status);
          this.backendDisponible.set(false);
          // Fallback: filtrar localmente
          return of(this.filtrarPorPeriodoLocal(fechaInicio, fechaFin));
        }),
      );
  }

  /**
   * Obtiene transacciones filtradas por mes y año
   * @param anio - Año (ej: 2026)
   * @param mes - Mes (1-12)
   */
  getByMesAnio(anio: number, mes: number): Observable<Transaccion[]> {
    // Calcular fechas de inicio y fin del mes
    const fechaInicio = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const fechaFin = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;

    return this.getByPeriodo(fechaInicio, fechaFin);
  }

  /**
   * Obtiene transacciones con múltiples filtros combinados
   * Nota: El backend no tiene endpoint combinado, se filtra localmente tras obtener por período
   */
  getConFiltros(filtros: {
    tipo?: 'ingreso' | 'gasto';
    categoria?: string;
    fechaInicio?: string;
    fechaFin?: string;
    busqueda?: string;
  }): Observable<Transaccion[]> {
    const usuarioId = this.obtenerUsuarioId();

    // Si hay filtro de período, usar endpoint de período y luego filtrar localmente
    if (filtros.fechaInicio && filtros.fechaFin && usuarioId) {
      return this.getByPeriodo(filtros.fechaInicio, filtros.fechaFin).pipe(
        map((transacciones) => this.aplicarFiltrosLocales(transacciones, filtros)),
      );
    }

    // Sin período, filtrar datos en memoria
    return of(this.aplicarFiltrosLocales(this._transacciones(), filtros));
  }

  /**
   * Aplica filtros localmente sobre un array de transacciones
   */
  private aplicarFiltrosLocales(
    transacciones: Transaccion[],
    filtros: {
      tipo?: 'ingreso' | 'gasto';
      categoria?: string;
      busqueda?: string;
    },
  ): Transaccion[] {
    let resultado = [...transacciones];

    if (filtros.tipo) {
      resultado = resultado.filter((t) => t.tipo === filtros.tipo);
    }

    if (filtros.categoria) {
      resultado = resultado.filter((t) => t.categoria === filtros.categoria);
    }

    if (filtros.busqueda) {
      const termino = filtros.busqueda.toLowerCase();
      resultado = resultado.filter(
        (t) =>
          t.nombre.toLowerCase().includes(termino) || t.categoria?.toLowerCase().includes(termino),
      );
    }

    return resultado;
  }

  /**
   * Filtra transacciones por período localmente
   */
  private filtrarPorPeriodoLocal(fechaInicio: string, fechaFin: string): Transaccion[] {
    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999); // Incluir todo el día final

    return this._transacciones().filter((t) => {
      const fecha = new Date(t.fecha);
      return fecha >= inicio && fecha <= fin;
    });
  }

  /**
   * Computed: transacciones del mes actual
   */
  readonly transaccionesMesActual = computed(() => {
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

    return this._transacciones().filter((t) => {
      const fecha = new Date(t.fecha);
      return fecha >= primerDia && fecha <= ultimoDia;
    });
  });

  /**
   * Computed: ingresos del mes actual
   */
  readonly ingresosMesActual = computed(() =>
    this.transaccionesMesActual()
      .filter((t) => t.tipo === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0),
  );

  /**
   * Computed: gastos del mes actual
   */
  readonly gastosMesActual = computed(() =>
    this.transaccionesMesActual()
      .filter((t) => t.tipo === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0),
  );

  /**
   * Computed: balance del mes actual
   */
  readonly balanceMesActual = computed(() => this.ingresosMesActual() - this.gastosMesActual());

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
   * Genera un ID único para nuevas transacciones locales
   */
  private generateId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Actualiza las transacciones en el BehaviorSubject y localStorage
   */
  private actualizarTransacciones(transacciones: Transaccion[]): void {
    this.transaccionesSubject.next(transacciones);
    this.saveToStorage();
  }

  /**
   * Persiste las transacciones en localStorage segregado por usuario
   */
  private saveToStorage(): void {
    try {
      this.userStorage.setItem(StorageKey.TRANSACCIONES, this.transaccionesSubject.value);
    } catch (error) {
      console.error('[TransaccionesService] Error guardando transacciones:', error);
    }
  }

  /**
   * Carga las transacciones desde localStorage del usuario actual
   */
  private loadFromStorage(): void {
    try {
      this.loadedUserId = this.userStorage.getCurrentUserId();
      const stored = this.userStorage.getItem<Transaccion[]>(StorageKey.TRANSACCIONES);
      if (stored) {
        this.transaccionesSubject.next(stored);
        console.log(
          `[TransaccionesService] 📦 Cargadas ${stored.length} transacciones locales para usuario ${this.loadedUserId}`,
        );
      } else {
        this.transaccionesSubject.next([]);
      }
    } catch (error) {
      console.error('[TransaccionesService] Error cargando transacciones:', error);
      this.transaccionesSubject.next([]);
    }
  }
}
