export interface Usuario {
  usuarioId?: number;
  nombreCompleto: string;
  email: string;
  passwordHash?: string;
  fechaRegistro?: string; // ISO string
  sesiones?: Sesion[]; // Incluir sesiones del usuario
}

export interface Reporte {
  reporteId?: number;
  nombre: string;
  tipoReporte: string;
  descripcion?: string;
  fechaReporte?: string;
  estado?: string;
  usuarioId?: number;
}

export interface Sesion {
  sesionId?: number;
  usuarioId: number;
  tokenSesion: string;
  fechaExpiracion: string; // ISO string
}

export interface MensajeContacto {
  contactoId?: number;
  nombre: string;
  email: string;
  mensaje: string;
  fechaEnvio?: string;
}

// Estadísticas mensuales (según API /api/estadisticasMensuales)
export interface EstadisticaMensual {
  estadisticaId?: number;
  usuarioId: number;
  anio: number;
  mes: number; // 1-12
  totalIngresos?: number;
  totalGastos?: number;
  numTransacciones?: number;
  categoriaMayorGastoId?: number;
  montoMayorGasto?: number;
  fechaCalculo?: string;
}

// ============================================
// METAS DE AHORRO (API /api/metasahorro)
// ============================================

/**
 * DTO para crear una nueva meta de ahorro
 * POST /api/metasahorro
 */
export interface MetaAhorroCreateDto {
  nombre: string; // Requerido, max 200 caracteres
  descripcion?: string; // Opcional, max 1000 caracteres
  montoObjetivo: number; // Requerido, debe ser > 0
  montoActual?: number; // Opcional, default 0, no puede ser negativo
  usuarioId: number; // Requerido
  fechaObjetivo?: string; // Opcional, formato YYYY-MM-DD
  color?: string; // Opcional, formato hexadecimal (#RRGGBB)
  icono?: string; // Opcional, max 50 caracteres
  prioridad?: number; // Opcional, rango 0-10
}

/**
 * DTO para actualizar una meta de ahorro
 * PUT /api/metasahorro/{id}
 */
export interface MetaAhorroUpdateDto {
  nombre: string; // Requerido, max 200 caracteres
  descripcion?: string; // Opcional
  montoObjetivo: number; // Requerido, debe ser > 0
  montoActual?: number; // Opcional
  fechaObjetivo?: string; // Opcional, formato YYYY-MM-DD
  color?: string; // Opcional
  icono?: string; // Opcional
  prioridad?: number; // Opcional, rango 0-10
  activa?: boolean; // Opcional
  completada?: boolean; // Opcional
}

/**
 * DTO de respuesta del backend para metas de ahorro
 * Usado en GET, POST, PUT responses
 */
export interface MetaAhorroResponseDto {
  metaId: number;
  usuarioId: number;
  nombre: string;
  descripcion?: string;
  montoObjetivo: number;
  montoActual: number;
  fechaInicio: string; // Formato YYYY-MM-DD
  fechaObjetivo?: string; // Formato YYYY-MM-DD
  fechaCompletada?: string; // ISO DateTime
  color?: string;
  icono?: string;
  prioridad?: number;
  activa?: boolean;
  completada?: boolean;
  porcentajeAvance: number; // Calculado por el backend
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
