export type TipoCuenta = 'corriente' | 'ahorro' | 'efectivo' | 'otro';
export type EstadoIngreso = 'cobrado' | 'pendiente' | 'cancelado';
export type CategoriaGasto =
  | 'Personal'
  | 'Nómina'
  | 'Proveedor'
  | 'Renta'
  | 'Marketing'
  | 'Tecnología'
  | 'Transporte'
  | 'Servicios'
  | 'Impuestos'
  | 'Otro';

export const CATEGORIAS_GASTO: CategoriaGasto[] = [
  'Personal', 'Nómina', 'Proveedor', 'Renta', 'Marketing',
  'Tecnología', 'Transporte', 'Servicios', 'Impuestos', 'Otro',
];

export const COLORES_CATEGORIA: Record<CategoriaGasto, string> = {
  Personal:    '#F43F5E',
  Nómina:      '#8B5CF6',
  Proveedor:   '#F59E0B',
  Renta:       '#10B981',
  Marketing:   '#06B6D4',
  Tecnología:  '#3B82F6',
  Transporte:  '#EC4899',
  Servicios:   '#84CC16',
  Impuestos:   '#F97316',
  Otro:        '#6B7280',
};

export interface Cuenta {
  id: string;
  nombre: string;
  banco: string;
  saldo: number;
  tipo: TipoCuenta;
  createdAt: string;
}

export interface Ingreso {
  id: string;
  fecha: string;
  cliente: string;
  concepto: string;
  monto: number;
  estado: EstadoIngreso;
  cuentaId: string;
}

export interface Gasto {
  id: string;
  fecha: string;
  proveedor: string;
  concepto: string;
  monto: number;
  categoria: CategoriaGasto;
  cuentaId: string;
}

export type FacturaEstado = 'pendiente' | 'pagada' | 'vencida';

export interface Factura {
  id: string;
  numero: string;
  cliente: string;
  concepto: string;
  monto: number;
  fecha: string;
  vencimiento: string;
  estado: FacturaEstado;
  ingresoId?: string;
}
