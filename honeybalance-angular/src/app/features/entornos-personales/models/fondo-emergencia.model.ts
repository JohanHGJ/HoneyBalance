export type SituacionLaboral = 'empleado' | 'independiente' | 'mixto' | 'trabajador-informal';
export type EstabilidadIngresos = 'alta' | 'media' | 'baja';
export type TipoContrato = 'fijo' | 'indefinido';

export interface PerfilEmergencia {
  situacionLaboral: SituacionLaboral;
  estabilidad: EstabilidadIngresos;
  dependientes: number;
  /** Solo aplica cuando situacionLaboral === 'empleado'. */
  tipoContrato?: TipoContrato;
}

export interface DistribucionFondo {
  nombre: string;
  porcentaje: number;
  color: string;
}

export interface HitoFondo {
  meses: number;
  monto: number;
  alcanzado: boolean;
  esIdeal: boolean;
}

export interface PuntoFondo {
  mes: number;
  acumulado: number;
  porcentaje: number;
}

export interface DatosFondoEmergencia {
  perfil: PerfilEmergencia;
  gastoMensual: number;
  mesesObjetivo: number;
  montoObjetivo: number;
  ahorroActual: number;
  aporteMensual: number;
  tasaRendimiento: number;
  mesesParaAlcanzar: number;
  proyeccion: PuntoFondo[];
  distribucion: DistribucionFondo[];
  hitos: HitoFondo[];
}

export function calcularMesesRecomendados(perfil: PerfilEmergencia): number {
  let base = 6;

  if (perfil.situacionLaboral === 'independiente') base += 2;
  if (perfil.situacionLaboral === 'mixto') base += 1;
  // Mayor exposición al riesgo: sin seguridad social plena ni cesantías (DANE: ~58% de informalidad).
  if (perfil.situacionLaboral === 'trabajador-informal') base += 4;

  if (perfil.estabilidad === 'baja') base += 2;
  if (perfil.estabilidad === 'media') base += 1;

  if (perfil.situacionLaboral === 'empleado' && perfil.tipoContrato === 'fijo') base += 1;

  if (perfil.dependientes >= 3) base += 2;
  else if (perfil.dependientes >= 1) base += 1;

  return Math.min(base, 12);
}

export const DISTRIBUCION_SUGERIDA: DistribucionFondo[] = [
  { nombre: 'Cuenta de ahorros', porcentaje: 40, color: '#10B981' },
  { nombre: 'CDT', porcentaje: 35, color: '#3B82F6' },
  { nombre: 'Fondo conservador', porcentaje: 25, color: '#8B5CF6' },
];
