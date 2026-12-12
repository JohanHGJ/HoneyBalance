import { ToastService } from '../../../core/services/toast.service';
import { Injectable, inject, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { AuthService } from '../../../core/services/auth.service';
import { EntornosApiService } from './entornos-api.service';
import { HabeasDataService } from './habeas-data.service';
import { RegistroGuardado } from '../models/registro-guardado.model';
import { ModuloClave } from '../models/modulo-def.model';
import { ACTIVE_MODULO_CLAVES } from '../constants/modulos.constants';
import {
  EntornoPersonalCreateDto,
  EntornoPersonalUpdateDto,
  EntornoPersonalResponseDto,
} from '../../../core/models/api-models';

const MODULO_ALIASES: Record<string, string[]> = {
  presupuesto: ['presupuesto-personal', 'presupuesto_personal'],
  'ahorro-meta': ['ahorro_meta', 'ahorrometa'],
  'gastos-hormiga': ['gastos_hormiga', 'gastoshormiga'],
  'fondo-emergencia': ['fondo_emergencia', 'fondoemergencia'],
};

@Injectable({ providedIn: 'root' })
export class EntornoStorageService implements OnDestroy {
  private readonly MAX_REGISTROS = 50;
  private userStorage = inject(UserStorageService);
  private authService = inject(AuthService);
  private entornosApi = inject(EntornosApiService);
  private habeasData = inject(HabeasDataService);
  private toast = inject(ToastService);

  private avisarRechazo(err: { status?: number }): void {
    if (err?.status === 400) {
      this.toast.error('El servidor rechazó este registro; quedó guardado solo en este dispositivo.');
    }
  }

  private subjects = new Map<ModuloClave, BehaviorSubject<RegistroGuardado[]>>();
  private syncStates = new Map<
    ModuloClave,
    BehaviorSubject<'idle' | 'syncing' | 'synced' | 'error'>
  >();
  private storageListener: ((event: StorageEvent) => void) | null = null;
  private backendSnapshotLoaded = false;
  private backendSnapshotLoading = false;
  private guardadosPendientesConsentimiento: { clave: ModuloClave; registro: RegistroGuardado }[] = [];

  constructor() {
    this.habeasData.aceptado$.subscribe(() => {
      const pendientes = this.guardadosPendientesConsentimiento;
      this.guardadosPendientesConsentimiento = [];
      for (const { clave, registro } of pendientes) {
        this.persistirYSincronizar(clave, registro);
      }
    });

    this.habeasData.bloqueadoPorRechazo$.subscribe(() => {
      this.guardadosPendientesConsentimiento = [];
    });

    this.storageListener = (event: StorageEvent) => {
      if (!event.key || !event.key.includes('entorno_')) return;

      for (const clave of ACTIVE_MODULO_CLAVES) {
        if (event.key.includes(`entorno_${clave}`)) {
          const registros = this.cargarDesdeStorage(clave);
          const subject = this.subjects.get(clave);
          if (subject) {
            subject.next(registros);
          }
          break;
        }
      }
    };

    window.addEventListener('storage', this.storageListener);

    // Clear sync cache and subjects when user logs out
    this.authService.state$.subscribe((state) => {
      if (!state.isAuthenticated) {
        this.resetAll();
      }
    });
  }

  resetAll(): void {
    this.subjects.clear();
    this.syncStates.clear();
    this.backendSnapshotLoaded = false;
    this.backendSnapshotLoading = false;
  }

  ngOnDestroy(): void {
    if (this.storageListener) {
      window.removeEventListener('storage', this.storageListener);
    }
  }

  private getStorageKey(clave: ModuloClave): string {
    return `entorno_${clave}`;
  }

  private getSubject(clave: ModuloClave): BehaviorSubject<RegistroGuardado[]> {
    let subject = this.subjects.get(clave);
    if (!subject) {
      const registros = this.cargarDesdeStorage(clave);
      subject = new BehaviorSubject<RegistroGuardado[]>(registros);
      this.subjects.set(clave, subject);

      // If authenticated and not yet synced, fetch from backend
      if (this.authService.isAuthenticated() && !this.backendSnapshotLoaded) {
        this.syncFromBackend();
      }
    }
    return subject;
  }

  private getSyncStateSubject(
    clave: ModuloClave,
  ): BehaviorSubject<'idle' | 'syncing' | 'synced' | 'error'> {
    let subject = this.syncStates.get(clave);
    if (!subject) {
      subject = new BehaviorSubject<'idle' | 'syncing' | 'synced' | 'error'>('idle');
      this.syncStates.set(clave, subject);
    }
    return subject;
  }

  private cargarDesdeStorage(clave: ModuloClave): RegistroGuardado[] {
    const key = this.getStorageKey(clave);
    return this.userStorage.getItem<RegistroGuardado[]>(key) ?? [];
  }

  private persistir(clave: ModuloClave, registros: RegistroGuardado[]): void {
    const key = this.getStorageKey(clave);
    this.userStorage.setItem(key, registros);
    const subject = this.subjects.get(clave);
    if (subject) {
      subject.next(registros);
    }
  }

  /**
   * Fetches data from backend and updates localStorage cache + subject.
   */
  private syncFromBackend(): void {
    if (this.backendSnapshotLoading || this.backendSnapshotLoaded) {
      return;
    }

    this.backendSnapshotLoading = true;
    for (const modulo of ACTIVE_MODULO_CLAVES) {
      this.getSyncStateSubject(modulo).next('syncing');
    }

    this.entornosApi.obtenerTodos().subscribe({
      next: (response) => {
        const registrosPorModulo = new Map<ModuloClave, RegistroGuardado[]>();
        for (const modulo of ACTIVE_MODULO_CLAVES) {
          registrosPorModulo.set(modulo, []);
        }

        for (const dto of response) {
          const moduloClave = this.resolveModuloClave(dto.moduloClave);
          if (!moduloClave) {
            console.warn(`[EntornoStorage] Módulo desconocido descartado: "${dto.moduloClave}" (entornoId=${dto.entornoId})`);
            continue;
          }

          const registro = this.dtoToRegistro(dto);
          registrosPorModulo.get(moduloClave)?.push(registro);
        }

        for (const modulo of ACTIVE_MODULO_CLAVES) {
          const registros = registrosPorModulo.get(modulo) ?? [];
          this.persistir(modulo, registros);
          this.getSyncStateSubject(modulo).next('synced');
        }

        this.backendSnapshotLoaded = true;
        console.info(
          `[EntornoStorage] Snapshot synced from backend (${response.length} registros total).`,
        );
      },
      error: (err) => {
        for (const modulo of ACTIVE_MODULO_CLAVES) {
          this.getSyncStateSubject(modulo).next('error');
        }
        const status = err?.status ?? 'unknown';
        const details = err?.error?.message || err?.message || err;
        console.error(
          `[EntornoStorage] Error syncing entornos from backend (status ${status}):`,
          details,
        );
        // Keep localStorage data as fallback
        this.backendSnapshotLoading = false;
      },
      complete: () => {
        this.backendSnapshotLoading = false;
      },
    });
  }

  // Mappers: DTO <-> RegistroGuardado

  private dtoToRegistro(dto: EntornoPersonalResponseDto): RegistroGuardado {
    const raw = dto as EntornoPersonalResponseDto & {
      datosJSON?: unknown;
      datos?: unknown;
      id?: number;
    };

    const datos = this.parseDatosJson(raw.datosJson ?? raw.datosJSON ?? raw.datos);
    const entornoId = raw.entornoId ?? raw.id ?? Date.now();

    return {
      id: String(entornoId),
      fecha: dto.fechaCreacion ?? new Date().toISOString(),
      titulo: dto.titulo ?? 'Registro',
      subtitulo: dto.subtitulo,
      valorPrincipal: dto.valorPrincipal ?? '',
      etiqueta: dto.etiqueta,
      datos,
    };
  }

  private parseDatosJson(rawDatos: unknown): Record<string, unknown> {
    if (rawDatos === null || rawDatos === undefined) {
      return {};
    }

    if (typeof rawDatos === 'object' && !Array.isArray(rawDatos)) {
      return rawDatos as Record<string, unknown>;
    }

    if (typeof rawDatos !== 'string') {
      return {};
    }

    const clean = rawDatos.trim();
    if (!clean) {
      return {};
    }

    try {
      const parsed = JSON.parse(clean) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return { valor: parsed };
    } catch (error) {
      console.warn('[EntornoStorage] datosJson inválido recibido desde backend.', error);
      return {};
    }
  }

  private resolveModuloClave(rawModulo: string): ModuloClave | null {
    const normalized = this.normalizeModuloClave(rawModulo);
    for (const modulo of ACTIVE_MODULO_CLAVES) {
      if (this.normalizeModuloClave(modulo) === normalized) {
        return modulo;
      }

      const aliases = MODULO_ALIASES[modulo] ?? [];
      if (aliases.some((alias) => this.normalizeModuloClave(alias) === normalized)) {
        return modulo;
      }
    }

    return null;
  }

  private normalizeModuloClave(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[\s_]+/g, '-');
  }

  private registroToCreateDto(
    clave: ModuloClave,
    registro: RegistroGuardado,
  ): EntornoPersonalCreateDto {
    return {
      moduloClave: clave,
      titulo: registro.titulo,
      subtitulo: registro.subtitulo,
      valorPrincipal: registro.valorPrincipal,
      etiqueta: registro.etiqueta,
      datosJson: JSON.stringify(registro.datos),
    };
  }

  private registroToUpdateDto(registro: RegistroGuardado): EntornoPersonalUpdateDto {
    return {
      titulo: registro.titulo,
      subtitulo: registro.subtitulo,
      valorPrincipal: registro.valorPrincipal,
      etiqueta: registro.etiqueta,
      datosJson: JSON.stringify(registro.datos),
    };
  }

  // Public API (same signatures as before)

  obtenerRegistros$(clave: ModuloClave): Observable<RegistroGuardado[]> {
    return this.getSubject(clave).asObservable();
  }

  obtenerRegistros(clave: ModuloClave): RegistroGuardado[] {
    return this.getSubject(clave).getValue();
  }

  obtenerEstadoSync$(clave: ModuloClave): Observable<'idle' | 'syncing' | 'synced' | 'error'> {
    return this.getSyncStateSubject(clave).asObservable();
  }

  obtenerConteos(clave: ModuloClave): { predeterminada: number; personalizada: number; total: number } {
    const todos = this.obtenerRegistros(clave);
    const predeterminada = todos.filter(r => !r.tipoPlantilla || r.tipoPlantilla === 'predeterminada').length;
    const personalizada = todos.filter(r => r.tipoPlantilla === 'personalizada').length;
    return { predeterminada, personalizada, total: todos.length };
  }

  guardar(clave: ModuloClave, registro: RegistroGuardado): void {
    if (!this.habeasData.tieneConsentimiento()) {
      this.guardadosPendientesConsentimiento.push({ clave, registro });
      this.habeasData.solicitar();
      return;
    }
    this.persistirYSincronizar(clave, registro);
  }

  private persistirYSincronizar(clave: ModuloClave, registro: RegistroGuardado): void {
    // Optimistic update in localStorage
    const registros = [...this.obtenerRegistros(clave)];
    registros.unshift(registro);
    if (registros.length > this.MAX_REGISTROS) {
      registros.length = this.MAX_REGISTROS;
    }
    this.persistir(clave, registros);

    // Persist to backend if authenticated
    if (this.authService.isAuthenticated()) {
      const dto = this.registroToCreateDto(clave, registro);
      this.entornosApi.crear(dto).subscribe({
        next: (response) => {
          // Replace the local id with the backend id
          const updated = this.obtenerRegistros(clave).map((r) =>
            r.id === registro.id ? this.dtoToRegistro(response) : r,
          );
          this.persistir(clave, updated);
        },
        error: (err) => {
          console.error(`[EntornoStorage] Error saving ${clave} to backend:`, err);
          this.avisarRechazo(err);
        },
      });
    }
  }

  actualizar(clave: ModuloClave, id: string, datosActualizados: Partial<RegistroGuardado>): void {
    // Optimistic update in localStorage
    const registros = this.obtenerRegistros(clave).map((r) => {
      if (r.id === id) {
        return {
          ...r,
          ...datosActualizados,
          fecha: new Date().toISOString(),
        };
      }
      return r;
    });
    this.persistir(clave, registros);

    // Persist to backend if authenticated
    if (this.authService.isAuthenticated()) {
      const entornoId = parseInt(id, 10);
      if (!isNaN(entornoId)) {
        const registro = registros.find((r) => r.id === id);
        if (registro) {
          this.entornosApi.actualizar(entornoId, this.registroToUpdateDto(registro)).subscribe({
            error: (err) => {
              console.error(`[EntornoStorage] Error updating ${clave}/${id}:`, err);
              this.avisarRechazo(err);
            },
          });
        }
      }
    }
  }

  eliminar(clave: ModuloClave, id: string): void {
    // Optimistic update in localStorage
    const registros = this.obtenerRegistros(clave).filter((r) => r.id !== id);
    this.persistir(clave, registros);

    // Delete from backend if authenticated
    if (this.authService.isAuthenticated()) {
      const entornoId = parseInt(id, 10);
      if (!isNaN(entornoId)) {
        this.entornosApi.eliminar(entornoId).subscribe({
          error: (err) => {
            console.error(`[EntornoStorage] Error deleting ${clave}/${id}:`, err);
          },
        });
      }
    }
  }

  limpiar(clave: ModuloClave): void {
    const registrosActuales = this.obtenerRegistros(clave);

    // Optimistic update in localStorage
    this.persistir(clave, []);

    // Clear on backend if authenticated
    if (this.authService.isAuthenticated()) {
      for (const registro of registrosActuales) {
        const entornoId = parseInt(registro.id, 10);
        if (isNaN(entornoId)) {
          continue;
        }

        this.entornosApi.eliminar(entornoId).subscribe({
          error: (err) => {
            console.error(`[EntornoStorage] Error clearing ${clave}/${registro.id}:`, err);
          },
        });
      }
    }
  }
}
