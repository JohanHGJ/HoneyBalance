/**
 * @fileoverview Utilidades para parsear respuestas de la API
 * @description Normaliza las respuestas del backend HoneyBack que pueden usar
 * tanto 'message' (inglés) como 'mensaje' (español) para mensajes de error/éxito.
 */

/**
 * Interfaz que representa una respuesta genérica del backend
 */
export interface ApiResponse<T = unknown> {
  data?: T;
  message?: string;
  mensaje?: string;
  success?: boolean;
  exito?: boolean;
  error?: string;
  errors?: Record<string, string[]>;
}

/**
 * Interfaz para respuestas de error HTTP
 */
export interface ApiErrorResponse {
  error?: {
    message?: string;
    mensaje?: string;
    errors?: Record<string, string[]>;
    title?: string;
  };
  message?: string;
  status?: number;
  statusText?: string;
}

/**
 * Extrae el mensaje de una respuesta de API (soporta tanto 'message' como 'mensaje')
 * @param response - Respuesta del backend
 * @param defaultMessage - Mensaje por defecto si no se encuentra ninguno
 * @returns El mensaje encontrado o el valor por defecto
 */
export function extractApiMessage(
  response: ApiResponse | ApiErrorResponse | unknown,
  defaultMessage = 'Operación completada',
): string {
  if (!response) return defaultMessage;

  const resp = response as Record<string, unknown>;

  // Buscar en el nivel superior
  if (typeof resp['mensaje'] === 'string' && resp['mensaje']) {
    return resp['mensaje'];
  }
  if (typeof resp['message'] === 'string' && resp['message']) {
    return resp['message'];
  }

  // Buscar en el objeto error (para HttpErrorResponse)
  const errorObj = resp['error'] as Record<string, unknown> | undefined;
  if (errorObj) {
    if (typeof errorObj['mensaje'] === 'string' && errorObj['mensaje']) {
      return errorObj['mensaje'];
    }
    if (typeof errorObj['message'] === 'string' && errorObj['message']) {
      return errorObj['message'];
    }
    if (typeof errorObj['title'] === 'string' && errorObj['title']) {
      return errorObj['title'];
    }
  }

  return defaultMessage;
}

/**
 * Extrae el mensaje de error de una respuesta HTTP con fallback inteligente
 * @param error - Error de HTTP o cualquier error
 * @param context - Contexto para el mensaje por defecto (ej: 'cargar transacciones')
 * @returns Mensaje de error amigable
 */
export function extractApiError(error: unknown, context?: string): string {
  const defaultMsg = context
    ? `Error al ${context}. Intenta nuevamente.`
    : 'Ha ocurrido un error. Intenta nuevamente.';

  if (!error) return defaultMsg;

  const err = error as ApiErrorResponse;

  // Manejar códigos de estado específicos
  if (err.status) {
    switch (err.status) {
      case 401:
        return 'Sesión expirada. Por favor inicia sesión nuevamente.';
      case 403:
        return 'No tienes permiso para realizar esta acción.';
      case 404:
        return context ? `No se encontró ${context}.` : 'Recurso no encontrado.';
      case 409:
        return extractApiMessage(error, 'El recurso ya existe.');
      case 422:
        return extractApiMessage(error, 'Datos inválidos.');
      case 500:
        return 'Error del servidor. Intenta más tarde.';
    }
  }

  // Intentar extraer mensaje del error
  const extracted = extractApiMessage(error, '');
  if (extracted) return extracted;

  // Fallback a propiedades comunes de Error
  if (err.message) return err.message;
  if (err.statusText) return err.statusText;

  return defaultMsg;
}

/**
 * Verifica si una respuesta indica éxito (soporta tanto 'success' como 'exito')
 * @param response - Respuesta del backend
 * @returns true si la operación fue exitosa
 */
export function isApiSuccess(response: ApiResponse | unknown): boolean {
  if (!response) return false;

  const resp = response as Record<string, unknown>;

  // Verificar campos de éxito
  if (resp['success'] === true) return true;
  if (resp['exito'] === true) return true;

  // Si no hay campo explícito pero hay data, considerarlo exitoso
  if (resp['data'] !== undefined) return true;

  return false;
}

/**
 * Extrae los datos de una respuesta de API
 * @param response - Respuesta del backend
 * @returns Los datos extraídos o null
 */
export function extractApiData<T>(response: ApiResponse<T> | unknown): T | null {
  if (!response) return null;

  const resp = response as Record<string, unknown>;

  // Si tiene campo data, retornarlo
  if (resp['data'] !== undefined) {
    return resp['data'] as T;
  }

  // Si la respuesta misma parece ser los datos (array u objeto sin wrapper)
  if (
    Array.isArray(response) ||
    (typeof response === 'object' && !resp['message'] && !resp['mensaje'])
  ) {
    return response as T;
  }

  return null;
}

/**
 * Extrae errores de validación de una respuesta
 * @param error - Error HTTP con posibles errores de validación
 * @returns Objeto con errores por campo o null
 */
export function extractValidationErrors(error: unknown): Record<string, string[]> | null {
  if (!error) return null;

  const err = error as ApiErrorResponse;

  // Buscar en error.errors (formato estándar de ASP.NET)
  if (err.error?.errors) {
    return err.error.errors;
  }

  // Buscar en el nivel superior
  const resp = error as Record<string, unknown>;
  if (resp['errors'] && typeof resp['errors'] === 'object') {
    return resp['errors'] as Record<string, string[]>;
  }

  return null;
}

/**
 * Convierte errores de validación a un mensaje legible
 * @param errors - Objeto de errores de validación
 * @returns Mensaje con todos los errores concatenados
 */
export function formatValidationErrors(errors: Record<string, string[]> | null): string {
  if (!errors) return '';

  const messages: string[] = [];

  for (const [field, fieldErrors] of Object.entries(errors)) {
    if (Array.isArray(fieldErrors)) {
      messages.push(...fieldErrors);
    }
  }

  return messages.join('. ');
}
