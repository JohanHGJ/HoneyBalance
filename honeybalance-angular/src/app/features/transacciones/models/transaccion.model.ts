/**
 * @fileoverview Modelos del módulo de Transacciones
 * @description Define las interfaces y tipos para gestionar transacciones financieras
 */

import { TransaccionResponseDto } from '../../../core/models/api-models';

/**
 * Tipo de transacción - puede ser ingreso o gasto
 */
export type TipoTransaccion = 'ingreso' | 'gasto';

/**
 * Interfaz principal de una transacción financiera
 */
export interface Transaccion {
  /** Identificador único local de la transacción */
  id: string;
  /** ID del backend (si está sincronizada) */
  transaccionId?: number;
  /** Nombre descriptivo de la transacción */
  nombre: string;
  /** Monto de la transacción (siempre positivo) */
  monto: number;
  /** Tipo: ingreso o gasto */
  tipo: TipoTransaccion;
  /** Fecha de la transacción en formato ISO */
  fecha: string;
  /** Categoría asociada (opcional) */
  categoria?: string;
  /** Fecha de creación del registro */
  createdAt: string;
  /** Indica si está sincronizada con el backend */
  sincronizadoConBackend?: boolean;
}

/**
 * Datos requeridos para crear una nueva transacción
 */
export interface CreateTransaccionDto {
  nombre: string;
  monto: number;
  tipo: TipoTransaccion;
  fecha: string;
  categoria?: string;
}

/**
 * Convierte una respuesta del backend a modelo local
 */
export function fromBackendTransaccion(dto: TransaccionResponseDto): Transaccion {
  return {
    id: `txn_backend_${dto.transaccionId}`,
    transaccionId: dto.transaccionId,
    nombre: dto.nombre,
    monto: dto.monto,
    tipo: dto.tipo,
    fecha: dto.fecha,
    categoria: dto.categoria,
    createdAt: dto.fechaCreacion,
    sincronizadoConBackend: true,
  };
}

/**
 * Información de categoría con su icono
 */
export interface CategoriaInfo {
  id: string;
  nombre: string;
  icono: string;
}

/**
 * Categorías predefinidas para transacciones
 * Agrupadas por tipo para mejor UX
 */
export const CATEGORIAS_TRANSACCION: { ingreso: CategoriaInfo[]; gasto: CategoriaInfo[] } = {
  ingreso: [
    { id: 'salario', nombre: 'Salario', icono: 'briefcase' },
    { id: 'freelance', nombre: 'Freelance', icono: 'laptop' },
    { id: 'inversiones', nombre: 'Inversiones', icono: 'trending-up' },
    { id: 'regalo', nombre: 'Regalo', icono: 'gift' },
    { id: 'otro-ingreso', nombre: 'Otro', icono: 'plus-circle' },
  ],
  gasto: [
    { id: 'alimentacion', nombre: 'Alimentación', icono: 'shopping-cart' },
    { id: 'transporte', nombre: 'Transporte', icono: 'car' },
    { id: 'servicios', nombre: 'Servicios', icono: 'zap' },
    { id: 'entretenimiento', nombre: 'Entretenimiento', icono: 'coffee' },
    { id: 'vivienda', nombre: 'Vivienda', icono: 'home' },
    { id: 'salud', nombre: 'Salud', icono: 'heart' },
    { id: 'educacion', nombre: 'Educación', icono: 'book' },
    { id: 'otro-gasto', nombre: 'Otro', icono: 'minus-circle' },
  ],
};
