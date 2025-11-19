import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { JwtPayload } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class TokenService {
  private readonly TOKEN_KEY = 'honeybalance_token';
  private readonly EXPIRATION_KEY = 'honeybalance_token_exp';
  private readonly USER_KEY = 'honeybalance_user';

  constructor() {}

  // Guardar token y datos del usuario
  setToken(token: string, expiresAt: string, user: any): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.EXPIRATION_KEY, expiresAt);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  // Obtener token
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // Eliminar token y datos del usuario
  removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.EXPIRATION_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  // Verificar si el token existe
  hasToken(): boolean {
    return !!this.getToken();
  }

  // Decodificar token
  decodeToken(): JwtPayload | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      return jwtDecode<JwtPayload>(token);
    } catch (error) {
      console.error('Error al decodificar token:', error);
      return null;
    }
  }

  // Verificar si el token está expirado
  isTokenExpired(): boolean {
    const expirationDate = localStorage.getItem(this.EXPIRATION_KEY);
    if (!expirationDate) return true;

    const now = new Date();
    const expDate = new Date(expirationDate);
    return now >= expDate;
  }

  // Obtener información del usuario guardada
  getUserInfo(): any {
    const userStr = localStorage.getItem(this.USER_KEY);
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  // Verificar si el token es válido
  isTokenValid(): boolean {
    return this.hasToken() && !this.isTokenExpired();
  }
}
