import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { provideHttpClient, withInterceptorsFromDi, withFetch, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimations(),
    // HTTP Client para llamadas a API
    provideHttpClient(withInterceptorsFromDi(), withFetch()),
    provideToastr({
      timeOut: 2800,
      positionClass: 'toast-top-right',
      preventDuplicates: true, // Evita notificaciones duplicadas
      progressBar: false, // Sin barra de progreso (diseño minimalista)
      closeButton: false, // Se activa por tipo en el servicio
      tapToDismiss: true, // Permite cerrar con tap/click
      maxOpened: 3, // Máximo 3 toasts simultáneos
      autoDismiss: true, // Auto cierre después del tiempo
      newestOnTop: true, // Más recientes arriba
      enableHtml: false, // Seguridad: desactiva HTML
    }),
    // Interceptor para adjuntar token Bearer
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }, provideClientHydration(withEventReplay()),
  ],
};
