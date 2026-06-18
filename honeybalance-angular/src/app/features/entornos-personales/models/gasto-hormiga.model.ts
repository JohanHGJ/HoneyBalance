export interface GastoHormiga {
  nombre: string;
  montoUnitario: number;
  frecuenciaSemanal: number;
}

export interface DatosGastosHormiga {
  gastos: GastoHormiga[];
  totalSemanal: number;
  totalMensual: number;
  totalAnual: number;
  /** totalAnual proyectado como costo de oportunidad, deflactado por el IPC de referencia. */
  totalAnualReal?: number;
}
