import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { provideHttpClient, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimations(),
    provideCharts(withDefaultRegisterables()),
    // HTTP Client para llamadas a API
    provideHttpClient(withInterceptorsFromDi()),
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
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    // Registro global de iconos Lucide para todos los componentes
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider(icons) },
  ],
};
