export type EstrategiaDeuda = 'avalancha' | 'bola-de-nieve';

export interface Deuda {
  nombre: string;
  saldo: number;
  tasaAnual: number;
  pagoMinimo: number;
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
}

export interface DatosDeudas {
  deudas: Deuda[];
  pagoMensualTotal: number;
  estrategia: EstrategiaDeuda;
  resultado: ResultadoSimulacion;
}
