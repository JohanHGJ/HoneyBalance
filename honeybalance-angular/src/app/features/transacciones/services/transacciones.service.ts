/**
 * @fileoverview Servicio de Transacciones
 * @description Gestiona el estado y operaciones CRUD de las transacciones
 * Utiliza signals para reactividad y localStorage para persistencia local
 * FUENTE ÚNICA DE VERDAD para transacciones en toda la aplicación
 */

import { Injectable, signal, computed } from '@angular/core';
import { Transaccion, CreateTransaccionDto } from '../models/transaccion.model';

/** Clave para almacenamiento en localStorage */
const STORAGE_KEY = 'honeybalance_transacciones';

@Injectable({
  providedIn: 'root',
})
export class TransaccionesService {
  /** Signal principal con la lista de transacciones */
  private _transacciones = signal<Transaccion[]>([]);

  /** Exposición inmutable de las transacciones */
  readonly transacciones = this._transacciones.asReadonly();

  /** Computed: transacciones ordenadas por fecha (más recientes primero) */
  readonly transaccionesOrdenadas = computed(() =>
    [...this._transacciones()].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    )
  );

  /** Computed: últimas 5 transacciones para el Dashboard */
  readonly ultimasTransacciones = computed(() => this.transaccionesOrdenadas().slice(0, 5));

  /** Computed: total de ingresos */
  readonly totalIngresos = computed(() =>
    this._transacciones()
      .filter((t) => t.tipo === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0)
  );

  /** Computed: total de gastos */
  readonly totalGastos = computed(() =>
    this._transacciones()
      .filter((t) => t.tipo === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0)
  );

  /** Computed: balance actual (ingresos - gastos) */
  readonly balance = computed(() => this.totalIngresos() - this.totalGastos());

  /** Computed: verificar si hay transacciones */
  readonly hasTransacciones = computed(() => this._transacciones().length > 0);

  constructor() {
    // Cargar transacciones desde localStorage al inicializar
    this.loadFromStorage();
  }

  /**
   * Crea una nueva transacción
   * @param dto - Datos de la transacción a crear
   * @returns La transacción creada con ID generado
   */
  createTransaccion(dto: CreateTransaccionDto): Transaccion {
    const nuevaTransaccion: Transaccion = {
      id: this.generateId(),
      nombre: dto.nombre.trim(),
      monto: Math.abs(dto.monto), // Asegurar valor positivo
      tipo: dto.tipo,
      fecha: dto.fecha,
      categoria: dto.categoria,
      createdAt: new Date().toISOString(),
    };

    // Actualizar signal y persistir
    this._transacciones.update((current) => [...current, nuevaTransaccion]);
    this.saveToStorage();

    return nuevaTransaccion;
  }

  /**
   * Elimina una transacción por ID
   * @param id - ID de la transacción a eliminar
   */
  deleteTransaccion(id: string): void {
    this._transacciones.update((current) => current.filter((t) => t.id !== id));
    this.saveToStorage();
  }

  /**
   * Actualiza una transacción existente
   * @param id - ID de la transacción
   * @param updates - Campos a actualizar
   * @returns La transacción actualizada o undefined si no existe
   */
  updateTransaccion(id: string, updates: Partial<CreateTransaccionDto>): Transaccion | undefined {
    let transaccionActualizada: Transaccion | undefined;

    this._transacciones.update((current) =>
      current.map((t) => {
        if (t.id === id) {
          transaccionActualizada = {
            ...t,
            ...updates,
            monto: updates.monto ? Math.abs(updates.monto) : t.monto,
          };
          return transaccionActualizada;
        }
        return t;
      })
    );
    this.saveToStorage();

    return transaccionActualizada;
  }

  /**
   * Obtiene una transacción por ID
   * @param id - ID de la transacción
   * @returns La transacción o undefined si no existe
   */
  getTransaccionById(id: string): Transaccion | undefined {
    return this._transacciones().find((t) => t.id === id);
  }

  /**
   * Genera un ID único para nuevas transacciones
   * Formato: prefijo + timestamp + random
   */
  private generateId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Persiste las transacciones en localStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._transacciones()));
    } catch (error) {
      console.error('Error guardando transacciones:', error);
    }
  }

  /**
   * Carga las transacciones desde localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Transaccion[];
        this._transacciones.set(parsed);
      }
    } catch (error) {
      console.error('Error cargando transacciones:', error);
      this._transacciones.set([]);
    }
  }
}
