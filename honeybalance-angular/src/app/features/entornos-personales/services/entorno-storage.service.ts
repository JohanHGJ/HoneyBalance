import { Injectable, inject, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { AuthService } from '../../../core/services/auth.service';
import { EntornosApiService } from './entornos-api.service';
import { RegistroGuardado } from '../models/registro-guardado.model';
import { ModuloClave } from '../models/modulo-def.model';
import { ACTIVE_MODULO_CLAVES } from '../constants/modulos.constants';
import {
  EntornoPersonalCreateDto,
  EntornoPersonalUpdateDto,
  EntornoPersonalResponseDto,
} from '../../../core/models/api-models';

@Injectable({ providedIn: 'root' })
export class EntornoStorageService implements OnDestroy {
  private readonly MAX_REGISTROS = 50;
  private userStorage = inject(UserStorageService);
  private authService = inject(AuthService);
  private entornosApi = inject(EntornosApiService);

  private subjects = new Map<ModuloClave, BehaviorSubject<RegistroGuardado[]>>();
  private storageListener: ((event: StorageEvent) => void) | null = null;
  /** Tracks which modules have been synced from backend in this session */
  private syncedModules = new Set<ModuloClave>();

  constructor() {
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
        this.syncedModules.clear();
        this.subjects.clear();
      }
    });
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
      if (this.authService.isAuthenticated() && !this.syncedModules.has(clave)) {
        this.syncFromBackend(clave);
      }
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
  private syncFromBackend(clave: ModuloClave): void {
    this.entornosApi.obtenerPorModulo(clave).subscribe({
      next: (response) => {
        this.syncedModules.add(clave);
        const registros = response.map((dto) => this.dtoToRegistro(dto));
        this.persistir(clave, registros);
      },
      error: (err) => {
        console.error(`[EntornoStorage] Error syncing ${clave} from backend:`, err);
        // Keep localStorage data as fallback
      },
    });
  }

  // ==========================================
  // Mappers: DTO <-> RegistroGuardado
  // ==========================================

  private dtoToRegistro(dto: EntornoPersonalResponseDto): RegistroGuardado {
    let datos: Record<string, unknown> = {};
    try {
      datos = JSON.parse(dto.datosJson);
    } catch {
      // fallback to empty object if datosJson is malformed
    }
    return {
      id: String(dto.entornoId),
      fecha: dto.fechaCreacion,
      titulo: dto.titulo,
      subtitulo: dto.subtitulo,
      valorPrincipal: dto.valorPrincipal ?? '',
      etiqueta: dto.etiqueta,
      datos,
    };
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

  // ==========================================
  // Public API (same signatures as before)
  // ==========================================

  obtenerRegistros$(clave: ModuloClave): Observable<RegistroGuardado[]> {
    return this.getSubject(clave).asObservable();
  }

  obtenerRegistros(clave: ModuloClave): RegistroGuardado[] {
    return this.getSubject(clave).getValue();
  }

  guardar(clave: ModuloClave, registro: RegistroGuardado): void {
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
    // Optimistic update in localStorage
    this.persistir(clave, []);

    // Clear on backend if authenticated
    if (this.authService.isAuthenticated()) {
      this.entornosApi.limpiarModulo(clave).subscribe({
        error: (err) => {
          console.error(`[EntornoStorage] Error clearing ${clave}:`, err);
        },
      });
    }
  }
}
