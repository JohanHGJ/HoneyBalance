// SMMLV: Decreto 1469 de 2025, mantenido de forma transitoria por el Decreto 0159 de 2026.
// Auxilio de transporte: Decreto 1470 de 2025.
export const COLOMBIA_LABORAL = {
  anio: 2026,
  smmlv: 1_750_905,
  auxilioTransporte: 249_095,
} as const;

/** El auxilio de transporte solo se paga a quien devenga hasta 2 SMMLV. */
export const TOPE_AUXILIO_TRANSPORTE = COLOMBIA_LABORAL.smmlv * 2;
