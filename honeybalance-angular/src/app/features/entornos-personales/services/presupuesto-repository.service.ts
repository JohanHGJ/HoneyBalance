import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EntornoStorageService } from './entorno-storage.service';
import { RegistroGuardado } from '../models/registro-guardado.model';

@Injectable({ providedIn: 'root' })
export class PresupuestoRepositoryService {
  private readonly moduloClave = 'presupuesto' as const;
  private readonly storage = inject(EntornoStorageService);

  obtenerRegistros$(): Observable<RegistroGuardado[]> {
    return this.storage.obtenerRegistros$(this.moduloClave);
  }

  obtenerRegistros(): RegistroGuardado[] {
    return this.storage.obtenerRegistros(this.moduloClave);
  }

  guardar(registro: RegistroGuardado): void {
    this.storage.guardar(this.moduloClave, registro);
  }

  actualizar(id: string, registro: Partial<RegistroGuardado>): void {
    this.storage.actualizar(this.moduloClave, id, registro);
  }

  eliminar(id: string): void {
    this.storage.eliminar(this.moduloClave, id);
  }

  limpiar(): void {
    this.storage.limpiar(this.moduloClave);
  }

  obtenerConteos(): { predeterminada: number; personalizada: number; total: number } {
    return this.storage.obtenerConteos(this.moduloClave);
  }
}
