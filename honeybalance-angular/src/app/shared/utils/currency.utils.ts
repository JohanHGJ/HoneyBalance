/**
 * @fileoverview Utilidades de formateo de moneda centralizadas
 * @description Helper común para formatear montos en toda la aplicación
 *
 * ⚠️ NOTA DE MIGRACIÓN:
 * Este archivo usa preferencias globales via UserPreferencesService.
 * Para uso en templates, preferir el pipe AppCurrencyPipe.
 *
 * IMPORTANTE: Usar inject() dentro de contexto de inyección (componentes, servicios)
 * Para uso fuera de contexto Angular, usar las funciones con locale explícito.
 */

import { inject } from '@angular/core';
import {
  UserPreferencesService,
  CURRENCY_CONFIGS,
} from '../../core/services/user-preferences.service';

/**
 * Formatea un número a moneda usando las preferencias del usuario
 * ⚠️ Debe llamarse dentro de contexto de inyección Angular
 * @param amount - Monto a formatear
 * @param decimals - Cantidad de decimales (opcional, usa config si no se provee)
 * @returns String formateado ej: $1.500.000,00
 */
export function formatCurrency(amount: number, decimals?: number): string {
  try {
    const prefs = inject(UserPreferencesService);
    return prefs.formatCurrency(amount, decimals);
  } catch {
    // Fallback si se llama fuera de contexto Angular
    return formatCurrencyStatic(amount, 'COP', decimals);
  }
}

/**
 * Formatea un monto con signo según el tipo de transacción
 * ⚠️ Debe llamarse dentro de contexto de inyección Angular
 * @param amount - Monto a formatear
 * @param tipo - 'ingreso' o 'gasto'
 * @param decimals - Cantidad de decimales (opcional)
 * @returns String formateado con signo ej: +$500,00 o $500,00
 */
export function formatCurrencyWithSign(
  amount: number,
  tipo: 'ingreso' | 'gasto',
  decimals?: number,
): string {
  try {
    const prefs = inject(UserPreferencesService);
    return prefs.formatCurrencyWithSign(amount, tipo);
  } catch {
    // Fallback si se llama fuera de contexto Angular
    const formatted = formatCurrencyStatic(amount, 'COP', decimals);
    return tipo === 'ingreso' ? `+${formatted}` : formatted;
  }
}

/**
 * Formatea un monto sin decimales (para valores grandes)
 * @param amount - Monto a formatear
 * @returns String formateado sin decimales ej: $1.500.000
 */
export function formatCurrencyNoDecimals(amount: number): string {
  return formatCurrency(amount, 0);
}

/**
 * Versión estática que no depende de inyección Angular
 * Útil para uso en funciones puras o fuera de contexto Angular
 * @param amount - Monto a formatear
 * @param currencyCode - Código de moneda (COP, USD, EUR, etc.)
 * @param decimals - Decimales (usa default de la moneda si no se provee)
 */
export function formatCurrencyStatic(
  amount: number,
  currencyCode: string = 'COP',
  decimals?: number,
): string {
  const config = CURRENCY_CONFIGS[currencyCode] || CURRENCY_CONFIGS['COP'];
  const decimalPlaces = decimals ?? config.decimals;

  const formatted = new Intl.NumberFormat(config.locale, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Math.abs(amount));

  return `${config.symbol}${formatted}`;
}
