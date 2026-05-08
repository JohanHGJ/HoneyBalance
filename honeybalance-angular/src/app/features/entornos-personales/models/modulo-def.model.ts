export type ModuloClave =
  | 'presupuesto'
  | 'ahorro-meta'
  | 'deudas'
  | 'gastos-hormiga'
  | 'fondo-emergencia'
  | 'suscripciones'
  | 'hipotecaria'
  | 'pension'
  | 'emp-nomina'
  | 'emp-liquidacion'
  | 'emp-credito'
  | 'emp-cotizacion'
  | 'emp-flujo-caja';

export interface ModuloDef {
  clave: ModuloClave;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
  activo: boolean;
  orden: number;
}
