import { Pipe, PipeTransform, inject } from '@angular/core';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

@Pipe({
  name: 'appDate',
  standalone: true,
  // pure: false requerido para reaccionar a cambios de formato de fecha del usuario.
  // Se mitiga el costo con memoización interna: O(1) en calls repetidos.
  pure: false,
})
export class AppDatePipe implements PipeTransform {
  private prefs = inject(UserPreferencesService);

  private cache = new Map<string, string>();
  private lastDateFormat = '';

  transform(
    value: Date | string | number | null | undefined,
    mode: 'default' | 'datetime' | 'relative' | 'short' | 'long' | 'time' | 'monthYear' = 'default',
  ): string {
    if (value === null || value === undefined) {
      return '';
    }

    const currentFormat = this.prefs.dateFormat();
    if (currentFormat !== this.lastDateFormat) {
      this.cache.clear();
      this.lastDateFormat = currentFormat;
    }

    const date = this.toDate(value);
    if (!date || isNaN(date.getTime())) {
      return '';
    }

    const cacheKey = `${date.getTime()}|${mode}`;
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    let result: string;
    switch (mode) {
      case 'datetime':
        result = this.prefs.formatDateTime(date);
        break;
      case 'relative':
        result = this.prefs.formatRelativeDate(date);
        break;
      case 'short':
        result = this.formatShort(date);
        break;
      case 'long':
        result = this.formatLong(date);
        break;
      case 'time':
        result = this.formatTime(date);
        break;
      case 'monthYear':
        result = this.formatMonthYear(date);
        break;
      default:
        result = this.prefs.formatDate(date);
    }

    // El modo 'relative' depende del tiempo actual — no se cachea
    if (mode !== 'relative') {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  private toDate(value: Date | string | number): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  }

  private formatShort(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      day: 'numeric',
      month: 'short',
    }).format(date);
  }

  private formatLong(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  private formatTime(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private formatMonthYear(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
}
