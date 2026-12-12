// Modelos específicos para autenticación JWT

export type UserRole = 'Usuario' | 'SuperAdmin' | 'Administrador';

export interface User {
  id: string;
  email: string;
  name: string;
  nombreCompleto?: string;
  rol?: UserRole;
}

/** Usuario guardado en el navegador; los campos presentes dependen del origen (login, /auth/me o datos antiguos). */
export interface StoredUser {
  usuarioId?: number;
  id?: number;
  nombreCompleto?: string;
  nombre?: string;
  name?: string;
  email?: string;
  correo?: string;
  rol?: UserRole;
  tienePassword?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  refreshToken?: string;
  usuario: {
    usuarioId: number;
    nombreCompleto: string;
    email: string;
    fechaRegistro: string;
    rol: UserRole;
    tienePassword?: boolean;
  };
}

export interface RegisterRequest {
  nombreCompleto: string;
  email: string;
  password: string;
  recaptchaToken: string;
}

export interface ChangePasswordRequest {
  passwordActual: string;
  passwordNueva: string;
  confirmarPasswordNueva: string;
}

export interface SesionUsuario {
  sesionId: number;
  fechaCreacion: string | null;
  fechaExpiracion: string;
  ipaddress: string | null;
  userAgent: string | null;
  activa: boolean | null;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface JwtPayload {
  sub: string; // UsuarioId
  email: string;
  name: string; // NombreCompleto
  role: UserRole;
  exp: number;
  iss: string;
  aud: string;
}
