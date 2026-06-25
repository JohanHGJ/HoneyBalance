export type EstrategiaDeuda = 'avalancha' | 'bola-de-nieve';
export type TipoDeuda = 'consumo' | 'hipotecario' | 'libranza' | 'microcredito';

export interface Deuda {
  nombre: string;
  saldo: number;
  tasaAnual: number;
  pagoMinimo: number;
  /** Determina el tope de tasa de usura aplicable. Default 'consumo' para datos previos a este campo. */
  tipoDeuda?: TipoDeuda;
}

export interface PagoDeuda {
  nombre: string;
  pago: number;
  saldoRestante: number;
}

export interface PasoDeuda {
  mes: number;
  pagos: PagoDeuda[];
  saldoTotal: number;
}

export interface ResultadoSimulacion {
  planPago: PasoDeuda[];
  mesesTotal: number;
  totalIntereses: number;
  totalPagado: number;
  primeraDeudaLiquidadaEnMes: number;
}

export interface DatosDeudas {
  deudas: Deuda[];
  pagoMensualTotal: number;
  estrategia: EstrategiaDeuda;
  resultado: ResultadoSimulacion;
}
