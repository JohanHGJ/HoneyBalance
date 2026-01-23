/**
 * @fileoverview Servicio de almacenamiento segregado por usuario
 * @description Centraliza el acceso a localStorage con claves únicas por usuario
 * para garantizar aislamiento de datos entre usuarios diferentes
 */

import { Injectable, inject } from '@angular/core';
import { TokenService } from './token.service';

/** Prefijo base para todas las claves de HoneyBalance */
const STORAGE_PREFIX = 'honeybalance';

/** Claves de datos que deben ser segregadas por usuario */
export enum StorageKey {
  TRANSACCIONES = 'transacciones',
  METAS = 'metas',
  TEMPLATES = 'templates_custom',
  CONFIGURACION = 'configuracion',
}

@Injectable({
  providedIn: 'root',
})
export class UserStorageService {
  private tokenService = inject(TokenService);

  /**
   * Obtiene el ID del usuario actual del token
   * @returns ID del usuario o null si no está autenticado
   */
  private getUserId(): number | null {
    const userInfo = this.tokenService.getUserInfo();
    return userInfo?.usuarioId ?? null;
  }

  /**
   * Genera la clave de localStorage específica para el usuario actual
   * Formato: honeybalance_{userId}_{key}
   * @param key - Clave base del dato
   * @returns Clave completa con prefijo y userId
   */
  private getFullKey(key: StorageKey | string): string {
    const userId = this.getUserId();
    if (!userId) {
      // Si no hay usuario, usar clave temporal (será limpiada al logout)
      return `${STORAGE_PREFIX}_guest_${key}`;
    }
    return `${STORAGE_PREFIX}_${userId}_${key}`;
  }

  /**
   * Verifica si hay un usuario autenticado
   */
  isUserAuthenticated(): boolean {
    return this.getUserId() !== null;
  }

  /**
   * Obtiene el ID del usuario actual (público)
   */
  getCurrentUserId(): number | null {
    return this.getUserId();
  }

  /**
   * Guarda datos en localStorage para el usuario actual
   * @param key - Clave del dato
   * @param data - Datos a guardar (serán serializados a JSON)
   */
  setItem<T>(key: StorageKey | string, data: T): void {
    try {
      const fullKey = this.getFullKey(key);
      localStorage.setItem(fullKey, JSON.stringify(data));
    } catch (error) {
      console.error(`[UserStorage] Error guardando ${key}:`, error);
    }
  }

  /**
   * Obtiene datos de localStorage para el usuario actual
   * @param key - Clave del dato
   * @returns Datos deserializados o null si no existe
   */
  getItem<T>(key: StorageKey | string): T | null {
    try {
      const fullKey = this.getFullKey(key);
      const stored = localStorage.getItem(fullKey);
      if (!stored) return null;
      return JSON.parse(stored) as T;
    } catch (error) {
      console.error(`[UserStorage] Error leyendo ${key}:`, error);
      return null;
    }
  }

  /**
   * Elimina un dato específico del usuario actual
   * @param key - Clave del dato a eliminar
   */
  removeItem(key: StorageKey | string): void {
    try {
      const fullKey = this.getFullKey(key);
      localStorage.removeItem(fullKey);
    } catch (error) {
      console.error(`[UserStorage] Error eliminando ${key}:`, error);
    }
  }

  /**
   * Limpia TODOS los datos del usuario actual
   * Debe llamarse al hacer logout
   */
  clearUserData(): void {
    const userId = this.getUserId();
    const prefix = userId ? `${STORAGE_PREFIX}_${userId}_` : `${STORAGE_PREFIX}_guest_`;

    try {
      const keysToRemove: string[] = [];

      // Buscar todas las claves que pertenecen al usuario
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          keysToRemove.push(key);
        }
      }

      // Eliminar las claves encontradas
      keysToRemove.forEach((key) => localStorage.removeItem(key));

      console.log(
        `[UserStorage] Limpiados ${keysToRemove.length} items del usuario ${userId || 'guest'}`,
      );
    } catch (error) {
      console.error('[UserStorage] Error limpiando datos del usuario:', error);
    }
  }

  /**
   * Limpia los datos de guest (usuario no autenticado)
   * Útil al hacer login para evitar mezcla de datos
   */
  clearGuestData(): void {
    const guestPrefix = `${STORAGE_PREFIX}_guest_`;

    try {
      const keysToRemove: string[] = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(guestPrefix)) {
          keysToRemove.push(key);
        }
      }

      keysToRemove.forEach((key) => localStorage.removeItem(key));

      if (keysToRemove.length > 0) {
        console.log(`[UserStorage] Limpiados ${keysToRemove.length} items de guest`);
      }
    } catch (error) {
      console.error('[UserStorage] Error limpiando datos de guest:', error);
    }
  }

  /**
   * Migra datos de claves antiguas (sin userId) a claves nuevas (con userId)
   * Solo debe ejecutarse una vez al hacer login si hay datos legacy
   */
  migrateFromLegacyKeys(): void {
    const userId = this.getUserId();
    if (!userId) return;

    const legacyMappings: { legacy: string; key: StorageKey }[] = [
      { legacy: 'honeybalance_transacciones', key: StorageKey.TRANSACCIONES },
      { legacy: 'honeybalance_metas', key: StorageKey.METAS },
      { legacy: 'hb_templates_custom', key: StorageKey.TEMPLATES },
    ];

    try {
      legacyMappings.forEach(({ legacy, key }) => {
        const legacyData = localStorage.getItem(legacy);
        const newKey = this.getFullKey(key);
        const existingNewData = localStorage.getItem(newKey);

        // Solo migrar si hay datos legacy Y no hay datos nuevos
        if (legacyData && !existingNewData) {
          localStorage.setItem(newKey, legacyData);
          localStorage.removeItem(legacy);
          console.log(`[UserStorage] Migrado ${legacy} → ${newKey}`);
        } else if (legacyData && existingNewData) {
          // Si hay datos en ambos, eliminar legacy (los nuevos tienen prioridad)
          localStorage.removeItem(legacy);
          console.log(`[UserStorage] Eliminada clave legacy ${legacy} (datos nuevos existen)`);
        }
      });
    } catch (error) {
      console.error('[UserStorage] Error en migración:', error);
    }
  }

  /**
   * Verifica si existen datos legacy que necesitan migración
   */
  hasLegacyData(): boolean {
    const legacyKeys = ['honeybalance_transacciones', 'honeybalance_metas', 'hb_templates_custom'];

    return legacyKeys.some((key) => localStorage.getItem(key) !== null);
  }
}
