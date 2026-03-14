import { Injectable, inject, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { RegistroGuardado } from '../models/registro-guardado.model';
import { ModuloClave } from '../models/modulo-def.model';

@Injectable({ providedIn: 'root' })
export class EntornoStorageService implements OnDestroy {
  private readonly MAX_REGISTROS = 50;
  private userStorage = inject(UserStorageService);

  private subjects = new Map<ModuloClave, BehaviorSubject<RegistroGuardado[]>>();
  private storageListener: ((event: StorageEvent) => void) | null = null;

  constructor() {
    this.storageListener = (event: StorageEvent) => {
      if (!event.key || !event.key.includes('entorno_')) return;

      // Detectar qué módulo cambió
      const claves: ModuloClave[] = [
        'presupuesto',
        'ahorro-meta',
        'deudas',
        'gastos-hormiga',
        'fondo-emergencia',
        'suscripciones',
      ];

      for (const clave of claves) {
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
    this.getSubject(clave).next(registros);
  }

  obtenerRegistros$(clave: ModuloClave): Observable<RegistroGuardado[]> {
    return this.getSubject(clave).asObservable();
  }

  obtenerRegistros(clave: ModuloClave): RegistroGuardado[] {
    return this.getSubject(clave).getValue();
  }

  guardar(clave: ModuloClave, registro: RegistroGuardado): void {
    const registros = [...this.obtenerRegistros(clave)];
    registros.unshift(registro);
    if (registros.length > this.MAX_REGISTROS) {
      registros.length = this.MAX_REGISTROS;
    }
    this.persistir(clave, registros);
  }

  actualizar(clave: ModuloClave, id: string, datosActualizados: Partial<RegistroGuardado>): void {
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
  }

  eliminar(clave: ModuloClave, id: string): void {
    const registros = this.obtenerRegistros(clave).filter((r) => r.id !== id);
    this.persistir(clave, registros);
  }

  limpiar(clave: ModuloClave): void {
    this.persistir(clave, []);
  }
}
