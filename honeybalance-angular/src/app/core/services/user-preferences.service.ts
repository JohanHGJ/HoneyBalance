/**
 * @fileoverview Servicio de Preferencias de Usuario
 * @description Estado global reactivo para preferencias (moneda, formato de fecha)
 *
 * RESPONSABILIDADES:
 * 1. Mantener estado global de preferencias accesible desde cualquier componente
 * 2. Sincronizar con ConfiguracionesUsuarioService (backend)
 * 3. Proveer métodos de formateo centralizados
 * 4. Emitir cambios reactivos para actualización automática de UI
 *
 * FUENTE DE VERDAD: Backend (via ConfiguracionesUsuarioService)
 * FALLBACK: Valores por defecto si no hay configuración cargada
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { devLog, devWarn } from '../utils/logger.util';
import { ConfiguracionesUsuarioService } from './configuraciones-usuario.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/** Mapeo de códigos de moneda a configuración de Intl.NumberFormat */
export interface CurrencyConfig {
  code: string;
  locale: string;
  symbol: string;
  decimals: number;
  name: string; // Nombre legible de la moneda
  namePlural: string; // Nombre en plural
}

/** Mapeo de formatos de fecha a configuración */
export interface DateFormatConfig {
  format: string;
  locale: string;
  options: Intl.DateTimeFormatOptions;
}

/** Configuraciones de moneda soportadas */
export const CURRENCY_CONFIGS: Record<string, CurrencyConfig> = {
  COP: {
    code: 'COP',
    locale: 'es-CO',
    symbol: '$',
    decimals: 0,
    name: 'Peso Colombiano',
    namePlural: 'Pesos',
  },
  USD: {
    code: 'USD',
    locale: 'en-US',
    symbol: '$',
    decimals: 2,
    name: 'Dólar',
    namePlural: 'Dólares',
  },
  EUR: {
    code: 'EUR',
    locale: 'es-ES',
    symbol: '€',
    decimals: 2,
    name: 'Euro',
    namePlural: 'Euros',
  },
  MXN: {
    code: 'MXN',
    locale: 'es-MX',
    symbol: '$',
    decimals: 2,
    name: 'Peso Mexicano',
    namePlural: 'Pesos',
  },
  ARS: {
    code: 'ARS',
    locale: 'es-AR',
    symbol: '$',
    decimals: 2,
    name: 'Peso Argentino',
    namePlural: 'Pesos',
  },
  PEN: {
    code: 'PEN',
    locale: 'es-PE',
    symbol: 'S/',
    decimals: 2,
    name: 'Sol',
    namePlural: 'Soles',
  },
  CLP: {
    code: 'CLP',
    locale: 'es-CL',
    symbol: '$',
    decimals: 0,
    name: 'Peso Chileno',
    namePlural: 'Pesos',
  },
};

/** Configuraciones de formato de fecha soportadas */
export const DATE_FORMAT_CONFIGS: Record<string, DateFormatConfig> = {
  'DD/MM/YYYY': {
    format: 'DD/MM/YYYY',
    locale: 'es-ES',
    options: { day: '2-digit', month: '2-digit', year: 'numeric' },
  },
  'MM/DD/YYYY': {
    format: 'MM/DD/YYYY',
    locale: 'en-US',
    options: { month: '2-digit', day: '2-digit', year: 'numeric' },
  },
  'YYYY-MM-DD': {
    format: 'YYYY-MM-DD',
    locale: 'sv-SE', // ISO format
    options: { year: 'numeric', month: '2-digit', day: '2-digit' },
  },
};

@Injectable({ providedIn: 'root' })
export class UserPreferencesService {
  private configService = inject(ConfiguracionesUsuarioService);

  // ============================================
  // ESTADO REACTIVO (SIGNALS)
  // ============================================

  /** Código de moneda actual (ej: 'COP', 'USD') */
  private _currency = signal<string>('COP');

  /** Formato de fecha actual (ej: 'DD/MM/YYYY') */
  private _dateFormat = signal<string>('DD/MM/YYYY');

  /** Idioma actual */
  private _language = signal<string>('es');

  /** Flag para saber si las preferencias fueron cargadas */
  private _loaded = signal<boolean>(false);

  // ============================================
  // COMPUTED PROPERTIES (DERIVADAS)
  // ============================================

  /** Configuración de moneda actual */
  readonly currencyConfig = computed(() => {
    return CURRENCY_CONFIGS[this._currency()] || CURRENCY_CONFIGS['COP'];
  });

  /** Configuración de formato de fecha actual */
  readonly dateFormatConfig = computed(() => {
    return DATE_FORMAT_CONFIGS[this._dateFormat()] || DATE_FORMAT_CONFIGS['DD/MM/YYYY'];
  });

  /** Código de moneda (para binding en templates) */
  readonly currency = this._currency.asReadonly();

  /** Nombre de la moneda en plural (ej: "Pesos", "Dólares") */
  readonly currencyName = computed(() => this.currencyConfig().namePlural);

  /** Símbolo de la moneda (ej: "$", "€") */
  readonly currencySymbol = computed(() => this.currencyConfig().symbol);

  /** Formato de fecha (para binding en templates) */
  readonly dateFormat = this._dateFormat.asReadonly();

  /** Idioma (para binding en templates) */
  readonly language = this._language.asReadonly();

  /** Indica si las preferencias fueron cargadas */
  readonly loaded = this._loaded.asReadonly();

  constructor() {
    // Suscribirse a cambios de configuración del backend
    this.configService.configLocal$.pipe(takeUntilDestroyed()).subscribe((config) => {
      if (config) {
        this._currency.set(config.moneda || 'COP');
        this._dateFormat.set(config.formatoFecha || 'DD/MM/YYYY');
        this._language.set(config.idioma || 'es');
        this._loaded.set(true);
        devLog('[UserPreferences] ✅ Preferencias actualizadas:', {
          currency: this._currency(),
          dateFormat: this._dateFormat(),
          language: this._language(),
        });
      }
    });
  }

  // ============================================
  // MÉTODOS DE FORMATEO CENTRALIZADOS
  // ============================================

  /**
   * Formatea un monto según la moneda configurada
   * @param amount - Monto a formatear
   * @param forceDecimals - Forzar cantidad de decimales (opcional)
   * @returns String formateado según preferencia de moneda
   */
  formatCurrency(amount: number, forceDecimals?: number): string {
    const config = this.currencyConfig();
    const decimals = forceDecimals ?? config.decimals;

    const formatted = new Intl.NumberFormat(config.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(Math.abs(amount));

    return `${config.symbol}${formatted}`;
  }

  /**
   * Formatea un monto con signo según tipo de transacción
   * @param amount - Monto a formatear
   * @param tipo - 'ingreso' o 'gasto'
   * @returns String formateado con signo
   */
  formatCurrencyWithSign(amount: number, tipo: 'ingreso' | 'gasto'): string {
    const formatted = this.formatCurrency(amount);
    return tipo === 'ingreso' ? `+${formatted}` : formatted;
  }

  /**
   * Formatea una fecha según el formato configurado
   * @param date - Fecha a formatear (Date, string o timestamp)
   * @returns String formateado según preferencia de fecha
   */
  formatDate(date: Date | string | number): string {
    const dateObj = date instanceof Date ? date : new Date(date);

    if (isNaN(dateObj.getTime())) {
      devWarn('[UserPreferences] Fecha inválida:', date);
      return 'Fecha inválida';
    }

    const config = this.dateFormatConfig();

    // Usar formato manual para control total
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();

    switch (config.format) {
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`;
      case 'MM/DD/YYYY':
        return `${month}/${day}/${year}`;
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`;
      default:
        return `${day}/${month}/${year}`;
    }
  }

  /**
   * Formatea fecha con hora
   * @param date - Fecha a formatear
   * @returns String con fecha y hora
   */
  formatDateTime(date: Date | string | number): string {
    const dateObj = date instanceof Date ? date : new Date(date);

    if (isNaN(dateObj.getTime())) {
      return 'Fecha inválida';
    }

    const formattedDate = this.formatDate(date);
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');

    return `${formattedDate} ${hours}:${minutes}`;
  }

  /**
   * Formatea fecha relativa (ej: "hace 2 días", "ayer")
   * @param date - Fecha a formatear
   * @returns String con fecha relativa o formateada si es antigua
   */
  formatRelativeDate(date: Date | string | number): string {
    const dateObj = date instanceof Date ? date : new Date(date);
    const now = new Date();
    const diffTime = now.getTime() - dateObj.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Hoy';
    } else if (diffDays === 1) {
      return 'Ayer';
    } else if (diffDays < 7) {
      return `Hace ${diffDays} días`;
    } else {
      return this.formatDate(date);
    }
  }

  // ============================================
  // MÉTODOS DE ACTUALIZACIÓN
  // ============================================

  /**
   * Actualiza la preferencia de moneda
   * Nota: La persistencia se maneja en SettingsComponent via ConfiguracionesUsuarioService
   */
  setCurrency(code: string): void {
    if (CURRENCY_CONFIGS[code]) {
      this._currency.set(code);
      devLog('[UserPreferences] Moneda actualizada a:', code);
    } else {
      devWarn('[UserPreferences] Código de moneda no soportado:', code);
    }
  }

  /**
   * Actualiza la preferencia de formato de fecha
   */
  setDateFormat(format: string): void {
    if (DATE_FORMAT_CONFIGS[format]) {
      this._dateFormat.set(format);
      devLog('[UserPreferences] Formato de fecha actualizado a:', format);
    } else {
      devWarn('[UserPreferences] Formato de fecha no soportado:', format);
    }
  }

  /**
   * Actualiza el idioma
   */
  setLanguage(lang: string): void {
    this._language.set(lang);
    devLog('[UserPreferences] Idioma actualizado a:', lang);
  }

  /**
   * Obtiene información de una moneda
   */
  getCurrencyInfo(code: string): CurrencyConfig | null {
    return CURRENCY_CONFIGS[code] || null;
  }

  /**
   * Lista todas las monedas soportadas
   */
  getSupportedCurrencies(): CurrencyConfig[] {
    return Object.values(CURRENCY_CONFIGS);
  }

  /**
   * Lista todos los formatos de fecha soportados
   */
  getSupportedDateFormats(): DateFormatConfig[] {
    return Object.values(DATE_FORMAT_CONFIGS);
  }
}
