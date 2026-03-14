export type ModuloClave =
  | 'presupuesto'
  | 'ahorro-meta'
  | 'deudas'
  | 'gastos-hormiga'
  | 'fondo-emergencia'
  | 'suscripciones'
  | 'hipotecaria'
  | 'pension';

export interface ModuloDef {
  clave: ModuloClave;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
  activo: boolean;
  orden: number;
}
