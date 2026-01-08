/**
 * @fileoverview Modelos del módulo de Transacciones
 * @description Define las interfaces y tipos para gestionar transacciones financieras
 */

/**
 * Tipo de transacción - puede ser ingreso o gasto
 */
export type TipoTransaccion = 'ingreso' | 'gasto';

/**
 * Interfaz principal de una transacción financiera
 */
export interface Transaccion {
  /** Identificador único de la transacción */
  id: string;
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
