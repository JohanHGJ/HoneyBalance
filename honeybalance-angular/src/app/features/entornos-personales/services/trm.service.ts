/** TRM oficial (Banco de la República) de referencia. Actualizar periódicamente. */
export const TRM_DEFAULT = 4050;

export function convertirUsdACop(montoUsd: number): number {
  return montoUsd * TRM_DEFAULT;
}
