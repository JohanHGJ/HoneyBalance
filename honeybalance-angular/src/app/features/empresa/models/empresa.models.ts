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

export type ClaseIva = 'gravado' | 'exento' | 'excluido' | 'no_aplica';

/**
 * Impuestos de un ingreso, gasto o factura. Todo es opcional: un registro sin `base` se guarda solo
 * con su monto. Los cuatro últimos campos los calcula el servidor y nunca se envían.
 */
export interface DatosTributarios {
  terceroId?: string;
  base?: number;
  claseIva?: ClaseIva;
  tarifaIva?: number;
  conceptoRetencion?: string;
  aplicaReteIva?: boolean;
  tarifaReteIcaPorMil?: number;
  iva?: number;
  reteFuente?: number;
  reteIva?: number;
  reteIca?: number;
}

export interface Ingreso extends DatosTributarios {
  id: string;
  fecha: string;
  cliente: string;
  concepto: string;
  monto: number;
  estado: EstadoIngreso;
  cuentaId: string;
}

export interface Gasto extends DatosTributarios {
  id: string;
  fecha: string;
  proveedor: string;
  concepto: string;
  monto: number;
  categoria: CategoriaGasto;
  cuentaId: string;
}

export type FacturaEstado = 'pendiente' | 'pagada' | 'vencida';

export interface Factura extends DatosTributarios {
  id: string;
  numero: string;
  cliente: string;
  concepto: string;
  monto: number;
  fecha: string;
  vencimiento: string;
  estado: FacturaEstado;
  ingresoId?: string;
  /** Días calendario entre la fecha y el vencimiento; lo calcula el servidor. */
  diasPlazo?: number;
  excedePlazoLegal?: boolean;
}

export interface EmpresaResumen {
  id: string;
  nombre: string;
  predeterminada: boolean;
}

export type RolTercero = 'cliente' | 'proveedor' | 'ambos';
export type TipoPersona = 'natural' | 'juridica';

/** Códigos de tipo de documento de la DIAN que acepta la API. */
export const TIPOS_DOCUMENTO: { codigo: string; sigla: string; nombre: string }[] = [
  { codigo: '31', sigla: 'NIT', nombre: 'NIT' },
  { codigo: '13', sigla: 'CC', nombre: 'Cédula de ciudadanía' },
  { codigo: '22', sigla: 'CE', nombre: 'Cédula de extranjería' },
  { codigo: '12', sigla: 'TI', nombre: 'Tarjeta de identidad' },
  { codigo: '11', sigla: 'RC', nombre: 'Registro civil' },
  { codigo: '21', sigla: 'TE', nombre: 'Tarjeta de extranjería' },
  { codigo: '41', sigla: 'PA', nombre: 'Pasaporte' },
  { codigo: '42', sigla: 'DIE', nombre: 'Documento de identificación extranjero' },
  { codigo: '47', sigla: 'PEP', nombre: 'Permiso especial de permanencia' },
  { codigo: '48', sigla: 'PPT', nombre: 'Permiso por protección temporal' },
  { codigo: '50', sigla: 'NIT ext.', nombre: 'NIT de otro país' },
  { codigo: '91', sigla: 'NUIP', nombre: 'NUIP' },
];

export interface TerceroGuardar {
  rol: RolTercero;
  /** Sin él, el servidor lo deduce del documento. */
  tipoPersona?: TipoPersona;
  tipoDocumento: string;
  numeroDocumento: string;
  nombre: string;
  responsableIva: boolean;
  declaranteRenta: boolean;
  regimenSimple: boolean;
  autorretenedor: boolean;
  granContribuyente: boolean;
  municipio: string;
  correo: string;
  telefono: string;
  direccion: string;
}

export interface Tercero extends TerceroGuardar {
  id: string;
  tipoPersona: TipoPersona;
  /** Solo los NIT lo tienen; lo calcula el servidor. */
  digitoVerificacion?: number | null;
  createdAt: string;
}

export interface ConceptoRetencion {
  clave: string;
  nombre: string;
  clase: string;
  baseUvt: number;
  /** Base mínima en pesos; falta si no hay UVT vigente en la fecha. */
  baseMinima?: number;
  tarifaDeclarante: number;
  tarifaNoDeclarante: number;
}

export interface ParametrosTributarios {
  fecha: string;
  parametros: Record<string, number>;
  conceptos: ConceptoRetencion[];
}

export interface Retenciones {
  reteFuente: number;
  reteIva: number;
  reteIca: number;
  total: number;
}

export interface ResumenImpuestos {
  desde: string;
  hasta: string;
  ivaGenerado: number;
  ivaDescontable: number;
  saldoIva: number;
  retencionesPracticadas: Retenciones;
  retencionesAFavor: Retenciones;
}

export interface Obligacion {
  clave: string;
  nombre: string;
  periodicidad: string;
  aplica: boolean;
  motivo: string;
}
