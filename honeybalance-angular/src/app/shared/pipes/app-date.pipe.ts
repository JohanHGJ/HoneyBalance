/**
 * @fileoverview Pipe de formateo de fecha global
 * @description Formatea fechas según las preferencias del usuario
 *
 * USO EN TEMPLATES:
 * {{ date | appDate }}            → Formato configurado (ej: 15/01/2025)
 * {{ date | appDate:'datetime' }} → Con hora (ej: 15/01/2025 10:30)
 * {{ date | appDate:'relative' }} → Relativo (ej: Hace 2 días)
 * {{ date | appDate:'short' }}    → Corto (ej: 15 ene)
 * {{ date | appDate:'long' }}     → Largo (ej: 15 de enero de 2025)
 */

import { Pipe, PipeTransform, inject } from '@angular/core';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

@Pipe({
  name: 'appDate',
  standalone: true,
  pure: false, // Impuro para reaccionar a cambios de preferencias
})
export class AppDatePipe implements PipeTransform {
  private prefs = inject(UserPreferencesService);

  /**
   * Transforma una fecha al formato configurado por el usuario
   * @param value - Fecha a formatear (Date, string ISO, timestamp)
   * @param mode - Modo de formateo
   */
  transform(
    value: Date | string | number | null | undefined,
    mode: 'default' | 'datetime' | 'relative' | 'short' | 'long' | 'time' | 'monthYear' = 'default',
  ): string {
    // Manejar valores nulos
    if (value === null || value === undefined) {
      return '';
    }

    // Convertir a objeto Date
    const date = this.toDate(value);

    // Manejar fechas inválidas
    if (!date || isNaN(date.getTime())) {
      console.warn('[AppDatePipe] Fecha inválida:', value);
      return '';
    }

    // Aplicar formato según modo
    switch (mode) {
      case 'datetime':
        return this.prefs.formatDateTime(date);

      case 'relative':
        return this.prefs.formatRelativeDate(date);

      case 'short':
        return this.formatShort(date);

      case 'long':
        return this.formatLong(date);

      case 'time':
        return this.formatTime(date);

      case 'monthYear':
        return this.formatMonthYear(date);

      default:
        return this.prefs.formatDate(date);
    }
  }

  /**
   * Convierte un valor a objeto Date
   */
  private toDate(value: Date | string | number): Date {
    if (value instanceof Date) {
      return value;
    }
    if (typeof value === 'number') {
      return new Date(value);
    }
    // String ISO
    return new Date(value);
  }

  /**
   * Formato corto: "15 ene"
   */
  private formatShort(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      day: 'numeric',
      month: 'short',
    }).format(date);
  }

  /**
   * Formato largo: "15 de enero de 2025"
   */
  private formatLong(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  /**
   * Solo hora: "10:30"
   */
  private formatTime(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  /**
   * Mes y año: "Enero 2025"
   */
  private formatMonthYear(date: Date): string {
    const config = this.prefs.dateFormatConfig();
    return new Intl.DateTimeFormat(config.locale, {
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
}
