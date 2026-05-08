import { Pipe, PipeTransform, inject } from '@angular/core';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

@Pipe({
  name: 'appCurrency',
  standalone: true,
  // pure: false requerido para reaccionar a cambios de preferencias del usuario.
  // Se mitiga el costo con memoización interna: O(1) en calls repetidos.
  pure: false,
})
export class AppCurrencyPipe implements PipeTransform {
  private prefs = inject(UserPreferencesService);

  private cache = new Map<string, string>();
  private lastCurrencyCode = '';

  transform(
    value: number | string | null | undefined,
    mode: 'default' | 'withSign' | 'noDecimals' = 'default',
    tipo?: 'ingreso' | 'gasto',
  ): string {
    const currentCode = this.prefs.currency();
    if (currentCode !== this.lastCurrencyCode) {
      this.cache.clear();
      this.lastCurrencyCode = currentCode;
    }

    if (value === null || value === undefined) {
      return this.prefs.formatCurrency(0);
    }

    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) {
      return this.prefs.formatCurrency(0);
    }

    const cacheKey = `${numValue}|${mode}|${tipo ?? ''}`;
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    let result: string;
    switch (mode) {
      case 'withSign':
        if (!tipo) {
          result = this.prefs.formatCurrency(numValue);
        } else {
          result = this.prefs.formatCurrencyWithSign(numValue, tipo);
        }
        break;
      case 'noDecimals':
        result = this.prefs.formatCurrency(numValue, 0);
        break;
      default:
        result = this.prefs.formatCurrency(numValue);
    }

    this.cache.set(cacheKey, result);
    return result;
  }
}
