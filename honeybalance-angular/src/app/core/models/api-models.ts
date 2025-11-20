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
