import { Deuda, EstrategiaDeuda, PasoDeuda, ResultadoSimulacion } from '../models/deuda.model';
import { redondear } from './format.util';

const MAX_MESES = 600; // 50 años máximo de simulación

/**
 * Simula la eliminación de deudas usando la estrategia seleccionada.
 * @param deudas Lista de deudas con saldo, tasa y pago mínimo
 * @param pagoMensualTotal Monto total disponible por mes para pagar deudas
 * @param estrategia 'avalancha' (mayor tasa primero) o 'bola-de-nieve' (menor saldo primero)
 */
export function simularEliminacionDeuda(
  deudas: Deuda[],
  pagoMensualTotal: number,
  estrategia: EstrategiaDeuda,
): ResultadoSimulacion {
  if (deudas.length === 0) {
    return { planPago: [], mesesTotal: 0, totalIntereses: 0, totalPagado: 0 };
  }

  const sumaMinimos = deudas.reduce((sum, d) => sum + d.pagoMinimo, 0);
  if (pagoMensualTotal < sumaMinimos) {
    pagoMensualTotal = sumaMinimos;
  }

  // Clonar saldos para no mutar los originales
  const saldos = deudas.map((d) => d.saldo);
  const planPago: PasoDeuda[] = [];
  let totalIntereses = 0;
  let totalPagado = 0;
  let mes = 0;

  while (saldos.some((s) => s > 0.01) && mes < MAX_MESES) {
    mes++;

    // Aplicar interés mensual a cada deuda
    for (let i = 0; i < saldos.length; i++) {
      if (saldos[i] > 0) {
        const interesMes = saldos[i] * (deudas[i].tasaAnual / 100 / 12);
        saldos[i] += interesMes;
        totalIntereses += interesMes;
      }
    }

    // Ordenar índices según estrategia para asignar el pago extra
    const indices = deudas.map((_, i) => i).filter((i) => saldos[i] > 0);

    if (estrategia === 'avalancha') {
      indices.sort((a, b) => deudas[b].tasaAnual - deudas[a].tasaAnual);
    } else {
      indices.sort((a, b) => saldos[a] - saldos[b]);
    }

    let disponible = pagoMensualTotal;
    const pagosDelMes: { nombre: string; pago: number; saldoRestante: number }[] = [];

    // Pagar mínimos primero
    for (const i of indices) {
      const pagoMinimo = Math.min(deudas[i].pagoMinimo, saldos[i]);
      saldos[i] -= pagoMinimo;
      disponible -= pagoMinimo;
      pagosDelMes.push({
        nombre: deudas[i].nombre,
        pago: pagoMinimo,
        saldoRestante: saldos[i],
      });
    }

    // Asignar excedente según prioridad de la estrategia
    for (const i of indices) {
      if (disponible <= 0 || saldos[i] <= 0) continue;

      const pagoExtra = Math.min(disponible, saldos[i]);
      saldos[i] -= pagoExtra;
      disponible -= pagoExtra;

      const pagoExistente = pagosDelMes.find((p) => p.nombre === deudas[i].nombre);
      if (pagoExistente) {
        pagoExistente.pago += pagoExtra;
        pagoExistente.saldoRestante = saldos[i];
      }
    }

    const pagadoEsteMes = pagosDelMes.reduce((sum, p) => sum + p.pago, 0);
    totalPagado += pagadoEsteMes;

    planPago.push({
      mes,
      pagos: pagosDelMes.map((p) => ({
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
  };
}
