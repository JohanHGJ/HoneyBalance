export interface MensajeContacto {
  contactoId?: number;
  nombre: string;
  email: string;
  mensaje: string;
  fechaEnvio?: string;
}

// ============================================
// METAS DE AHORRO (API /api/metasahorro)
// ============================================

export interface MetaAhorroCreateDto {
  nombre: string;
  descripcion?: string;
  montoObjetivo: number;
  montoActual?: number;
  usuarioId: number;
  fechaObjetivo?: string;
  color?: string;
  icono?: string;
  prioridad?: number;
}

export interface MetaAhorroUpdateDto {
  nombre: string;
  descripcion?: string;
  montoObjetivo: number;
  montoActual?: number;
  fechaObjetivo?: string;
  color?: string;
  icono?: string;
  prioridad?: number;
  activa?: boolean;
  completada?: boolean;
}

export interface MetaAhorroResponseDto {
  metaId: number;
  usuarioId: number;
  nombre: string;
  descripcion?: string;
  montoObjetivo: number;
  montoActual: number;
  fechaInicio: string;
  fechaObjetivo?: string;
  fechaCompletada?: string;
  color?: string;
  icono?: string;
  prioridad?: number;
  activa?: boolean;
  completada?: boolean;
  porcentajeAvance: number;
}

// ============================================
// TRANSACCIONES (API /api/Transacciones)
// ============================================

/**
 * Tipo de transacción
 */
export type TipoTransaccionBackend = 'ingreso' | 'gasto';

/**
 * DTO para crear una nueva transacción
 * POST /api/Transacciones
 */
export interface TransaccionCreateDto {
  nombre: string; // Requerido
  monto: number; // Requerido, debe ser > 0
  tipo: TipoTransaccionBackend; // Requerido: 'ingreso' | 'gasto'
  fecha: string; // Requerido, formato YYYY-MM-DD
  categoria?: string; // Opcional
  usuarioId: number; // Requerido
}

/**
 * DTO para actualizar una transacción
 * PUT /api/Transacciones/{id}
 */
export interface TransaccionUpdateDto {
  nombre?: string;
  monto?: number;
  tipo?: TipoTransaccionBackend;
  fecha?: string;
  categoria?: string;
}

/**
 * DTO de respuesta del backend para transacciones
 * Usado en GET, POST, PUT responses
 */
export interface TransaccionResponseDto {
  transaccionId: number;
  usuarioId: number;
  nombre: string;
  monto: number;
  tipo: TipoTransaccionBackend;
  fecha: string; // Formato YYYY-MM-DD
  categoria?: string;
  fechaCreacion: string; // ISO DateTime
}

// ============================================
// ENTORNOS PERSONALES (API /api/EntornosPersonales)
// ============================================

/**
 * DTO para crear un entorno personal
 * POST /api/EntornosPersonales
 */
export interface EntornoPersonalCreateDto {
  moduloClave: string;
  titulo: string;
  subtitulo?: string;
  valorPrincipal?: string;
  etiqueta?: string;
  datosJson: string;
}

/**
 * DTO para actualizar un entorno personal
 * PUT /api/EntornosPersonales/{id}
 */
export interface EntornoPersonalUpdateDto {
  titulo?: string;
  subtitulo?: string;
  valorPrincipal?: string;
  etiqueta?: string;
  datosJson?: string;
}

/**
 * DTO de respuesta del backend para entornos personales
 */
export interface EntornoPersonalResponseDto {
  entornoId: number;
  usuarioId: number;
  moduloClave: string;
  titulo: string;
  subtitulo?: string;
  valorPrincipal?: string;
  etiqueta?: string;
  datosJson: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}

// Onboarding
export interface OnboardingStepDto {
  id: string;
  label: string;
  description: string;
  completed: boolean;
  locked: boolean;
  href: string | null;
}

export interface OnboardingStatusDto {
  dismissed: boolean;
  completedCount: number;
  totalSteps: number;
  currentStep: number;
  entornoId: number | null;
  steps: OnboardingStepDto[];
}
