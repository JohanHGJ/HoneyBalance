/**
 * @fileoverview Modelo de Configuración de Usuario
 * @description Interfaz que representa la configuración personalizada del usuario
 * Mapea directamente con la entidad ConfiguracionUsuario del backend
 */

/**
 * Configuración del usuario almacenada en el backend
 * Corresponde a la entidad ConfiguracionUsuario de la API
 */
export interface ConfiguracionUsuario {
  /** ID único de la configuración (generado por backend) */
  configuracionId?: number;

  /** ID del usuario asociado */
  usuarioId: number;

  /** Moneda preferida (ej: 'COP', 'USD', 'EUR') */
  monedaPreferida?: string;

  /** Idioma de la interfaz (ej: 'es', 'en') */
  idioma?: string;

  /** Tema de la aplicación (ej: 'dark', 'light', 'auto') */
  tema?: string;

  /** Formato de fecha preferido (ej: 'DD/MM/YYYY') */
  formatoFecha?: string;

  /** Nombre de usuario personalizado */
  nombreUsuario?: string;

  /** URL o base64 de la imagen de avatar */
  avatarUrl?: string;

  /** Indica si el usuario es veterano (más de cierto tiempo usando la app) */
  esVeterano?: boolean;

  /** Fecha de creación de la configuración */
  fechaCreacion?: string;

  /** Fecha de última actualización */
  fechaActualizacion?: string;
}

/**
 * DTO para crear una nueva configuración de usuario
 */
export interface CrearConfiguracionDto {
  usuarioId: number;
  monedaPreferida?: string;
  idioma?: string;
  tema?: string;
  formatoFecha?: string;
  nombreUsuario?: string;
  avatarUrl?: string;
}

/**
 * DTO para actualizar configuración existente
 */
export interface ActualizarConfiguracionDto {
  monedaPreferida?: string;
  idioma?: string;
  tema?: string;
  formatoFecha?: string;
  nombreUsuario?: string;
  avatarUrl?: string;
}

/**
 * Configuración local (fallback cuando el backend no está disponible)
 * Se almacena en localStorage
 */
export interface ConfiguracionLocal {
  // Perfil
  nombreCompleto?: string;
  nombreUsuario?: string;
  avatarBase64?: string;

  // Preferencias
  moneda: string;
  idioma: string;
  tema: string;
  formatoFecha: string;

  // Notificaciones (solo local - backend no soporta)
  notificaciones: {
    nuevasTransacciones: boolean;
    alertasGastos: boolean;
    resumenSemanal: boolean;
    progresoMetas: boolean;
    metasProximas: boolean;
  };

  // Metadatos
  ultimaActualizacion: string;
  sincronizadoConBackend: boolean;
}

/**
 * Valores por defecto para configuración local
 */
export const CONFIGURACION_LOCAL_DEFAULT: ConfiguracionLocal = {
  moneda: 'COP',
  idioma: 'es',
  tema: 'dark',
  formatoFecha: 'DD/MM/YYYY',
  notificaciones: {
    nuevasTransacciones: true,
    alertasGastos: true,
    resumenSemanal: false,
    progresoMetas: true,
    metasProximas: true,
  },
  ultimaActualizacion: new Date().toISOString(),
  sincronizadoConBackend: false,
};
