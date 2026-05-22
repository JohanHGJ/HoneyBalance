import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideToastr } from 'ngx-toastr';
import { provideHttpClient, withInterceptorsFromDi, withFetch, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { CacheInterceptor } from './core/interceptors/cache.interceptor';
import { provideCharts } from 'ng2-charts';
import {
  LineController, LineElement, PointElement,
  BarController, BarElement,
  DoughnutController, ArcElement,
  CategoryScale, LinearScale,
  Tooltip, Legend, Filler,
} from 'chart.js';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideAnimationsAsync(),
    provideCharts({ registerables: [
      LineController, LineElement, PointElement,
      BarController, BarElement,
      DoughnutController, ArcElement,
      CategoryScale, LinearScale,
      Tooltip, Legend, Filler,
    ] }),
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
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    // Caché TTL de 2 min para GET requests
    { provide: HTTP_INTERCEPTORS, useClass: CacheInterceptor, multi: true },
    provideClientHydration(withEventReplay()),
  ],
};
