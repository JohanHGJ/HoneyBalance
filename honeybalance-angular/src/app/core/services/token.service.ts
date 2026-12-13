import { Injectable } from '@angular/core';
import { JwtPayload, StoredUser } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class TokenService {
  private readonly TOKEN_KEY = 'honeybalance_token';
  private readonly EXPIRATION_KEY = 'honeybalance_token_exp';
  private readonly USER_KEY = 'honeybalance_user';
  private readonly REFRESH_TOKEN_KEY = 'honeybalance_refresh_token';

  // Caché en memoria (reduce accesos a localStorage)
  private cachedUser?: StoredUser | null;
  private cachedToken?: string | null;
  private cachedExpiration?: string | null;
  private cachedRefreshToken?: string | null;

  constructor() {}

  // Guardar token y datos del usuario
  setToken(token: string, expiresAt: string, user: StoredUser): void {
    try {
      localStorage.setItem(this.TOKEN_KEY, token);
      localStorage.setItem(this.EXPIRATION_KEY, expiresAt);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      this.cachedToken = token;
      this.cachedExpiration = expiresAt;
      this.cachedUser = user;
    } catch (err) {
      console.warn('[TokenService] No se pudo escribir en localStorage (¿modo privado?):', err);
    }
  }

  // Obtener token
  getToken(): string | null {
    if (this.cachedToken !== undefined) return this.cachedToken;
    const t = typeof localStorage !== 'undefined' ? localStorage.getItem(this.TOKEN_KEY) : null;
    this.cachedToken = t;
    return t;
  }

  // Eliminar token y datos del usuario
  removeToken(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.EXPIRATION_KEY);
      localStorage.removeItem(this.USER_KEY);
    } catch {}
    this.cachedToken = null;
    this.cachedExpiration = null;
    this.cachedUser = null;
    this.removeRefreshToken();
  }

  setRefreshToken(token: string): void {
    try {
      localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
    } catch {}
    this.cachedRefreshToken = token;
  }

  getRefreshToken(): string | null {
    if (this.cachedRefreshToken !== undefined) return this.cachedRefreshToken;
    const t = typeof localStorage !== 'undefined' ? localStorage.getItem(this.REFRESH_TOKEN_KEY) : null;
    this.cachedRefreshToken = t;
    return t;
  }

  removeRefreshToken(): void {
    try {
      localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    } catch {}
    this.cachedRefreshToken = null;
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
      const parts = token.split('.');
      if (parts.length < 2) return null;
      const payload = parts[1];
      const json = this.base64UrlDecode(payload);
      return JSON.parse(json) as JwtPayload;
    } catch (err) {
      console.warn('[TokenService] JWT malformado — no se pudo decodificar:', err);
      return null;
    }
  }

  private base64UrlDecode(str: string): string {
    // Reemplazar caracteres URL-safe
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    // Añadir padding si falta
    const pad = str.length % 4;
    if (pad) {
      str += '='.repeat(4 - pad);
    }
    try {
      return decodeURIComponent(
        atob(str)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      );
    } catch {
      return '';
    }
  }

  // Verificar si el token está expirado
  isTokenExpired(): boolean {
    const expirationDate = this.getExpirationRaw();
    if (!expirationDate) return true;
    const now = Date.now();
    const exp = Date.parse(expirationDate);
    if (isNaN(exp)) return true;
    return now >= exp;
  }

  // Obtener la fecha de expiración como Date
  getExpirationDate(): Date | null {
    const raw = this.getExpirationRaw();
    if (!raw) return null;
    const exp = Date.parse(raw);
    if (isNaN(exp)) return null;
    return new Date(exp);
  }

  // Segundos restantes para la expiración (negativo si expirado)
  getRemainingSeconds(): number {
    const exp = this.getExpirationDate();
    if (!exp) return 0;
    return Math.floor((exp.getTime() - Date.now()) / 1000);
  }

  private getExpirationRaw(): string | null {
    if (this.cachedExpiration !== undefined) return this.cachedExpiration;
    const e = typeof localStorage !== 'undefined' ? localStorage.getItem(this.EXPIRATION_KEY) : null;
    this.cachedExpiration = e;
    return e;
  }

  // Obtener información del usuario guardada
  getUserInfo(): StoredUser | null {
    if (this.cachedUser !== undefined) return this.cachedUser || null;
    const userStr = typeof localStorage !== 'undefined' ? localStorage.getItem(this.USER_KEY) : null;
    if (!userStr) {
      this.cachedUser = null;
      return null;
    }
    try {
      const parsed = JSON.parse(userStr) as StoredUser;
      this.cachedUser = parsed;
      return parsed;
    } catch (err) {
      console.warn('[TokenService] JSON de usuario corrupto en localStorage:', err);
      this.cachedUser = null;
      return null;
    }
  }

  // Verificar si el token es válido
  isTokenValid(): boolean {
    // Con el acceso vencido la sesión sigue viva mientras haya token de refresco:
    // el interceptor la renueva en el primer 401 y solo el servidor puede darla por terminada.
    const valid = this.hasToken() && (!this.isTokenExpired() || !!this.getRefreshToken());
    if (!valid && this.hasToken()) {
      // Limpieza defensiva si expiró
      this.removeToken();
    }
    return valid;
  }
}
