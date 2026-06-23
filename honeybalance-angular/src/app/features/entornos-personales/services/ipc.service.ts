/** IPC promedio histórico (DANE, 2010–2024). Actualizar con cifra oficial del DANE. */
export const IPC_ANUAL_REFERENCIA_DEFAULT = 5.5;

/** Deflacta un valor nominal proyectado a `meses` en el futuro a su poder de compra actual. */
export function valorReal(valorNominal: number, meses: number): number {
  const ipcMensual = IPC_ANUAL_REFERENCIA_DEFAULT / 100 / 12;
  return valorNominal / Math.pow(1 + ipcMensual, meses);
}
