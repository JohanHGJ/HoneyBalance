export interface PuntoProyeccion {
  mes: number;
  aportado: number;
  interes: number;
  total: number;
}

export interface DatosAhorroMeta {
  montoObjetivo: number;
  montoInicial: number;
  aporteMensual: number;
  tasaAnual: number;
  plazoMeses: number;
  proyeccion: PuntoProyeccion[];
}
