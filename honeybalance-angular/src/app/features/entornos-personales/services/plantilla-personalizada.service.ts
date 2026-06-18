import { Injectable, inject } from '@angular/core';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { AuthService } from '../../../core/services/auth.service';
import { EntornosApiService } from './entornos-api.service';
import { ModuloClave } from '../models/modulo-def.model';
import { PlantillaPersonalizada } from '../models/plantilla-config.model';

type SeleccionPlantilla = 'predeterminada' | 'personalizada';

/**
 * Gestiona las plantillas personalizadas por módulo (wizard de configuración inicial).
 * Vive en localStorage para lectura síncrona de cero latencia y se sincroniza al backend
 * en segundo plano reutilizando EntornosApiService (sin endpoints nuevos): se persiste
 * como un registro más con `datosJson.tipo = 'plantilla-config'`.
 */
@Injectable({ providedIn: 'root' })
export class PlantillaPersonalizadaService {
  private userStorage = inject(UserStorageService);
  private authService = inject(AuthService);
  private entornosApi = inject(EntornosApiService);

  private plantillaKey(clave: ModuloClave): string {
    return `plantilla_${clave}`;
  }

  private seleccionKey(clave: ModuloClave): string {
    return `plantilla_seleccion_${clave}`;
  }

  tienePersonalizada(clave: ModuloClave): boolean {
    return this.obtener(clave) !== null;
  }

  obtener<T>(clave: ModuloClave): PlantillaPersonalizada<T> | null {
    return this.userStorage.getItem<PlantillaPersonalizada<T>>(this.plantillaKey(clave));
  }

  guardar<T>(clave: ModuloClave, config: T): void {
    const existente = this.obtener<T>(clave);
    const ahora = new Date().toISOString();
    const plantilla: PlantillaPersonalizada<T> = {
      moduloClave: clave,
      creadaEn: existente?.creadaEn ?? ahora,
      actualizadaEn: ahora,
      config,
    };

    this.userStorage.setItem(this.plantillaKey(clave), plantilla);
    this.setSeleccionActiva(clave, 'personalizada');
    this.sincronizarEnSegundoPlano(clave, plantilla);
  }

  eliminar(clave: ModuloClave): void {
    this.userStorage.removeItem(this.plantillaKey(clave));
    this.setSeleccionActiva(clave, 'predeterminada');
  }

  getSeleccionActiva(clave: ModuloClave): SeleccionPlantilla {
    return (
      this.userStorage.getItem<SeleccionPlantilla>(this.seleccionKey(clave)) ?? 'predeterminada'
    );
  }

  setSeleccionActiva(clave: ModuloClave, tipo: SeleccionPlantilla): void {
    this.userStorage.setItem(this.seleccionKey(clave), tipo);
  }

  private sincronizarEnSegundoPlano<T>(clave: ModuloClave, plantilla: PlantillaPersonalizada<T>): void {
    if (!this.authService.isAuthenticated()) return;

    this.entornosApi
      .crear({
        moduloClave: clave,
        titulo: `Plantilla personalizada — ${clave}`,
        valorPrincipal: '',
        datosJson: JSON.stringify({ tipo: 'plantilla-config', ...plantilla }),
      })
      .subscribe({
        error: (err) => {
          console.error(`[PlantillaPersonalizada] Error sincronizando plantilla de ${clave}:`, err);
        },
      });
  }
}
