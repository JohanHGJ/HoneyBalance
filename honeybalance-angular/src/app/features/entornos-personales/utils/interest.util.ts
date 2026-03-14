import { PuntoProyeccion } from '../models/ahorro-meta.model';
import { redondear } from './format.util';

/**
 * Calcula la proyección de ahorro con interés compuesto mensual.
 * @param montoInicial Capital inicial
 * @param aporteMensual Aporte fijo mensual
 * @param tasaAnualPorcentaje Tasa de interés anual en porcentaje (ej: 10 = 10%)
 * @param plazoMeses Número de meses a proyectar
 * @returns Array de puntos de proyección mes a mes
 */
export function calcularProyeccionAhorro(
  montoInicial: number,
  aporteMensual: number,
  tasaAnualPorcentaje: number,
  plazoMeses: number,
): PuntoProyeccion[] {
  const tasaMensual = tasaAnualPorcentaje / 100 / 12;
  const proyeccion: PuntoProyeccion[] = [];

  let totalAportado = montoInicial;
  let totalInteres = 0;
  let saldo = montoInicial;

  proyeccion.push({
    mes: 0,
    aportado: redondear(totalAportado),
    interes: 0,
    total: redondear(saldo),
  });

  for (let mes = 1; mes <= plazoMeses; mes++) {
    const interesMes = saldo * tasaMensual;
    saldo += interesMes + aporteMensual;
    totalAportado += aporteMensual;
    totalInteres += interesMes;

    proyeccion.push({
      mes,
      aportado: redondear(totalAportado),
      interes: redondear(totalInteres),
      total: redondear(saldo),
    });
  }

  return proyeccion;
}

/**
 * Calcula los meses necesarios para alcanzar un monto objetivo con interés compuesto.
 */
export function calcularMesesParaMeta(
  montoObjetivo: number,
  montoInicial: number,
  aporteMensual: number,
  tasaAnualPorcentaje: number,
): number {
  const tasaMensual = tasaAnualPorcentaje / 100 / 12;
  let saldo = montoInicial;
  let meses = 0;
  const maxMeses = 1200; // 100 años máximo

  while (saldo < montoObjetivo && meses < maxMeses) {
    saldo = saldo * (1 + tasaMensual) + aporteMensual;
    meses++;
  }

  return meses;
}
