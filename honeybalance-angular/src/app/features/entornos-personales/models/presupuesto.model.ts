export interface SubcategoriaPresupuesto {
  nombre: string;
  monto: number;
}

export interface SeccionPresupuesto {
  nombre: string;
  porcentaje: number;
  color: string;
  subcategorias: SubcategoriaPresupuesto[];
  total: number;
  limite: number;
  disponible: number;
}

export type TipoVinculacionLaboral = 'empleado' | 'independiente' | 'informal';

export interface DatosPresupuesto {
  ingresoNeto: number;
  ingresoPareja: number;
  otrosIngresos: number;
  ingresoTotal: number;
  necesidades: SeccionPresupuesto;
  deseos: SeccionPresupuesto;
  ahorro: SeccionPresupuesto;
  sobrante: number;
  /**
   * Para 'independiente'/'informal' el ingreso ingresado es bruto y debe pasar por
   * un descuento previo (salud, pensión, ARL) antes de aplicar la regla 50/30/20.
   */
  tipoVinculacionLaboral?: TipoVinculacionLaboral;
}

export const SUBCATEGORIAS_NECESIDADES = [
  'Arriendo',
  'Servicios públicos',
  'Mercado',
  'Transporte',
  'Salud',
  'Créditos / cuotas',
];

export const SUBCATEGORIAS_DESEOS = [
  'Restaurantes',
  'Entretenimiento',
  'Ropa y accesorios',
  'Suscripciones',
  'Viajes',
];

export const SUBCATEGORIAS_AHORRO = [
  'Fondo de emergencia',
  'Inversión',
  'Pensión voluntaria',
  'Meta de ahorro',
];
