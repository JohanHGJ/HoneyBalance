import { Deuda, EstrategiaDeuda, PasoDeuda, ResultadoSimulacion } from '../models/deuda.model';
import { redondear } from './format.util';

const MAX_MESES = 600;

export function simularEliminacionDeuda(
  deudas: Deuda[],
  pagoMensualTotal: number,
  estrategia: EstrategiaDeuda,
): ResultadoSimulacion {
  if (deudas.length === 0) {
    return { planPago: [], mesesTotal: 0, totalIntereses: 0, totalPagado: 0, primeraDeudaLiquidadaEnMes: 0 };
  }

  const sumaMinimos = deudas.reduce((sum, d) => sum + d.pagoMinimo, 0);
  if (pagoMensualTotal < sumaMinimos) {
    pagoMensualTotal = sumaMinimos;
  }

  // ponytail: orden fijo desde el inicio — avalancha por tasa (estable), bola de nieve por saldo original
  const prioridad = deudas
    .map((_, i) => i)
    .sort((a, b) =>
      estrategia === 'avalancha'
        ? deudas[b].tasaAnual - deudas[a].tasaAnual
        : deudas[a].saldo - deudas[b].saldo,
    );

  const saldos = deudas.map((d) => d.saldo);
  const planPago: PasoDeuda[] = [];
  let totalIntereses = 0;
  let totalPagado = 0;
  let mes = 0;
  let primeraDeudaLiquidadaEnMes = 0;

  while (saldos.some((s) => s > 0.01) && mes < MAX_MESES) {
    mes++;

    for (let i = 0; i < saldos.length; i++) {
      if (saldos[i] > 0) {
        const interesMes = saldos[i] * (deudas[i].tasaAnual / 100 / 12);
        saldos[i] += interesMes;
        totalIntereses += interesMes;
      }
    }

    const activos = prioridad.filter((i) => saldos[i] > 0);
    let disponible = pagoMensualTotal;
    const pagos = new Map<number, { nombre: string; pago: number; saldoRestante: number }>();

    for (const i of activos) {
      const pagoMinimo = Math.min(deudas[i].pagoMinimo, saldos[i]);
      saldos[i] -= pagoMinimo;
      disponible -= pagoMinimo;
      pagos.set(i, { nombre: deudas[i].nombre, pago: pagoMinimo, saldoRestante: saldos[i] });
    }

    for (const i of activos) {
      if (disponible <= 0 || saldos[i] <= 0) continue;
      const extra = Math.min(disponible, saldos[i]);
      saldos[i] -= extra;
      disponible -= extra;
      const p = pagos.get(i)!;
      p.pago += extra;
      p.saldoRestante = saldos[i];
    }

    totalPagado += [...pagos.values()].reduce((sum, p) => sum + p.pago, 0);

    if (primeraDeudaLiquidadaEnMes === 0 && saldos.some((s) => s <= 0.01)) {
      primeraDeudaLiquidadaEnMes = mes;
    }

    planPago.push({
      mes,
      pagos: [...pagos.values()].map((p) => ({
        nombre: p.nombre,
        pago: redondear(p.pago),
        saldoRestante: redondear(Math.max(0, p.saldoRestante)),
      })),
      saldoTotal: redondear(saldos.reduce((sum, s) => sum + Math.max(0, s), 0)),
    });
  }

  return {
    planPago,
    mesesTotal: mes,
    totalIntereses: redondear(totalIntereses),
    totalPagado: redondear(totalPagado),
    primeraDeudaLiquidadaEnMes,
  };
}
