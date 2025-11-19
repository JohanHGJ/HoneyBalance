// Modelos específicos para autenticación JWT

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: {
    id: number;
    nombreCompleto: string;
    email: string;
  };
}

export interface RegisterRequest {
  nombreCompleto: string;
  email: string;
  passwordHash: string;
}

export interface JwtPayload {
  sub: string; // UsuarioId
  email: string;
  name: string; // NombreCompleto
  exp: number;
  iss: string;
  aud: string;
}
