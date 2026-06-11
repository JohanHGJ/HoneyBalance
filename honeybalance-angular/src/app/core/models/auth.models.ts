// Modelos específicos para autenticación JWT

export interface User {
  id: string;
  email: string;
  name: string;
  nombreCompleto?: string;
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
  exp: number;
  iss: string;
  aud: string;
}
