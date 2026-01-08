/**
 * @fileoverview Utilidades de formateo de moneda centralizadas
 * @description Helper común para formatear montos en toda la aplicación
 * Usa solo el símbolo $ sin código de moneda (USD/COP)
 */

/**
 * Formatea un número a moneda con símbolo $
 * @param amount - Monto a formatear
 * @param decimals - Cantidad de decimales (default: 2)
 * @returns String formateado ej: $1.500.000,00 o +$500,00
 */
export function formatCurrency(amount: number, decimals: number = 2): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(amount));

  return `$${formatted}`;
}

/**
 * Formatea un monto con signo según el tipo de transacción
 * @param amount - Monto a formatear
 * @param tipo - 'ingreso' o 'gasto'
 * @param decimals - Cantidad de decimales (default: 2)
 * @returns String formateado con signo ej: +$500,00 o $500,00
 */
export function formatCurrencyWithSign(
  amount: number,
  tipo: 'ingreso' | 'gasto',
  decimals: number = 2
): string {
  const formatted = formatCurrency(amount, decimals);
  return tipo === 'ingreso' ? `+${formatted}` : formatted;
}

/**
 * Formatea un monto sin decimales (para valores grandes)
 * @param amount - Monto a formatear
 * @returns String formateado sin decimales ej: $1.500.000
 */
export function formatCurrencyNoDecimals(amount: number): string {
  return formatCurrency(amount, 0);
}
