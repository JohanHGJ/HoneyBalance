import { Injectable, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';
import type { GoogleCredentialResponse, GooglePromptNotification } from '../types/google-gsi.types';

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private initialized = false;
  private pendingResolve?: (token: string) => void;
  private pendingReject?: (err: Error) => void;

  constructor(
    @Inject(PLATFORM_ID) private platformId: object,
    private ngZone: NgZone,
  ) {}

  /**
   * Inicializa el SDK de Google con el callback de credencial.
   * Seguro de llamar múltiples veces (idempotente).
   */
  initialize(): void {
    if (!isPlatformBrowser(this.platformId) || this.initialized) return;

    const gis = window.google?.accounts?.id;
    if (!gis) return;

    gis.initialize({
      client_id: environment.googleClientId,
      callback: (response: GoogleCredentialResponse) => {
        this.ngZone.run(() => {
          this.pendingResolve?.(response.credential);
          this.pendingResolve = undefined;
          this.pendingReject = undefined;
        });
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });

    this.initialized = true;
  }

  /**
   * Renderiza el botón oficial de Google en el elemento dado.
   * Úsalo en un div overlay (opacity 0) sobre tu botón personalizado.
   */
  renderButton(element: HTMLElement): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const gis = window.google?.accounts?.id;
    if (!gis) return;

    this.initialize();

    gis.renderButton(element, {
      theme: 'outline',
      size: 'large',
      type: 'standard',
      text: 'continue_with',
      locale: 'es',
      width: element.offsetWidth || 400,
    });
  }

  /**
   * Devuelve una Promise que resuelve con el idToken de Google.
   * Llámalo cuando el usuario haga click en el overlay de GIS.
   */
  waitForCredential(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!isPlatformBrowser(this.platformId)) {
        reject(new Error('Google login no disponible en servidor'));
        return;
      }
      this.pendingResolve = resolve;
      this.pendingReject = reject;

      // Timeout de seguridad: si no hay respuesta en 2 min, limpiar
      const timeout = setTimeout(() => {
        if (this.pendingReject) {
          this.pendingReject(new Error('Timeout esperando credencial de Google'));
          this.pendingResolve = undefined;
          this.pendingReject = undefined;
        }
      }, 120_000);

      const cleanup = () => clearTimeout(timeout);
      const originalResolve = this.pendingResolve;
      const originalReject = this.pendingReject;

      this.pendingResolve = (token: string) => {
        cleanup();
        originalResolve(token);
      };
      this.pendingReject = (err: Error) => {
        cleanup();
        originalReject(err);
      };
    });
  }

  /** Llama esto si el usuario cancela el login (ej: cierra el modal) */
  cancelPending(): void {
    this.pendingReject?.(new Error('popup_closed_by_user'));
    this.pendingResolve = undefined;
    this.pendingReject = undefined;
  }
}
