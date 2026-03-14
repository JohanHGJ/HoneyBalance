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
}
