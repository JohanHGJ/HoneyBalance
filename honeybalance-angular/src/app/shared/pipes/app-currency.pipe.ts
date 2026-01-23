/**
 * @fileoverview Pipe de formateo de moneda global
 * @description Formatea valores monetarios según las preferencias del usuario
 *
 * USO EN TEMPLATES:
 * {{ amount | appCurrency }}              → Formato normal
 * {{ amount | appCurrency:'withSign':'ingreso' }} → Con signo +/-
 * {{ amount | appCurrency:'noDecimals' }} → Sin decimales
 *
 * EJEMPLO:
 * COP: $1.500.000
 * USD: $1,500.00
 */

import { Pipe, PipeTransform, inject } from '@angular/core';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

@Pipe({
  name: 'appCurrency',
  standalone: true,
  pure: false, // Impuro para reaccionar a cambios de preferencias
})
export class AppCurrencyPipe implements PipeTransform {
  private prefs = inject(UserPreferencesService);

  /**
   * Transforma un valor numérico a formato de moneda
   * @param value - Valor a formatear
   * @param mode - Modo de formateo: 'default' | 'withSign' | 'noDecimals'
   * @param tipo - Tipo de transacción (solo si mode='withSign'): 'ingreso' | 'gasto'
   */
  transform(
    value: number | string | null | undefined,
    mode: 'default' | 'withSign' | 'noDecimals' = 'default',
    tipo?: 'ingreso' | 'gasto',
  ): string {
    // Manejar valores nulos o indefinidos
    if (value === null || value === undefined) {
      return this.prefs.formatCurrency(0);
    }

    // Convertir string a número si es necesario
    const numValue = typeof value === 'string' ? parseFloat(value) : value;

    // Manejar NaN
    if (isNaN(numValue)) {
      return this.prefs.formatCurrency(0);
    }

    // Aplicar formato según modo
    switch (mode) {
      case 'withSign':
        if (!tipo) {
          console.warn('[AppCurrencyPipe] withSign mode requiere parámetro tipo');
          return this.prefs.formatCurrency(numValue);
        }
        return this.prefs.formatCurrencyWithSign(numValue, tipo);

      case 'noDecimals':
        return this.prefs.formatCurrency(numValue, 0);

      default:
        return this.prefs.formatCurrency(numValue);
    }
  }
}
