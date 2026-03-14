export type FrecuenciaSuscripcion = 'mensual' | 'anual';

export interface Suscripcion {
  nombre: string;
  monto: number;
  frecuencia: FrecuenciaSuscripcion;
  categoria: string;
}

export interface DatosSuscripciones {
  suscripciones: Suscripcion[];
  totalMensual: number;
  totalAnual: number;
}
