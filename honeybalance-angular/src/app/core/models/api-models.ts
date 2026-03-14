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
