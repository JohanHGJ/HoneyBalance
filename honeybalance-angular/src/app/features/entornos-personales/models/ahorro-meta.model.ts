export interface PuntoProyeccion {
  mes: number;
  aportado: number;
  interes: number;
  total: number;
  /** Valor de `total` deflactado por el IPC de referencia (ver IpcService). */
  totalReal?: number;
}

export interface DatosAhorroMeta {
  montoObjetivo: number;
  montoInicial: number;
  aporteMensual: number;
  tasaAnual: number;
  plazoMeses: number;
  proyeccion: PuntoProyeccion[];
}
