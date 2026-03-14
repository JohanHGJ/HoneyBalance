import { PuntoFondo } from '../models/fondo-emergencia.model';
import { redondear } from './format.util';

export interface ResultadoFondoEmergencia {
  montoObjetivo: number;
  mesesParaAlcanzar: number;
  proyeccion: PuntoFondo[];
}

/**
 * Calcula la proyección de un fondo de emergencia.
 * @param gastoMensual Gasto mensual total del usuario
 * @param mesesObjetivo Meses de cobertura deseados (3, 6, 9, 12)
 * @param ahorroMensual Aporte mensual al fondo
 */
export function calcularProyeccionFondo(
  gastoMensual: number,
  mesesObjetivo: number,
  ahorroMensual: number,
): ResultadoFondoEmergencia {
  const montoObjetivo = gastoMensual * mesesObjetivo;

  if (ahorroMensual <= 0) {
    return {
      montoObjetivo: redondear(montoObjetivo),
      mesesParaAlcanzar: 0,
      proyeccion: [{ mes: 0, acumulado: 0, porcentaje: 0 }],
    };
  }

  const mesesParaAlcanzar = Math.ceil(montoObjetivo / ahorroMensual);
  const proyeccion: PuntoFondo[] = [];

  proyeccion.push({
    mes: 0,
    acumulado: 0,
    porcentaje: 0,
  });

  for (let mes = 1; mes <= mesesParaAlcanzar; mes++) {
    const acumulado = Math.min(ahorroMensual * mes, montoObjetivo);
    const porcentaje = redondear((acumulado / montoObjetivo) * 100, 1);

    proyeccion.push({
      mes,
      acumulado: redondear(acumulado),
      porcentaje,
    });
  }

  return {
    montoObjetivo: redondear(montoObjetivo),
    mesesParaAlcanzar,
    proyeccion,
  };
}
