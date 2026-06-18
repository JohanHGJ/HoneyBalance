export type FrecuenciaSuscripcion = 'mensual' | 'anual';
export type MonedaSuscripcion = 'COP' | 'USD';

export interface Suscripcion {
  nombre: string;
  monto: number;
  frecuencia: FrecuenciaSuscripcion;
  categoria: string;
  /** Moneda en la que se cobra. Default 'COP' para datos previos a este campo. */
  moneda?: MonedaSuscripcion;
}

export interface DatosSuscripciones {
  suscripciones: Suscripcion[];
  totalMensual: number;
  totalAnual: number;
  /** Total mensual con los montos en USD convertidos a COP usando la TRM vigente (ver TrmService). */
  totalMensualConvertido?: number;
}
